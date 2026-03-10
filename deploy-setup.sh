#!/bin/bash

# Mimosa AWS Deployment Setup Script
# This script helps set up the application on a fresh EC2 instance

set -e  # Exit on any error

echo "Mimosa AWS Deployment Setup"
echo "================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running on Ubuntu/Debian
if [ ! -f /etc/debian_version ]; then
    echo -e "${RED}This script is designed for Ubuntu/Debian systems${NC}"
    exit 1
fi

# Check if running as root
if [ "$EUID" -eq 0 ]; then
    echo -e "${RED}Please run this script as a regular user, not root${NC}"
    exit 1
fi

echo -e "${GREEN}System check passed${NC}"
echo ""

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Create swap file if needed (prevents OOM kills during npm install)
SWAP_SIZE="512M"
if [ ! -f /swapfile ]; then
    echo "Creating ${SWAP_SIZE} swap file to prevent OOM kills during install..."
    sudo fallocate -l $SWAP_SIZE /swapfile
    sudo chmod 600 /swapfile
    sudo mkswap /swapfile
    sudo swapon /swapfile
    echo "/swapfile none swap sw 0 0" | sudo tee -a /etc/fstab
    echo -e "${GREEN}Swap file created and enabled${NC}"
else
    echo -e "${GREEN}Swap file already exists${NC}"
fi
echo ""

# Update system
echo "Updating system packages..."
sudo apt update && sudo apt upgrade -y
echo -e "${GREEN}System updated${NC}"
echo ""

# Install Node.js 20.x if not already installed
if ! command_exists node || [ "$(node -v | cut -d'v' -f2 | cut -d'.' -f1)" -lt 20 ]; then
    echo "Installing Node.js 20.x LTS..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt install -y nodejs
    echo -e "${GREEN}Node.js installed: $(node -v)${NC}"
else
    echo -e "${GREEN}Node.js already installed: $(node -v)${NC}"
fi
echo ""

# Install Git
if ! command_exists git; then
    echo "Installing Git..."
    sudo apt install -y git
    echo -e "${GREEN}Git installed${NC}"
else
    echo -e "${GREEN}Git already installed: $(git --version)${NC}"
fi
echo ""

# Install PostgreSQL client
if ! command_exists psql; then
    echo "Installing PostgreSQL client..."
    sudo apt install -y postgresql-client
    echo -e "${GREEN}PostgreSQL client installed${NC}"
else
    echo -e "${GREEN}PostgreSQL client already installed${NC}"
fi
echo ""

# Install PM2
if ! command_exists pm2; then
    echo "Installing PM2..."
    sudo npm install -g pm2
    echo -e "${GREEN}PM2 installed${NC}"
else
    echo -e "${GREEN}PM2 already installed: $(pm2 -v)${NC}"
fi
echo ""

# Install build essentials
echo "Installing build essentials..."
sudo apt install -y build-essential
echo -e "${GREEN}Build tools installed${NC}"
echo ""

# Install Nginx
read -p "Do you want to install Nginx? (y/n): " install_nginx
if [ "$install_nginx" = "y" ] || [ "$install_nginx" = "Y" ]; then
    if ! command_exists nginx; then
        echo "Installing Nginx..."
        sudo apt install -y nginx
        sudo systemctl enable nginx
        sudo systemctl start nginx
        echo -e "${GREEN}Nginx installed and started${NC}"
    else
        echo -e "${GREEN}Nginx already installed${NC}"
    fi
fi
echo ""

# Create logs directory
echo "Creating logs directory..."
mkdir -p logs
echo -e "${GREEN}Logs directory created${NC}"
echo ""

# Install dependencies one-by-one to avoid OOM on low-memory servers
echo "Installing Node.js dependencies..."
if [ ! -f install-deps.sh ]; then
    echo -e "${RED}install-deps.sh not found. Make sure you are in the project root.${NC}"
    exit 1
fi
bash install-deps.sh
echo -e "${GREEN}Dependencies installed${NC}"
echo ""

# Check for .env file
if [ ! -f .env ]; then
    echo -e "${YELLOW}No .env file found${NC}"
    echo "Creating .env from template..."

    cat > .env << 'EOF'
# Database Configuration - AWS RDS PostgreSQL
DATABASE_URL="postgresql://postgres:YOUR_RDS_PASSWORD@your-rds-endpoint.region.rds.amazonaws.com:5432/mimosa_db?sslmode=require&connection_limit=10&pool_timeout=20"

# NextAuth.js Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=CHANGE_ME_use_openssl_rand_base64_32

# Logging
LOG_LEVEL=info

# Unipile API Configuration
UNIPILE_DNS='api8.unipile.com:13831'
UNIPILE_API_URL=https://api8.unipile.com:13831
UNIPILE_KEY='YOUR_UNIPILE_KEY'
UNIPILE_API_KEY='YOUR_UNIPILE_API_KEY'

# JWT Secret for Process Server Authentication
NEXT_PUBLIC_JWT_SECRET=CHANGE_ME_use_openssl_rand_base64_32

# Node Environment
NODE_ENV=production
EOF

    echo -e "${YELLOW}.env file created with placeholder values${NC}"
    echo -e "${RED}IMPORTANT: Edit .env and fill in your actual credentials before starting the app${NC}"
    echo "Run: nano .env"
else
    echo -e "${GREEN}.env file exists${NC}"
fi
echo ""

# Generate Prisma Client
echo "Generating Prisma Client..."
npx prisma generate
echo -e "${GREEN}Prisma Client generated${NC}"
echo ""

# Run migrations
read -p "Do you want to run database migrations now? (y/n): " run_migrations
if [ "$run_migrations" = "y" ] || [ "$run_migrations" = "Y" ]; then
    echo "Running Prisma migrations..."
    npx prisma migrate deploy
    echo -e "${GREEN}Migrations completed${NC}"
fi
echo ""

# Setup PM2
read -p "Do you want to start the application with PM2? (y/n): " start_pm2
if [ "$start_pm2" = "y" ] || [ "$start_pm2" = "Y" ]; then
    echo "Starting application with PM2..."
    pm2 start ecosystem.config.js
    pm2 save

    echo ""
    echo "Setting up PM2 to start on boot..."
    pm2 startup | grep "sudo" | sh

    echo -e "${GREEN}Application started with PM2${NC}"
    echo ""
    echo "Useful PM2 commands:"
    echo "  pm2 status          - Check status"
    echo "  pm2 logs mimosa     - View logs"
    echo "  pm2 restart mimosa  - Restart app"
    echo "  pm2 stop mimosa     - Stop app"
fi
echo ""

echo "================================"
echo -e "${GREEN}Setup Complete!${NC}"
echo "================================"
echo ""
echo "Next steps:"
echo "1. Edit .env with your actual credentials: nano .env"
echo "2. Run migrations: npx prisma migrate deploy"
echo "3. Start with PM2: pm2 start ecosystem.config.js"
echo ""
echo "Access your application at: http://$(curl -s ifconfig.me):3000"
