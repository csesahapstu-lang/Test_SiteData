import test from 'node:test'; import assert from 'node:assert';
import fs from 'node:fs'; import crypto from 'node:crypto'; import zlib from 'node:zlib';
const z133=fs.readFileSync('/home/hatch/workspace/github-push/z133-build.mjs','utf8');
const kp=z133.match(/readFileSync\('([^']+)','utf8'\)\)\.key/)[1];
const key=Buffer.from(JSON.parse(fs.readFileSync(kp,'utf8')).key,'base64');
const dec=s=>{const r=Buffer.from(s.trim(),'base64');const d=crypto.createDecipheriv('aes-256-gcm',key,r.subarray(0,12));d.setAuthTag(r.subarray(r.length-16));return Buffer.concat([d.update(r.subarray(12,r.length-16)),d.final()])};
const s=zlib.gunzipSync(dec(fs.readFileSync(new URL('../js/admin.dat',import.meta.url),'utf8'))).toString('utf8');
test('বড় collection whole-listener নেই',()=>{
  for(const m of s.matchAll(/apLiveCols\(\[([^\]]*)\]\)/g))
    assert.ok(!/'users'|'publicProfiles'|'recentExamPending'/.test(m[1]),m[1]);
});
test('per-user listener নেই',()=>{
  assert.ok(!s.includes("d.users.map(function (u) { return C().M.fs.doc"));
  assert.ok(!s.includes('apLiveRaw(d.users.map'));
});
test('pending count query, whole getDocs নয়',()=>{
  assert.ok(s.includes("getCountFromServer(fs.collection(c.fdb, 'recentExamPending'))"));
  assert.ok(!s.includes("safeE('pending', fs.getDocs"));
});
test('live throttle 60s + loadAll min-interval + refresh bypass',()=>{
  assert.ok(s.includes('60000 - (Date.now() - apLiveLastFire)'));
  assert.ok(s.includes('Date.now() - lastCache.at < 60000'));
  assert.ok(s.includes('window.__apForceLoad = true'));
});
test('notice পাঠক: listener নয়, একবার getDoc, merge/event নেই',()=>{
  assert.ok(!s.includes('apLiveRaw(d.users'));
  assert.ok(s.includes("fs.getDoc(fs.doc(c.fdb, 'users', u.uid, 'meta', 'adminStats'))"));
  assert.ok(!s.includes('AP_MERGED'));
});
