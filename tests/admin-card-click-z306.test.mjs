import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../js/module-registry.js', import.meta.url), 'utf8');

/* z306 bug: card itself is <button data-mr-card>, but the old guard
   returned on any tap inside a <button> — i.e. every tap on the card.
   No extra card opened. Guard must only stop the ☆ sibling button. */
test('z306: card click guard no longer blocks the card button itself', () => {
  assert.doesNotMatch(src, /closest\('button'\)/);
  assert.match(src, /closest\('\[data-mr-fav\]'\)/);
  assert.match(src, /closest\('\[data-mr-real-fav\]'\)/);
  // card markup really is a button (the reason the old guard killed it)
  assert.match(src, /'<button type="button" data-mr-card="/);
  assert.match(src, /'<button type="button" data-mr-real-card="/);
});

test('z306: simulated taps — card title opens, star does not', () => {
  // minimal closest() semantics over a fake ancestor chain
  const el = (attrs, parent) => ({
    attrs, parent,
    closest(sel) {
      for (let n = this; n; n = n.parent) {
        if (sel === 'button' && n.attrs.tag === 'button') return n;
        if (sel.startsWith('[') && n.attrs[sel.slice(1, -1)] !== undefined) return n;
      }
      return null;
    },
  });
  const cardBtn = el({ tag: 'button', 'data-mr-card': 'x' }, null);
  const title = el({ tag: 'span' }, cardBtn);
  const star = el({ tag: 'button', 'data-mr-fav': 'x' }, null);
  const guard = (t) => !!(t.closest && t.closest('[data-mr-fav]'));
  assert.equal(guard(title), false); // tap on card -> handler runs, opens
  assert.equal(guard(cardBtn), false);
  assert.equal(guard(star), true); // tap on star -> only favourite toggles
  // old guard would have blocked the card tap:
  assert.ok(title.closest('button'));
});

test('z306: open paths intact for every extra card kind', () => {
  assert.match(src, /if\(e\.adminOnly\)openEntry\(e\);else openControls\(e\.id\)/);
  assert.match(src, /if\(r\)openReal\(r,found,cr\)/);
  assert.match(src, /pushRecent\(e\.id\)/);
});

test('z306: syntax + version markers', () => {
  new Function(src);
  for (const f of ['../js/ver.txt', '../js/s.js', '../index.html'])
    assert.match(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), /2026\.12\.26z232/);
});
