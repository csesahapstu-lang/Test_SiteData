// z234 behaviour test: main binding temporarily OFF (SUBRATA order 2026-12-28).
// Unbound admin: no binding server call, no gate overlay, no auto-logout.
// Normal user: still not admin (isAdmin unchanged), no overlay, no calls.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

const src = fs.readFileSync(new URL('../js/admin-device.js', import.meta.url), 'utf8');
const sjs = fs.readFileSync(new URL('../js/s.js', import.meta.url), 'utf8');
const ver = fs.readFileSync(new URL('../js/ver.txt', import.meta.url), 'utf8').trim();
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

assert.equal(ver, '2026.12.28z234');
assert.ok(sjs.includes("var VER = '2026.12.28z234'"), 's.js VER z234');
assert.ok(index.includes("var E='2026.12.28z234'"), 'index version guard z234');
assert.ok(index.includes('js/admin-device.js?v=2026.12.28z234'), 'admin-device pin z234');
assert.ok(src.includes('var BINDING_TEMP_OFF=true'), 'temp-off switch present');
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

// 1. Unbound admin: check() resolves, zero server calls, overlay not shown.
{
  const { window, calls, els } = run('admin@example.com');
  assert.ok(window.AdminDevice, 'AdminDevice exposed');
  await window.AdminDevice.check(true);
  assert.equal(calls.fetch, 0, 'admin check: no fetch');
  assert.equal(calls.xhr, 0, 'admin check: no XHR');
  const ov = els.adminDeviceRoot;
  assert.ok(!ov || ov.style.display === 'none' || !ov.innerHTML.includes('OTP'),
    'admin: no OTP gate overlay');
  // 2. Opening binding section shows temp-off message, still no calls.
  window.AdminDevice.open();
  assert.equal(calls.fetch + calls.xhr, 0, 'admin open: no server calls');
  assert.ok(els.adminDeviceRoot.innerHTML.includes('সাময়িকভাবে বন্ধ'),
    'admin open: temp-off message shown');
  assert.ok(!els.adminDeviceRoot.innerHTML.includes('OTP পাঠান'),
    'admin open: no OTP button');
}

// 3. Normal user: not admin, check/open produce no gate and no calls.
{
  const { window, calls, els } = run('user@example.com');
  await window.AdminDevice.check(true);
  assert.equal(calls.fetch + calls.xhr, 0, 'normal user: no server calls');
  const ov = els.adminDeviceRoot;
  assert.ok(!ov || ov.style.display === 'none', 'normal user: overlay hidden');
}

console.log('binding-off-main-z234: all behaviour tests passed');
