import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../js/module-registry.js', import.meta.url), 'utf8');
test('z306: every extra card uses panel apitem/apcard markup, no extra border design', () => {
  assert.equal((src.match(/class="apitem apcard"/g) || []).length, 2); // registry + real search
  assert.match(src, /class="aphint"/);
  assert.match(src, /class="apstar"/);
  assert.match(src, /'<div class="apgrid">'/);
  assert.doesNotMatch(src, /MR_CARD|data-mr-ctl|border:1px solid var\(--border/);
});
test('z306: star toggles favourite like panel cards; fav/recent categories show extra cards', () => {
  assert.match(src, /data-mr-fav/);
  assert.match(src, /lsSet\('mrFav',f\)/);
  assert.match(src, /selectedCat==='প্রিয়'\?favs\(\)/);
  assert.match(src, /selectedCat==='সম্প্রতি'\?recents\(\)/);
  assert.match(src, /data-mr-real-fav/);
  assert.match(src, /itqa_ap_favs/);
});
test('z306: title and hint max 2 lines', () => {
  assert.match(src, /MR_TITLE='display:-webkit-box;-webkit-box-orient:vertical;'\s*\+'-webkit-line-clamp:2;line-clamp:2;overflow:hidden'/);
  assert.match(src, /MR_HINT='display:-webkit-box;-webkit-box-orient:vertical;'\s*\+'-webkit-line-clamp:2;line-clamp:2;overflow:hidden'/);
});
test('z306: syntax + version markers', () => {
  new Function(src);
  for (const f of ['../js/ver.txt', '../js/s.js', '../index.html'])
    assert.match(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), /2026\.12\.26z232/);
});
