# Geotechnical Project Communication Platform

Complete digital platform for geotechnical specialty contractors to eliminate paper-based site reporting and improve project communication.

## Features

- **Project Management**: Create and manage projects with team members
- **Document Hub**: Upload photos, forms, site plans, and documents with automatic timestamping
- **Real-time Collaboration**: Team members can view project progress instantly
- **Lessons Learned**: Capture, tag, and search field insights for future project reuse
- **Automated Summaries**: Generate weekly and monthly PMO summaries automatically
- **Role-Based Access**: Different permissions for Admins, PMs, Field Engineers, and Superintendents
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- **Company Email Authentication**: Secure login with company email and SSO-ready

## Tech Stack

- **Frontend**: React 18 + React Router
- **Mobile**: React Native + Expo (ready for app store distribution)
- **Backend**: Node.js + Express
- **Database**: PostgreSQL with Prisma ORM
- **File Storage**: AWS S3
- **Authentication**: JWT + Auth0/Okta integration support
- **Hosting**: AWS (EC2, RDS, S3, CloudFront)

## Project Structure

```
geotechnical-platform/
├── backend/           # Node.js/Express API
├── frontend/          # React web application
├── mobile/            # React Native mobile app
├── docs/              # Documentation
└── README.md
```

## Quick Start

### Prerequisites

- Node.js 16+ and npm
- PostgreSQL 12+
- AWS Account (for S3 storage and hosting)
- Git

### Backend Setup

1. **Navigate to backend directory**
```bash
cd backend
npm install
```

2. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your configuration:
# - DATABASE_URL: PostgreSQL connection string
# - JWT_SECRET: Your secret key
# - AWS credentials and S3 bucket name
```

3. **Setup database**
```bash
npx prisma migrate dev --name init
npx prisma db seed  # Optional: seed with sample data
```

4. **Start development server**
```bash
npm run dev
```

Server runs on `http://localhost:5000`

### Frontend Setup

1. **Navigate to frontend directory**
```bash
cd frontend
npm install
```

2. **Configure environment**
```bash
cat > .env << EOF
REACT_APP_API_URL=http://localhost:5000/api
EOF
```

3. **Start development server**
```bash
npm start
```

App runs on `http://localhost:3000`

### Mobile Setup (Optional)

1. **Navigate to mobile directory**
```bash
cd mobile
npm install -g expo-cli
npm install
```

2. **Start development**
```bash
expo start
```

Scan QR code with Expo Go app on iOS/Android

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Projects
- `GET /api/projects` - List user's projects (alphabetical)
- `POST /api/projects` - Create new project
- `GET /api/projects/:id` - Get project details
- `PATCH /api/projects/:id` - Update project
- `POST /api/projects/:id/members` - Add team member

### Project Entries (Files)
- `POST /api/entries` - Upload file with metadata
- `GET /api/entries/:projectId` - Get project files (paginated)
- `GET /api/entries/:projectId/download/:id` - Get signed S3 download URL

### Site Plans
- `POST /api/site-plans` - Upload site plan
- `GET /api/site-plans/:projectId` - Get project site plans

### Lessons Learned
- `POST /api/lessons-learned` - Create lesson learned
- `GET /api/lessons-learned/search` - Search lessons learned with tags
- `GET /api/lessons-learned/:projectId` - Get project lessons

### Summaries
- `GET /api/summaries/:projectId` - Get project summaries
- `POST /api/summaries` - Generate manual summary
- `POST /api/summaries/:projectId/auto-generate` - Auto-generate weekly summaries

### Users
- `GET /api/users` - List all users (admin only)
- `GET /api/users/search` - Search users by email/name

## Deployment

### Prerequisites for Production
- AWS Account with proper IAM permissions
- RDS PostgreSQL instance
- S3 bucket with appropriate policies
- SSL certificate (AWS Certificate Manager)
- Domain name

### Deployment Steps

1. **Build Backend**
```bash
cd backend
npm install --production
```

2. **Build Frontend**
```bash
cd frontend
npm run build
# Outputs to frontend/build directory
```

3. **Deploy to AWS**

**Backend (EC2)**:
- Create EC2 instance (t3.small or larger)
- Install Node.js and PostgreSQL client
- Upload backend code
- Set environment variables
- Install dependencies: `npm install --production`
- Start with PM2: `npm install -g pm2 && pm2 start server.js --name geotechnical-api`

