const fs = require('fs');
const babel = require('@babel/core');

const options = {
  plugins: [
    ['@babel/plugin-transform-typescript', { isTSX: true }]
  ],
  retainLines: true
};


const file = 'src/app/pages/AssistantPage.tsx';
const dest = 'src/app/pages/AssistantPage.jsx';

const code = fs.readFileSync(file, 'utf8');
const result = babel.transformSync(code, options);

fs.writeFileSync(dest, result.code);
console.log('Transpiled ' + file + ' to ' + dest);
