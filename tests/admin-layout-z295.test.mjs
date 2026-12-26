import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../js/module-registry.js', import.meta.url), 'utf8');
// z295 placement (box above .aplayout) superseded by z296: box inside .apmain.
// Kept: Game chip must not inherit .on; dedup behaviour.
test('Game chip does not inherit .on; only one chip selected', () => {
  assert.match(src, /replace\(\/\\bon\\b\/g,''\)/);
  assert.match(src, /chip\.classList\.toggle\('on',selectedCat==='🎮 Game'\)/);
  assert.match(src, /var wantOn=\(selectedCat==='🎮 Game'\)\?'':activeChipText;/); // z300: একটাই .on
});
test('dedup behaviour kept (chosen category only)', () => {
  assert.match(src, /seg\.style\.display=mine\?'':'none'/);
});
