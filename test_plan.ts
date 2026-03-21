import fs from 'fs';
const content = fs.readFileSync('src/pages/ContentHistory.tsx', 'utf-8');
console.log(content.includes('ExternalLink'));
