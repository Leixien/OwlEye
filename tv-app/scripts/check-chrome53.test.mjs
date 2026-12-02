import { describe, expect, it } from 'vitest';
import { checkCss, checkHtml, checkJs } from './check-chrome53.mjs';

describe('checkJs', () => {
  it.each([
    'async function f() {}',
    'const f = async () => 1;',
    'a?.b',
    'a ?? b',
    'class A { x = 1 }',
    'const o = { ...p };',
    'import x from "y";',
    'console.log(import.meta.url)',
    'Object.entries(o)',
    'Object.values(o)',
    '"a".padStart(2)',
    '[[1]].flat()',
    'p.finally(f)',
  ])('rejects %s', (code) => expect(checkJs(code)).not.toBeNull());

  it.each([
    '(function(){ "use strict"; const [a, ...b] = [1, 2]; class A { m() { return 2 ** 3; } } })();',
    'function* g() { yield 1; }',
    '[1].includes(1)',
    'var s = "async function in a string is fine";',
  ])('accepts %s', (code) => expect(checkJs(code)).toBeNull());
});

describe('checkCss', () => {
  it.each([
    'a{display:grid}',
    'a{display: inline-grid}',
    'a{gap:4px}',
    'a{column-gap:4px}',
    'a{aspect-ratio:16/9}',
    ':is(a){}',
  ])('rejects %s', (code) => expect(checkCss(code)).not.toBeNull());
  it('accepts flexbox', () => expect(checkCss('a{display:flex;margin:0 4px}')).toBeNull());
});

describe('checkHtml', () => {
  it('rejects module scripts', () =>
    expect(checkHtml('<script type="module" src="a.js">')).not.toBeNull());
  it('accepts deferred classic scripts', () =>
    expect(checkHtml('<script defer src="a.js">')).toBeNull());
});
