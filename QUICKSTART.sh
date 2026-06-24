#!/bin/bash

# Geotechnical Platform - Quick Start Script
# Run: chmod +x QUICKSTART.sh && ./QUICKSTART.sh

set -e

echo "🚀 Geotechnical Platform - Quick Start"
echo "======================================"
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker Desktop."
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose."
    exit 1
fi

echo "✅ Docker and Docker Compose found"
echo ""

# Check if .env file exists for backend
if [ ! -f "backend/.env" ]; then
    echo "📝 Creating backend/.env file..."
    cp backend/.env.example backend/.env
    echo "⚠️  Please edit backend/.env with your AWS credentials before continuing"
    echo "   Required: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_S3_BUCKET"
    echo ""
    read -p "Press Enter after updating backend/.env..."
fi

echo "🐳 Starting Docker containers..."
docker-compose up -d

echo ""
echo "⏳ Waiting for services to start..."
sleep 10

# Check if services are running
echo ""
if docker ps | grep -q geotechnical; then
    echo "✅ Services started successfully!"
    echo ""
    echo "🌐 Access the application:"
    echo "   Frontend:  http://localhost:3000"
    echo "   Backend:   http://localhost:5000"
    echo "   Database:  localhost:5432"
    echo ""
    echo "📝 First steps:"
    echo "   1. Register at http://localhost:3000/register"
    echo "   2. Login with your email"
    echo "   3. Create a test project"
    echo "   4. Upload a test file"
    echo ""
    echo "🛑 To stop: docker-compose down"
    echo "📋 To view logs: docker-compose logs -f"
    echo ""
    echo "📖 For detailed guide, see GETTING_STARTED.md"
else
    echo "❌ Failed to start services"
    echo "📋 Check logs: docker-compose logs"
    exit 1
fi
