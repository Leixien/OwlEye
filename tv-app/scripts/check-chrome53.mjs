// Fails the build if dist/ contains anything Chromium 53 (webOS 4.x) can't run.
// Syntax is checked with a real parser (ES2016, classic script), not grep:
// that catches async/await, ?., ??, class fields, object spread, import/export.
// APIs and CSS can't be parsed for support, so they are checked by pattern.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'acorn';

const JS_APIS = /\bObject\.(entries|values)\b|\.(padStart|padEnd|flat|flatMap|finally)\(/;
const CSS_BANNED =
  /display:\s*(inline-)?grid|(^|[;{\s])(row-|column-)?gap:|aspect-ratio|:is\(|:where\(/;

export function checkJs(code) {
  try {
    parse(code, { ecmaVersion: 2016, sourceType: 'script' });
  } catch (e) {
    return `not ES2016 script syntax: ${e.message}`;
  }
  const m = code.match(JS_APIS);
  return m ? `uses API missing in Chrome 53: ${m[0]}` : null;
}

export function checkCss(code) {
  const m = code.match(CSS_BANNED);
  return m ? `uses CSS missing in Chrome 53: ${m[0].trim()}` : null;
}

export function checkHtml(code) {
  return /type=["']module["']/.test(code) ? 'contains <script type="module">' : null;
}

const checkers = { '.js': checkJs, '.css': checkCss, '.html': checkHtml };

export function checkDir(dir) {
  const errors = [];
  for (const entry of readdirSync(dir, { recursive: true })) {
    const ext = entry.slice(entry.lastIndexOf('.'));
    if (!checkers[ext]) continue;
    const err = checkers[ext](readFileSync(join(dir, entry), 'utf8'));
    if (err) errors.push(`${entry}: ${err}`);
  }
  return errors;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] ?? 'dist';
  const errors = checkDir(dir);
  for (const e of errors) console.error(`chrome53-check: ${e}`);
  if (errors.length) process.exit(1);
  console.log(`chrome53-check: ${dir} OK`);
}
