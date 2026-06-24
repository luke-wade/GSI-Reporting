const express = require('express');
const multer = require('multer');
const AWS = require('aws-sdk');
const { PrismaClient } = require('@prisma/client');
const authRoute = require('./auth');

const router = express.Router();
const prisma = new PrismaClient();
const { verifyToken } = authRoute;

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }
});

// POST /api/site-plans - Upload site plan
router.post('/', verifyToken, upload.single('file'), async (req, res) => {
  try {
    const { projectId, name } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    // Check access
    const member = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: req.user.id
        }
      }
    });

    if (!member || member.role === 'VIEWER') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Upload to S3
    const key = `projects/${projectId}/site-plans/${Date.now()}-${req.file.originalname}`;

    const params = {
      Bucket: process.env.AWS_S3_BUCKET || 'geotechnical-platform',
      Key: key,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
      ACL: 'private'
    };

    await s3.upload(params).promise();
    const s3Url = `https://${params.Bucket}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${key}`;

    // Create site plan record
    const sitePlan = await prisma.sitePlan.create({
      data: {
        projectId,
        name: name || req.file.originalname,
        fileKey: key,
        s3Url,
        uploadedBy: req.user.id
      }
    });

    res.status(201).json(sitePlan);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to upload site plan' });
  }
});

// GET /api/site-plans/:projectId - Get project site plans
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

    const sitePlans = await prisma.sitePlan.findMany({
      where: { projectId: req.params.projectId },
      orderBy: { uploadedAt: 'desc' }
    });

    res.json(sitePlans);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch site plans' });
  }
});

module.exports = router;
