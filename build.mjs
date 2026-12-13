/* .tmp/ এর কম্পাইল করা ফাইল + CSS মিলিয়ে একটি HTML বানায়, যা সরাসরি ফোনে খোলা যায় */
import { readFileSync, writeFileSync, copyFileSync, readdirSync } from 'node:fs';

const order = ['types', 'config', 'state', 'canvas', 'templates', 'ui', 'gestures', 'export', 'cloud', 'main'];
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const js = order.map((n) => read(`.tmp/${n}.js`).replace(/^"use strict";\s*/m, '')).join('\n');
const html = read('src/index.html')
  .replace('/*__CSS__*/', () => read('src/styles.css'))
  .replace('/*__JS__*/', () => `"use strict";\n(() => {\n${js}\n})();`);

writeFileSync(new URL('dist/index.html', import.meta.url), html);
for (const f of readdirSync(new URL('public', import.meta.url)))
  copyFileSync(new URL(`public/${f}`, import.meta.url), new URL(`dist/${f}`, import.meta.url));
console.log('তৈরি হয়েছে: dist/index.html');
