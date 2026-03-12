#!/usr/bin/env node

// Clean build script for AstroPurse
// Clears Next.js cache before building to prevent parsing errors

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧹 Cleaning Next.js cache...');

try {
  // Remove .next directory
  const nextDir = path.join(process.cwd(), '.next');
  if (fs.existsSync(nextDir)) {
    fs.rmSync(nextDir, { recursive: true, force: true });
    console.log('✅ Removed .next directory');
  }

  // Run build
  console.log('🔨 Building AstroPurse...');
  execSync('npm run build', { stdio: 'inherit' });
  
  console.log('🚀 Build completed successfully!');
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}
