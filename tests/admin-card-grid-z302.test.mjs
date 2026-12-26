import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../js/module-registry.js', import.meta.url), 'utf8');
test('z302: preview design — 3 column grid, not auto-fill 5 column', () => {
  assert.match(src, /class="apgrid"/);
  assert.doesNotMatch(src, /repeat\(auto-fill,minmax\(120px/);
});
test('z302: description max 2 lines', () => {
  assert.match(src, /MR_HINT='display:-webkit-box;-webkit-box-orient:vertical;'\s*\+'-webkit-line-clamp:2;line-clamp:2;overflow:hidden'/);
});
test('z302: all cards equal height', () => {
  assert.match(src, /class="apitem apcard"/);
  assert.match(src, /class="apstar"/);
  assert.doesNotMatch(src, /MR_CARD/);
});
test('z302: syntax + version markers', () => {
  new Function(src);
  for (const f of ['../js/ver.txt', '../js/s.js', '../index.html'])
    assert.match(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), /2026\.12\.26z232/);
});
