const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { body, validationResult } = require('express-validator');
const authRoute = require('./auth');

const router = express.Router();
const prisma = new PrismaClient();
const { verifyToken } = authRoute;

// GET /api/projects - List all projects (alphabetical)
router.get('/', verifyToken, async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      where: {
        members: {
          some: { userId: req.user.id }
        }
      },
      include: {
        members: { include: { user: true } },
        _count: { select: { entries: true, lessonsLearned: true } }
      },
      orderBy: { name: 'asc' }
    });

    res.json(projects);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// POST /api/projects - Create new project
router.post('/', verifyToken, [
  body('name').trim().notEmpty(),
  body('description').optional().trim(),
  body('location').trim().notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Only admins and PMs can create projects
    if (!['ADMIN', 'PROJECT_MANAGER'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { name, description, location, startDate, endDate } = req.body;

    const project = await prisma.project.create({
      data: {
        name,
        description,
        location,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        createdBy: req.user.id,
        members: {
          create: {
            userId: req.user.id,
            role: 'ADMIN'
          }
        }
      },
      include: {
        members: { include: { user: true } },
        _count: { select: { entries: true, lessonsLearned: true } }
      }
    });

    res.status(201).json(project);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// GET /api/projects/:id - Get project details
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        members: { include: { user: true } },
        entries: {
          orderBy: { uploadedAt: 'desc' },
          take: 50
        },
        lessonsLearned: { take: 20 },
        summaries: { orderBy: { createdAt: 'desc' }, take: 5 }
      }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check access
    const isMember = project.members.some(m => m.userId === req.user.id);
    if (!isMember) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json(project);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

// PATCH /api/projects/:id - Update project
router.patch('/:id', verifyToken, async (req, res) => {
  try {
    const { name, description, location, status, startDate, endDate } = req.body;

    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: { members: true }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check authorization (admin or creator)
    const member = project.members.find(m => m.userId === req.user.id);
    if (!member || member.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const updated = await prisma.project.update({
      where: { id: req.params.id },
      data: {
        ...(name && { name }),
        ...(description && { description }),
        ...(location && { location }),
        ...(status && { status }),
        ...(startDate && { startDate: new Date(startDate) }),
        ...(endDate && { endDate: new Date(endDate) })
      }
    });

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// POST /api/projects/:id/members - Add team member
router.post('/:id/members', verifyToken, [
  body('userId').notEmpty(),
  body('role').isIn(['ADMIN', 'CONTRIBUTOR', 'VIEWER'])
], async (req, res) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: { members: true }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check authorization
    const member = project.members.find(m => m.userId === req.user.id);
    if (!member || member.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { userId, role } = req.body;

    const newMember = await prisma.projectMember.create({
      data: {
        projectId: req.params.id,
        userId,
        role
      },
      include: { user: true }
    });

    res.status(201).json(newMember);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(400).json({ error: 'User already in project' });
    }
    res.status(500).json({ error: 'Failed to add member' });
  }
});

module.exports = router;
