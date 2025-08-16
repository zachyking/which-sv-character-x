#!/usr/bin/env node

/**
 * Bundle size analysis script
 * Analyzes the Next.js build output and reports on bundle sizes
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BUILD_DIR = '.next';
const STATIC_DIR = path.join(BUILD_DIR, 'static');

/**
 * Get file size in a human-readable format
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Analyze JavaScript bundles
 */
function analyzeJSBundles() {
  const chunksDir = path.join(STATIC_DIR, 'chunks');
  if (!fs.existsSync(chunksDir)) {
    console.log('❌ Build directory not found. Run "npm run build" first.');
    return;
  }

  console.log('📦 JavaScript Bundle Analysis\n');

  const files = fs
    .readdirSync(chunksDir, { recursive: true })
    .filter((file) => file.endsWith('.js'))
    .map((file) => {
      const filePath = path.join(chunksDir, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        size: stats.size,
        path: filePath,
      };
    })
    .sort((a, b) => b.size - a.size);

  let totalSize = 0;
  const categories = {
    main: [],
    vendor: [],
    characters: [],
    pages: [],
    other: [],
  };

  files.forEach((file) => {
    totalSize += file.size;

    if (file.name.includes('main') || file.name.includes('webpack')) {
      categories.main.push(file);
    } else if (
      file.name.includes('vendor') ||
      file.name.includes('node_modules')
    ) {
      categories.vendor.push(file);
    } else if (file.name.includes('character')) {
      categories.characters.push(file);
    } else if (file.name.includes('pages') || file.name.includes('app')) {
      categories.pages.push(file);
    } else {
      categories.other.push(file);
    }
  });

  console.log(`Total JS Bundle Size: ${formatBytes(totalSize)}\n`);

  // Report by category
  Object.entries(categories).forEach(([category, files]) => {
    if (files.length === 0) return;

    const categorySize = files.reduce((sum, file) => sum + file.size, 0);
    const percentage = ((categorySize / totalSize) * 100).toFixed(1);

    console.log(
      `${category.toUpperCase()} (${formatBytes(categorySize)} - ${percentage}%):`
    );
    files.slice(0, 5).forEach((file) => {
      console.log(`  ${file.name}: ${formatBytes(file.size)}`);
    });
    if (files.length > 5) {
      console.log(`  ... and ${files.length - 5} more files`);
    }
    console.log();
  });

  // Performance recommendations
  console.log('🚀 Performance Recommendations:\n');

  if (totalSize > 1024 * 1024) {
    // > 1MB
    console.log('⚠️  Total bundle size is large (>1MB). Consider:');
    console.log('   - Code splitting for character data');
    console.log('   - Tree shaking unused dependencies');
    console.log('   - Dynamic imports for heavy components');
  }

  const largeFiles = files.filter((f) => f.size > 100 * 1024); // > 100KB
  if (largeFiles.length > 0) {
    console.log('⚠️  Large individual files detected:');
    largeFiles.forEach((file) => {
      console.log(`   - ${file.name}: ${formatBytes(file.size)}`);
    });
  }

  const characterFiles = categories.characters;
  if (characterFiles.length > 0) {
    const characterSize = characterFiles.reduce((sum, f) => sum + f.size, 0);
    console.log(
      `✅ Character data code splitting: ${formatBytes(characterSize)} across ${characterFiles.length} chunks`
    );
  }

  return {
    totalSize,
    categories,
    files: files.slice(0, 10), // Top 10 largest files
  };
}

/**
 * Analyze CSS bundles
 */
function analyzeCSSBundles() {
  const cssDir = path.join(STATIC_DIR, 'css');
  if (!fs.existsSync(cssDir)) {
    return;
  }

  console.log('\n🎨 CSS Bundle Analysis\n');

  const cssFiles = fs
    .readdirSync(cssDir)
    .filter((file) => file.endsWith('.css'))
    .map((file) => {
      const filePath = path.join(cssDir, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        size: stats.size,
        path: filePath,
      };
    })
    .sort((a, b) => b.size - a.size);

  const totalCSSSize = cssFiles.reduce((sum, file) => sum + file.size, 0);
  console.log(`Total CSS Size: ${formatBytes(totalCSSSize)}\n`);

  cssFiles.forEach((file) => {
    console.log(`${file.name}: ${formatBytes(file.size)}`);
  });

  if (totalCSSSize > 100 * 1024) {
    // > 100KB
    console.log('\n⚠️  CSS bundle is large. Consider:');
    console.log('   - Purging unused Tailwind classes');
    console.log('   - Critical CSS extraction');
    console.log('   - CSS code splitting');
  }

  return { totalCSSSize, cssFiles };
}

