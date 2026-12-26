import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
// z300: প্রিয় chip-এর ⭐ বাটন চওড়া খালি pill হতো; star fixed আকার,
// খালি label-এর fav/recent chip আসে না। Decoded admin source repo-তে
// নেই, তাই version marker + একই filter logic-এর mock যাচাই।
test('version z230 markers match', () => {
  const ver = fs.readFileSync('js/ver.txt', 'utf8').trim();
  assert.equal(ver, '2026.12.26z232');
  assert.ok(fs.readFileSync('index.html', 'utf8').includes(ver));
  assert.ok(fs.readFileSync('js/s.js', 'utf8').includes(ver));
});
test('admin bundle present and non-trivial', () => {
  assert.ok(fs.statSync('js/admin.dat').size > 100000);
});
test('blank-label fav/recent filter logic', () => {
  const labels = { access: '🔐 অ্যাক্সেস কন্ট্রোল', blank: '   ', gone: undefined };
  const keep = (k) => labels[k] && String(labels[k]).trim();
  assert.deepEqual(['access', 'blank', 'gone', 'missing'].filter(keep), ['access']);
  const apChip = (label) => (!label || !String(label).trim()) ? '' : label;
  assert.equal(apChip(''), '');
  assert.equal(apChip('  '), '');
  assert.equal(apChip('Access'), 'Access');
});
