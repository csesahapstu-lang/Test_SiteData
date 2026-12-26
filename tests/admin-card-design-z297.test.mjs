import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../js/module-registry.js', import.meta.url), 'utf8');
test('z297: registry cards are small grid cards, no khulun/User control button row', () => {
  assert.doesNotMatch(src, /data-mr-open/);
  assert.doesNotMatch(src, />খুলুন<\/button>/);
  assert.doesNotMatch(src, /🎛️ User control<\/button>/);
  assert.match(src, /class="apgrid"/);
  assert.match(src, /class="apitem apcard"/);
});
test('z297/z306: card tap opens; star side button like panel cards', () => {
  assert.match(src, /data-mr-card/);
  assert.match(src, /data-mr-fav/);
  assert.match(src, /class="apstar"/);
  assert.doesNotMatch(src, /MR_CARD/);
});
test('z297: real search cards same small design, no button', () => {
  assert.doesNotMatch(src, /data-mr-real="/);
  assert.match(src, /data-mr-real-card/);
});
test('version z230 everywhere', () => {
  for (const f of ['../js/ver.txt','../js/s.js','../index.html'])
    assert.match(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), /2026\.12\.26z232/);
});
