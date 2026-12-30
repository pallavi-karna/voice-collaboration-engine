const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('public/index.html', 'utf8');
const inlineScripts = [...html.matchAll(/<script\\b(?![^>]*\\bsrc=)[^>]*>([\\s\\S]*?)<\\/script>/gi)];

if (inlineScripts.length === 0) {
  throw new Error('No inline client script was found in public/index.html');
}

for (const [index, match] of inlineScripts.entries()) {
  new vm.Script(match[1], { filename: 'public/index.html:inline-script-' + (index + 1) });
}

console.log('Client syntax check passed (' + inlineScripts.length + ' inline script).');
