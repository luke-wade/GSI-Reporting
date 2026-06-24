# Getting Started Guide

Complete step-by-step guide to set up and run the Geotechnical Platform locally or in production.

## Local Development Setup (5 minutes)

### Option 1: Docker Compose (Recommended)

**Prerequisites**: Docker & Docker Compose installed

```bash
# 1. Clone/navigate to project
cd geotechnical-platform

# 2. Set up environment file
cp backend/.env.example backend/.env

# 3. Edit backend/.env with your AWS credentials
# IMPORTANT: Set these variables for file uploads to work
# - AWS_ACCESS_KEY_ID
# - AWS_SECRET_ACCESS_KEY
# - AWS_S3_BUCKET

# 4. Start all services
docker-compose up -d

# 5. Wait for services to start (about 30 seconds)
# Check logs: docker-compose logs -f

# 6. Access the application
# Frontend: http://localhost:3000
# Backend API: http://localhost:5000
# Database: localhost:5432 (psql)
```

### Option 2: Manual Setup

**Prerequisites**: Node.js 16+, PostgreSQL 12+, npm

#### Backend

```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env file with your configuration
nano .env

# Set up database
npx prisma migrate dev --name init

# Start development server
npm run dev
# API runs on http://localhost:5000
```

#### Frontend (in new terminal)

```bash
cd frontend

# Install dependencies
npm install

# Start React app
npm start
# App opens at http://localhost:3000
```

## First Login

1. **Create account** at `http://localhost:3000/register`
   - Name: Your Name
   - Email: your@company.com
   - Password: (min 8 characters)

2. **Login** with credentials

3. **Create a test project**
   - Click "New Project"
   - Fill in: Name, Location, Description
   - Click "Create Project"

4. **Upload a test file**
   - Open project
   - Click "Documentation" tab
   - Upload a photo or document
   - Select type, add title & notes

5. **Try other features**
   - Add team members (in overview)
   - Create lessons learned
   - Generate summaries

## Database Commands

```bash
# Run migrations
npx prisma migrate dev

# View database schema
npx prisma studio

# Seed sample data
npx prisma db seed

# Reset database
npx prisma migrate reset

# Generate Prisma client
npx prisma generate
```

## API Testing

### With cURL

```bash
# Register user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@company.com",
    "password": "testpass123",
    "name": "Test User",
    "role": "FIELD_ENGINEER"
  }'

# Login
RESPONSE=$(curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@company.com",
    "password": "testpass123"
  }')

TOKEN=$(echo $RESPONSE | jq -r '.token')
echo $TOKEN

# Get current user
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:5000/api/auth/me

# List projects
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:5000/api/projects
```

### With Postman

1. Import collection from `postman-collection.json` (if available)
2. Set base URL: `http://localhost:5000/api`
3. After login, copy token and set in Authorization tab
4. Test endpoints with pre-configured requests

## Frontend Environment Variables

Create `frontend/.env`:

```
REACT_APP_API_URL=http://localhost:5000/api
```

For production:
```
REACT_APP_API_URL=https://api.yourdomain.com
```

## Backend Environment Variables

Required in `backend/.env`:

