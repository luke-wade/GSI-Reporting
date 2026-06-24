const express = require('express');
const multer = require('multer');
const AWS = require('aws-sdk');
const { PrismaClient } = require('@prisma/client');
const { body, validationResult } = require('express-validator');
const authRoute = require('./auth');

const router = express.Router();
const prisma = new PrismaClient();
const { verifyToken } = authRoute;

// Configure S3
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
});

// Configure multer for memory storage (will upload to S3)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif',
      'application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// POST /api/entries - Upload project entry
router.post('/', verifyToken, upload.single('file'), [
  body('projectId').notEmpty(),
  body('type').isIn(['PHOTO', 'FORM', 'DOCUMENT', 'DRAWING', 'OTHER']),
  body('title').trim().notEmpty(),
  body('personName').trim().notEmpty(),
  body('personRole').trim().notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { projectId, type, title, description, personName, personRole } = req.body;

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
      return res.status(403).json({ error: 'Not authorized to upload' });
    }

    // Upload to S3 if file provided
    let fileKey, s3Url;
    if (req.file) {
      const key = `projects/${projectId}/entries/${Date.now()}-${req.file.originalname}`;

      const params = {
        Bucket: process.env.AWS_S3_BUCKET || 'geotechnical-platform',
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
        ACL: 'private'
      };

      await s3.upload(params).promise();
      fileKey = key;
      s3Url = `https://${params.Bucket}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${key}`;
    }

    // Create entry in database
    const entry = await prisma.projectEntry.create({
      data: {
        projectId,
        type,
        title,
        description,
        fileKey,
        s3Url,
        uploadedBy: req.user.id,
        personName,
        personRole
      }
    });

    res.status(201).json(entry);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to upload entry' });
  }
});

// GET /api/entries/:projectId - Get project entries
router.get('/:projectId', verifyToken, async (req, res) => {
  try {
    const { skip = 0, take = 50 } = req.query;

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

    const entries = await prisma.projectEntry.findMany({
      where: { projectId: req.params.projectId },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { uploadedAt: 'desc' },
      skip: parseInt(skip),
      take: parseInt(take)
    });

    const total = await prisma.projectEntry.count({
      where: { projectId: req.params.projectId }
    });

    res.json({ entries, total });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch entries' });
  }
});

// GET /api/entries/:projectId/download/:id - Get signed S3 URL
router.get('/:projectId/download/:id', verifyToken, async (req, res) => {
  try {
    const entry = await prisma.projectEntry.findUnique({
      where: { id: req.params.id }
    });

    if (!entry || entry.projectId !== req.params.projectId) {
      return res.status(404).json({ error: 'Entry not found' });
    }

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

    if (!entry.fileKey) {
      return res.status(400).json({ error: 'No file associated with entry' });
    }

    // Generate signed URL (expires in 1 hour)
    const url = s3.getSignedUrl('getObject', {
      Bucket: process.env.AWS_S3_BUCKET || 'geotechnical-platform',
      Key: entry.fileKey,
      Expires: 3600
    });

    res.json({ url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate download URL' });
  }
});

module.exports = router;