/**
 * Analyze image assets
 */
function analyzeImages() {
  const publicDir = 'public';
  if (!fs.existsSync(publicDir)) {
    return;
  }

  console.log('\n🖼️  Image Asset Analysis\n');

  function getImagesRecursive(dir) {
    const items = fs.readdirSync(dir);
    let images = [];

    items.forEach((item) => {
      const itemPath = path.join(dir, item);
      const stats = fs.statSync(itemPath);

      if (stats.isDirectory()) {
        images = images.concat(getImagesRecursive(itemPath));
      } else if (/\.(jpg|jpeg|png|gif|svg|webp|avif)$/i.test(item)) {
        images.push({
          name: path.relative(publicDir, itemPath),
          size: stats.size,
          path: itemPath,
        });
      }
    });

    return images;
  }

  const images = getImagesRecursive(publicDir).sort((a, b) => b.size - a.size);
  const totalImageSize = images.reduce((sum, img) => sum + img.size, 0);

  console.log(`Total Image Size: ${formatBytes(totalImageSize)}\n`);

  images.slice(0, 10).forEach((img) => {
    console.log(`${img.name}: ${formatBytes(img.size)}`);
  });

  if (images.length > 10) {
    console.log(`... and ${images.length - 10} more images`);
  }

  const largeImages = images.filter((img) => img.size > 500 * 1024); // > 500KB
  if (largeImages.length > 0) {
    console.log('\n⚠️  Large images detected:');
    largeImages.forEach((img) => {
      console.log(`   - ${img.name}: ${formatBytes(img.size)}`);
    });
    console.log('   Consider optimizing with Next.js Image component');
  }

  return { totalImageSize, images };
}

/**
 * Generate performance report
 */
function generateReport() {
  console.log('🔍 Silicon Valley Crypto Matcher - Bundle Analysis\n');
  console.log('='.repeat(60));

  const jsAnalysis = analyzeJSBundles();
  const cssAnalysis = analyzeCSSBundles();
  const imageAnalysis = analyzeImages();

  console.log('\n📊 Summary Report\n');
  console.log('='.repeat(60));

  if (jsAnalysis) {
    console.log(`JavaScript: ${formatBytes(jsAnalysis.totalSize)}`);
  }
  if (cssAnalysis) {
    console.log(`CSS: ${formatBytes(cssAnalysis.totalCSSSize)}`);
  }
  if (imageAnalysis) {
    console.log(`Images: ${formatBytes(imageAnalysis.totalImageSize)}`);
  }

  const totalSize =
    (jsAnalysis?.totalSize || 0) +
    (cssAnalysis?.totalCSSSize || 0) +
    (imageAnalysis?.totalImageSize || 0);

  console.log(`\nTotal Asset Size: ${formatBytes(totalSize)}`);

  // Performance score
  let score = 100;
  if (jsAnalysis?.totalSize > 1024 * 1024) score -= 20; // -20 for JS > 1MB
  if (cssAnalysis?.totalCSSSize > 200 * 1024) score -= 10; // -10 for CSS > 200KB
  if (imageAnalysis?.totalImageSize > 5 * 1024 * 1024) score -= 15; // -15 for images > 5MB

  console.log(`\n🎯 Performance Score: ${score}/100`);

  if (score >= 90) {
    console.log('🟢 Excellent bundle optimization!');
  } else if (score >= 70) {
    console.log('🟡 Good bundle size, room for improvement');
  } else {
    console.log('🔴 Bundle size needs optimization');
  }

  // Save report to file
  const reportData = {
    timestamp: new Date().toISOString(),
    javascript: jsAnalysis,
    css: cssAnalysis,
    images: imageAnalysis,
    totalSize,
    score,
  };

  fs.writeFileSync('bundle-analysis.json', JSON.stringify(reportData, null, 2));
  console.log('\n📄 Detailed report saved to bundle-analysis.json');
}

// Run analysis
if (require.main === module) {
  try {
    generateReport();
  } catch (error) {
    console.error('❌ Error analyzing bundle:', error.message);
    process.exit(1);
  }
}

module.exports = {
  analyzeJSBundles,
  analyzeCSSBundles,
  analyzeImages,
  generateReport,
};
