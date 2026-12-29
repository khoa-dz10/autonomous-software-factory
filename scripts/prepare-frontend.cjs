const fs = require('node:fs');
const html = fs.readFileSync('web/index.html', 'utf8');
const pattern = /<script>[\s\S]*?<\/script>/g;
if ((html.match(pattern) || []).length !== 1) throw new Error('Expected one legacy script');
fs.mkdirSync('dist', {recursive:true});
fs.copyFileSync('web/studio.css','dist/studio.css');
fs.writeFileSync('dist/index.html', html.replace(pattern, '<script type="module" src="main.js"></script>'), 'utf8');
