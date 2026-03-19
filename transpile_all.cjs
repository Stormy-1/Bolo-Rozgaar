const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');

const options = {
  plugins: [
    ['@babel/plugin-transform-typescript', { isTSX: true }]
  ],
  retainLines: true
};


function processDirectory(srcDir, destDir) {
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  const entries = fs.readdirSync(srcDir, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      if (entry.name === 'ui') continue; // We manually did UI components 
      processDirectory(srcPath, destPath);
    } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
      const ext = entry.name.endsWith('.tsx') ? '.jsx' : '.js';
      const outPath = destPath.replace(/\.ts(x)?$/, ext);
      
      try {
        const code = fs.readFileSync(srcPath, 'utf8');
        const result = babel.transformSync(code, options);
        fs.writeFileSync(outPath, result.code);
        console.log(`Transpiled ${srcPath} -> ${outPath}`);
      } catch (err) {
        console.error(`Error transpiling ${srcPath}: ${err.message}`);
      }
    }
  }
}

// Convert pages and components
processDirectory('src/app/pages', 'src/app/pages');
processDirectory('src/app/components', 'src/app/components');
processDirectory('src/app/utils', 'src/app/utils');
processDirectory('src/app/data', 'src/app/data');
