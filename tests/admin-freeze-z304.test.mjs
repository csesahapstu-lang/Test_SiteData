import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
const reg = fs.readFileSync(new URL('../js/module-registry.js', import.meta.url), 'utf8');
const idx = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const ver = fs.readFileSync(new URL('../js/ver.txt', import.meta.url), 'utf8').trim();

test('findSearch is direct #apSearch inside .apov, no document input scan', () => {
  assert.match(reg, /document\.getElementById\('apSearch'\)/);
  assert.match(reg, /inp\.closest\('\.apov'\)/);
  assert.doesNotMatch(reg, /querySelectorAll\('input\[type="search"\]/);
});

test('unchanged state renders nothing: guard returns before DOM writes', () => {
  assert.match(reg, /mrLastInp===found\.inp&&mrLastKey===stateKey/);
  assert.match(reg, /boxNow\.isConnected&&chipNow&&chipNow\.isConnected\)\s*return;/);
  assert.match(reg, /if\(document\.hidden\|\|!isAdmin\(\)\)return;/);
});

test('chip text only written when changed (no mutation churn)', () => {
  assert.match(reg, /if\(chip\.textContent!==_gt\)chip\.textContent=_gt;/);
  assert.match(reg, /if\(b\.textContent!==_ct\)b\.textContent=_ct;/);
  assert.doesNotMatch(reg, /chip\.textContent='🎮 Game '\+gameCount;/);
});

test('no-hit scan scoped to #apNoHit, input listener direct', () => {
  assert.match(reg, /querySelectorAll\('#apNoHit'\)/);
  assert.doesNotMatch(reg, /found\.host\.querySelectorAll\('div,p,span'\)/);
  assert.match(reg, /ev\.target\.id==='apSearch'/);
});

test('force paths: chip click, game toggle, search input, harvest', () => {
  assert.ok((reg.match(/mrForce=true/g) || []).length >= 5);
});

test('version z230 everywhere', () => {
  assert.equal(ver, '2026.12.26z231');
  assert.match(idx, /2026\.12\.26z231/);
  assert.doesNotMatch(idx, /2026\.12\.26z303/);
});
