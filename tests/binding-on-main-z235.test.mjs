// z235 behaviour test: main binding re-enabled (SUBRATA order 2026-12-28).
// Unbound admin: no binding server call, no gate overlay, no auto-logout.
// Normal user: still not admin (isAdmin unchanged), no overlay, no calls.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

const src = fs.readFileSync(new URL('../js/admin-device.js', import.meta.url), 'utf8');
const sjs = fs.readFileSync(new URL('../js/s.js', import.meta.url), 'utf8');
const ver = fs.readFileSync(new URL('../js/ver.txt', import.meta.url), 'utf8').trim();
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

assert.equal(ver, '2026.12.28z235');
assert.ok(sjs.includes("var VER = '2026.12.28z235'"), 's.js VER z235');
assert.ok(index.includes("var E='2026.12.28z235'"), 'index version guard z235');
assert.ok(index.includes('js/admin-device.js?v=2026.12.28z235'), 'admin-device pin z235');
assert.ok(src.includes('var BINDING_TEMP_OFF=false'), 'temp-off switch present');
assert.ok(src.includes('function bindingOff(){return BINDING_TEMP_OFF===true}'), 'bindingOff reads switch');

function run(email) {
  const calls = { fetch: 0, xhr: 0 };
  const els = {};
  const mkEl = () => ({ style: {}, innerHTML: '', textContent: '', onclick: null,
    querySelectorAll: () => [], appendChild() {}, setAttribute() {} });
  const document = {
    getElementById: id => els[id] || null,
    createElement: () => mkEl(),
    body: { appendChild(el) { els.adminDeviceRoot = el; } },
    querySelectorAll: () => [],
    addEventListener() {},
  };
  const window = {
    ITQA_ADMINS: ['admin@example.com'],
    ITQA_CLOUD: { ready: true, email, user: { getIdToken: async () => 'tok' } },
    ITQA_MODULES: { register() { return true; } },
    addEventListener() {},
  };
  const sandbox = {
    window, document, console, Promise, Date, JSON, Math, Error, String, Number, Array, Object,
    setInterval: () => 0, setTimeout: () => 0, clearInterval() {}, clearTimeout() {},
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { userAgent: 'test' },
    location: { reload() { throw new Error('reload must not happen'); } },
    fetch: () => { calls.fetch++; return Promise.reject(new Error('network')); },
    XMLHttpRequest: function () { calls.xhr++; this.open = () => {}; this.send = () => {}; this.setRequestHeader = () => {}; },
    indexedDB: { deleteDatabase() {} },
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return { window, calls, els };
}

// 1. Admin: check() must reach binding server again (gate restored).
{
  const { window, calls } = run('admin@example.com');
  assert.ok(window.AdminDevice, 'AdminDevice exposed');
  window.AdminDevice.check(true).catch(()=>{});
  await new Promise(r=>setTimeout(r,200));
  assert.ok(calls.fetch + calls.xhr > 0, 'admin check: binding server call restored');
}
// 2. Normal user: no admin, no binding calls.
{
  const { window, calls, els } = run('user@example.com');
  window.AdminDevice.check(true).catch(()=>{});
  await new Promise(r=>setTimeout(r,50));
  assert.equal(calls.fetch + calls.xhr, 0, 'normal user: no server calls');
  const ov = els.adminDeviceRoot;
  assert.ok(!ov || ov.style.display === 'none', 'normal user: overlay hidden');
}
console.log('binding-on-main-z235: all behaviour tests passed');