```
# Database
DATABASE_URL=postgresql://geotechnical:password@localhost:5432/geotechnical_db

# JWT
JWT_SECRET=your-secret-key-min-32-chars

# AWS (for file uploads)
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=geotechnical-platform

# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

## Production Deployment Checklist

### Pre-Deployment
- [ ] Change all default passwords
- [ ] Set strong JWT_SECRET (32+ random characters)
- [ ] Configure AWS S3 bucket with encryption
- [ ] Enable HTTPS/SSL on domain
- [ ] Set up automated database backups
- [ ] Configure logging and monitoring
- [ ] Review security group rules
- [ ] Update FRONTEND_URL in backend env

### Backend Deployment
- [ ] Build production image: `docker build -t geotechnical-backend:prod .`
- [ ] Push to ECR/Docker registry
- [ ] Deploy to EC2/ECS
- [ ] Run database migrations: `npx prisma migrate deploy`
- [ ] Test API endpoints
- [ ] Set up PM2 process manager
- [ ] Configure CloudWatch logs
- [ ] Enable auto-scaling

### Frontend Deployment
- [ ] Build for production: `npm run build`
- [ ] Upload to S3
- [ ] Create CloudFront distribution
- [ ] Configure Route 53 DNS
- [ ] Test all pages
- [ ] Enable caching headers
- [ ] Configure 404 error page to index.html

### Database Deployment
- [ ] Create RDS PostgreSQL instance
- [ ] Configure security groups
- [ ] Enable automated backups (daily)
- [ ] Enable multi-AZ for production
- [ ] Run migration: `npx prisma migrate deploy`
- [ ] Test connectivity from EC2
- [ ] Set up CloudWatch monitoring

### Post-Deployment
- [ ] Monitor logs and errors
- [ ] Verify SSL certificate
- [ ] Test file uploads to S3
- [ ] Confirm email notifications (if configured)
- [ ] Load test with concurrent users
- [ ] Test database failover
- [ ] Document deployment process
- [ ] Set up monitoring alerts

## Troubleshooting

### "Cannot connect to database"
```bash
# Check PostgreSQL is running
docker ps | grep postgres

# Or verify connection string
psql "postgresql://geotechnical:password@localhost:5432/geotechnical_db"
```

### "File upload fails"
```bash
# Verify AWS credentials are set
echo $AWS_ACCESS_KEY_ID
echo $AWS_S3_BUCKET

# Test S3 access
aws s3 ls s3://your-bucket-name
```

### "Port 5000 already in use"
```bash
# Find process using port
lsof -i :5000

# Kill process
kill -9 <PID>

# Or use different port
PORT=5001 npm run dev
```

### "React app shows blank page"
```bash
# Check browser console for errors
# Check Network tab for API requests

# Clear browser cache
# Ctrl+Shift+Delete (Windows/Linux)
# Cmd+Shift+Delete (Mac)
```

### "Prisma migration fails"
```bash
# Reset database (deletes all data)
npx prisma migrate reset

# Or manually run SQL
psql geotechnical_db
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
```

## Common Tasks

### Add New User Role
1. Update `prisma/schema.prisma` - add to `UserRole` enum
2. Run: `npx prisma migrate dev --name add_new_role`
3. Update `MemberRole` enum for project permissions
4. Update frontend role checking logic

### Change S3 Bucket
1. Create new S3 bucket
2. Update `AWS_S3_BUCKET` env variable
3. Restart backend service
4. Old files in previous bucket remain accessible

### Extend Project Schema
1. Edit `prisma/schema.prisma`
2. Add fields to `Project` model
3. Run: `npx prisma migrate dev --name describe_change`
4. Update API routes to handle new fields
5. Update frontend components

### Generate Test Data
```bash
# Create seed.js in backend/prisma/
# Then run: npx prisma db seed
```

## Performance Optimization Tips

1. **Database**: Add indexes for frequently queried fields
2. **S3**: Enable CloudFront CDN for file delivery
3. **Frontend**: Use React.lazy() for code splitting
4. **Backend**: Implement caching for frequently accessed data
5. **Images**: Compress before upload, use modern formats (WebP)

## Security Reminders

- Never commit `.env` files
- Rotate AWS credentials regularly
- Use HTTPS only in production
- Enable WAF on CloudFront
- Regularly update dependencies: `npm audit fix`
- Enable MFA on AWS account
- Use VPC for RDS database
- Implement rate limiting on API
- Log all file uploads and access

## Support & Resources

- **API Docs**: See README.md for endpoint documentation
- **Database**: Run `npx prisma studio` to visualize data
- **Logs**: Check `docker-compose logs` for debugging
- **AWS Console**: https://console.aws.amazon.com
- **PostgreSQL**: `psql -U user -d database_name -h localhost`

---

**Questions?** Contact your development team or check the main README.md