**Frontend (S3 + CloudFront)**:
- Create S3 bucket with website hosting enabled
- Upload `build/` directory contents
- Create CloudFront distribution pointing to S3 bucket
- Configure Route 53 DNS

**Database (RDS)**:
- Create PostgreSQL RDS instance
- Run Prisma migrations: `npx prisma migrate deploy`
- Ensure security group allows EC2 instance access

**Environment Configuration**:
Set environment variables in EC2:
```bash
export DATABASE_URL="postgresql://user:password@rds-endpoint:5432/db"
export JWT_SECRET="your-secure-key"
export AWS_ACCESS_KEY_ID="your-key"
export AWS_SECRET_ACCESS_KEY="your-secret"
export AWS_S3_BUCKET="your-bucket"
export FRONTEND_URL="https://yourdomain.com"
```

### Docker Deployment (Alternative)

**Backend Dockerfile**:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
RUN npx prisma generate
EXPOSE 5000
CMD ["node", "server.js"]
```

Build and push to ECR:
```bash
docker build -t geotechnical-backend .
docker tag geotechnical-backend:latest ACCOUNT.dkr.ecr.REGION.amazonaws.com/geotechnical-backend:latest
docker push ACCOUNT.dkr.ecr.REGION.amazonaws.com/geotechnical-backend:latest
```

Deploy to ECS or Kubernetes

## Database Schema

Core tables:
- `User` - User accounts with roles
- `Project` - Project information
- `ProjectMember` - Team membership and roles
- `ProjectEntry` - Uploaded files with metadata
- `SitePlan` - Versioned site plans/drawings
- `LessonsLearned` - Tagged field insights
- `PMOSummary` - Weekly/monthly auto-generated summaries

See `backend/prisma/schema.prisma` for full schema

## User Roles & Permissions

| Role | Create Project | Upload Files | View Projects | Generate Summaries |
|------|---|---|---|---|
| Admin | ✅ | ✅ | ✅ | ✅ |
| Project Manager | ✅ | ✅ | ✅ | ✅ |
| Field Engineer | ❌ | ✅* | ✅ | ❌ |
| Superintendent | ❌ | ✅* | ✅ | ❌ |
| Client | ❌ | ❌ | ✅** | ❌ |

\* Only to assigned projects  
\** View-only access to shared projects

## Security

- All passwords hashed with bcryptjs (10 rounds)
- JWT tokens with 7-day expiration
- CORS enabled for frontend domain only
- Rate limiting on API endpoints
- AWS S3 bucket policies enforce private access
- HTTPS/TLS required for production
- Helmet.js for security headers

## File Upload Limits

- Max file size: 50MB per file
- Max site plan size: 100MB
- Supported formats: JPEG, PNG, GIF, PDF, DOC, DOCX, XLS, XLSX

## Performance Optimizations

- Database query pagination (50 items default)
- Project entries limited to 50 most recent
- S3 CloudFront CDN for file delivery
- Automatic database backups (RDS)
- Connection pooling (Prisma)

## Monitoring

Recommended tools:
- CloudWatch for logs and metrics
- Sentry for error tracking
- New Relic for performance monitoring
- DataDog for infrastructure monitoring

Log output:
- Backend logs: `/var/log/geotechnical-api.log`
- Database query logs: CloudWatch RDS logs

## Troubleshooting

### Database Connection Error
```bash
# Verify PostgreSQL is running
psql -U user -h localhost -d geotechnical_db -c "SELECT 1"

# Check DATABASE_URL format
# postgresql://username:password@localhost:5432/dbname
```

### File Upload Fails
```bash
# Check S3 bucket exists and accessible
aws s3 ls s3://your-bucket-name

# Verify IAM permissions include:
# - s3:PutObject
# - s3:GetObject
# - s3:DeleteObject
```

### Authentication Issues
```bash
# Verify JWT_SECRET is set
echo $JWT_SECRET

# Test token generation
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@company.com","password":"password"}'
```

## Contributing

1. Create feature branch: `git checkout -b feature/your-feature`
2. Commit changes: `git commit -am 'Add feature'`
3. Push to branch: `git push origin feature/your-feature`
4. Submit pull request

## Support

For technical support, contact your IT department or project manager.

## License

Proprietary - Geotechnical Company
