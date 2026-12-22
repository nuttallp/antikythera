// Builds dist/antikythera.html: one file, no network requests, no external assets.
import fs from 'node:fs'; import path from 'node:path'; import { bundle } from './serve.mjs';
const root = path.resolve(import.meta.dirname, '..'), js = (await bundle('src/app.js', true)).replace(/<\/script/gi, '<\\/script'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace('/*APP*/', () => js);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true }); fs.writeFileSync(path.join(root, 'dist/antikythera.html'), html); console.log(`dist/antikythera.html ${(html.length / 1024).toFixed(0)} kB`, /https?:\/\/(?!www\.w3\.org)[^"'`\s)]+/g.test(js) ? 'mentions: ' + [...new Set(js.match(/https?:\/\/(?!www\.w3\.org)[^"'`\s)]+/g))].join(' ') : 'no URLs');
