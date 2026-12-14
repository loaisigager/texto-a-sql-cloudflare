#!/bin/bash

# Deploy script for AI SQL Query Builder to Cloudflare Workers

echo "🚀 Starting deployment to Cloudflare Workers..."
echo ""

# Step 1: Build Next.js
echo "📦 Step 1/3: Building Next.js..."
npm run build
if [ $? -ne 0 ]; then
    echo "❌ Next.js build failed!"
    exit 1
fi
echo "✅ Next.js build completed"
echo ""

# Step 2: Build for Cloudflare
echo "🔧 Step 2/3: Building for Cloudflare with OpenNext..."
npx @opennextjs/cloudflare build
if [ $? -ne 0 ]; then
    echo "❌ OpenNext build failed!"
    exit 1
fi
echo "✅ OpenNext build completed"
echo ""

# Step 3: Deploy to Cloudflare
echo "☁️  Step 3/3: Deploying to Cloudflare Workers..."
npx wrangler deploy
if [ $? -ne 0 ]; then
    echo "❌ Deployment failed!"
    exit 1
fi
echo ""
echo "🎉 Deployment completed successfully!"
echo "🌐 URL: https://texto-a-sql-cloudflare.loaisigager.workers.dev/"