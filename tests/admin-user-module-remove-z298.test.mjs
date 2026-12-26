import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../js/module-registry.js', import.meta.url), 'utf8');

test('z298: Admin-এ শুধু adminOnly/control entry, user module কার্ড নয়', () => {
  assert.match(src, /function adminVisible\(e\)\{return !PANEL_DUP\[e\.id\]&&!!\(e\.adminOnly\|\|e\.controls\)\}/);
  // category list + search দুটোতেই filter
  assert.match(src, /adminVisible\(e\)&&match\(e,q\)/);
  assert.match(src, /adminVisible\(e\)&&e\.category===selectedCat/);
  // Game chip count-এও user module (Game Section) গোনা হয় না
  assert.match(src, /e\.category==='🎮 Game'&&adminVisible\(e\)/);
});

test('z298: user feature কার্ড tap-এ শুধু User control, module নয়', () => {
  assert.match(src, /if\(e\.adminOnly\)openEntry\(e\);else openControls\(e\.id\)/);
  assert.match(src, /e\.adminOnly\?'':' — User control'/);
});

test('z298: user module entry register থাকে (Guide/voice catalog অক্ষত)', () => {
  for (const id of ['game-section', 'voice-search', 'roadmap'])
    assert.match(src, new RegExp("id:'" + id + "'"));
  assert.match(src, /list:function\(\)\{return entries\.slice\(\)\}/);
});

test('version z230 everywhere', () => {
  for (const f of ['../js/ver.txt', '../js/s.js', '../index.html'])
    assert.match(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), /2026\.12\.26z231/);
});
