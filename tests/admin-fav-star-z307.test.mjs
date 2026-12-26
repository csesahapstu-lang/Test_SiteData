import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
// 2026.12.26z231: প্রিয়তে একটাই item থাকলে star বাটন চওড়া খালি pill হতো।
// Decoded admin source repo-তে নেই; registry inline style + version যাচাই।
test('registry star button fixed size inline', () => {
  const mr = fs.readFileSync('js/module-registry.js', 'utf8');
  assert.ok(mr.includes('class="apstar" style="flex:0 0 auto;width:auto;max-width:44px"'));
});
test('version 2026.12.26z231 markers match', () => {
  const ver = fs.readFileSync('js/ver.txt', 'utf8').trim();
  assert.equal(ver, '2026.12.26z231');
  assert.ok(fs.readFileSync('index.html', 'utf8').includes(ver));
  assert.ok(fs.readFileSync('js/s.js', 'utf8').includes(ver));
});
test('admin bundle present and non-trivial', () => {
  assert.ok(fs.statSync('js/admin.dat').size > 100000);
});
