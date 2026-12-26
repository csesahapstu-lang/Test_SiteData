import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../js/module-registry.js', import.meta.url), 'utf8');
test('z300: rail-এ একবারে একটাই chip .on, বাকিগুলো থেকে সরে', () => {
  assert.match(src, /var wantOn=\(selectedCat==='🎮 Game'\)\?'':activeChipText;/);
  assert.match(src, /b\.classList\.toggle\('on',!!wantOn&&chipName\(b\)===wantOn\);/);
  assert.doesNotMatch(src, /else if\(activeChipText&&chipName\(b\)===activeChipText\)b\.classList\.add\('on'\);/);
});
test('z300: প্রথম load-এ panel-এর প্রথম .on chip-ই বাছা', () => {
  assert.match(src, /querySelector\('button\.on:not\(#mrChip-Game\)'\)/);
});
test('z300: Game বাছলে শুধু Game chip .on (z295 fix অক্ষত)', () => {
  assert.match(src, /chip\.classList\.toggle\('on',selectedCat==='🎮 Game'\)/);
});
test('version z230 everywhere', () => {
  for (const f of ['../js/ver.txt','../js/s.js','../index.html'])
    assert.match(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), /2026\.12\.26z231/);
});
