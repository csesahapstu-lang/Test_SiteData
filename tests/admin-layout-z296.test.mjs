import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../js/module-registry.js', import.meta.url), 'utf8');
test('z296: registry box inside .apmain, not a separate block above .aplayout', () => {
  assert.match(src, /querySelector\('\.apmain'\)/);
  assert.match(src, /apMainEl\.insertBefore\(box,apMainEl\.firstChild\)/);
  assert.doesNotMatch(src, /insertBefore\(box,layoutEl\)/);
});
test('z296: category mode has no separate heading; search keeps heading', () => {
  assert.match(src, /q\.trim\(\)\?'<div style="font-weight:700[^']*">খুঁজে পাওয়া option'/);
  assert.doesNotMatch(src, /esc\(selectedCat\)\+' option'/);
});
test('z296: apMain never hidden whole; Game/search hide only panel segments', () => {
  assert.match(src, /apMain\.style\.display='';/);
  assert.doesNotMatch(src, /apMain\.style\.display=\(selectedCat/);
  assert.match(src, /selectedCat==='🎮 Game'\|\|searching\)\{\s*\n\s*apMain\.querySelectorAll\('\.apseg,#apQuick,\.aptoday'\)/);
});
test('z295 Game chip fix kept: only one chip selected', () => {
  assert.match(src, /replace\(\/\\bon\\b\/g,''\)/);
  assert.match(src, /chip\.classList\.toggle\('on',selectedCat==='🎮 Game'\)/);
});
test('version z230 everywhere', () => {
  for (const f of ['../js/ver.txt','../js/s.js','../index.html'])
    assert.match(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), /2026\.12\.26z231/);
});
