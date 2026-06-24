const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { body, validationResult } = require('express-validator');
const authRoute = require('./auth');

const router = express.Router();
const prisma = new PrismaClient();
const { verifyToken } = authRoute;

// POST /api/lessons-learned - Create lesson learned
router.post('/', verifyToken, [
  body('projectId').notEmpty(),
  body('insight').trim().notEmpty(),
  body('category').trim().notEmpty(),
  body('tags').isArray().optional()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { projectId, insight, category, tags = [] } = req.body;

    // Check project access
    const member = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: req.user.id
        }
      }
    });

    if (!member || member.role === 'VIEWER') {
      return res.status(403).json({ error: 'Not authorized to create lessons learned' });
    }

    const lesson = await prisma.lessonsLearned.create({
      data: {
        projectId,
        insight,
        category,
        tags,
        createdBy: req.user.id,
        searchableText: `${insight} ${category} ${tags.join(' ')}`
      },
      include: { user: { select: { id: true, name: true } } }
    });

    res.status(201).json(lesson);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create lesson learned' });
  }
});

// GET /api/lessons-learned/all - Get all lessons from all user's projects
router.get('/all', verifyToken, async (req, res) => {
  try {
    // Get all projects user is a member of
    const userProjects = await prisma.projectMember.findMany({
      where: { userId: req.user.id },
      select: { projectId: true }
    });

    const projectIds = userProjects.map(p => p.projectId);

    if (projectIds.length === 0) {
      return res.json([]);
    }

    // Get all lessons from those projects
    const lessons = await prisma.lessonsLearned.findMany({
      where: { projectId: { in: projectIds } },
      include: {
        user: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    res.json(lessons);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch lessons learned' });
  }
});

// GET /api/lessons-learned/search - Search lessons learned
router.get('/search', verifyToken, async (req, res) => {
  try {
    const { q = '', projectId, tags = [] } = req.query;

    // Check project access if specified
    if (projectId) {
      const member = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId: req.user.id
          }
        }
      });

      if (!member) {
        return res.status(403).json({ error: 'Not authorized' });
      }
    }

    const results = await prisma.lessonsLearned.findMany({
      where: {
        ...(projectId && { projectId }),
        ...(q && { searchableText: { search: q } }),
        ...(tags && tags.length > 0 && {
          tags: { hasSome: Array.isArray(tags) ? tags : [tags] }
        })
      },
      include: { user: { select: { id: true, name: true } }, project: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to search lessons learned' });
  }
});

// GET /api/lessons-learned/:projectId - Get project lessons learned
router.get('/:projectId', verifyToken, async (req, res) => {
  try {
    // Check access
    const member = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: req.params.projectId,
          userId: req.user.id
        }
      }
    });

    if (!member) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const lessons = await prisma.lessonsLearned.findMany({
      where: { projectId: req.params.projectId },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' }
    });

    res.json(lessons);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch lessons learned' });
  }
});

module.exports = router;
