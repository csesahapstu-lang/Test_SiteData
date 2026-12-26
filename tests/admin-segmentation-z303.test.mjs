import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
import crypto from 'node:crypto'; import zlib from 'node:zlib';
const z133=fs.readFileSync('/home/hatch/workspace/github-push/z133-build.mjs','utf8');
const kp=z133.match(/readFileSync\('([^']+)','utf8'\)\)\.key/)[1];
const key=Buffer.from(JSON.parse(fs.readFileSync(kp,'utf8')).key,'base64');
const dec=s=>{const r=Buffer.from(s.trim(),'base64');const d=crypto.createDecipheriv('aes-256-gcm',key,r.subarray(0,12));d.setAuthTag(r.subarray(r.length-16));return Buffer.concat([d.update(r.subarray(12,r.length-16)),d.final()])};
const admin=zlib.gunzipSync(dec(fs.readFileSync(new URL('../js/admin.dat',import.meta.url),'utf8'))).toString('utf8');
const reg=fs.readFileSync(new URL('../js/module-registry.js',import.meta.url),'utf8');
const ev=fs.readFileSync(new URL('../js/event-mark.js',import.meta.url),'utf8');
function segs(){const m=admin.match(/var AP_SEGMENTS = \[([\s\S]*?)\n  \];/)[1];
 return [...m.matchAll(/\{ t: '([^']+)', items: \[([\s\S]*?)\] \}/g)].map(s=>[s[1],[...s[2].matchAll(/\['([^']+)',/g)].map(x=>x[1])]);}
test('7 panel segments, related together, 36 options no dup/loss',()=>{
 const s=segs(); assert.deepEqual(s.map(x=>x[0]),
  ['👤 User','🔐 Access ও নিরাপত্তা','📝 Content','📢 যোগাযোগ','💰 আর্থিক','📊 পর্যবেক্ষণ','⚙️ System']);
 const all=s.flatMap(x=>x[1]); assert.equal(all.length,36); assert.equal(new Set(all).size,36);
 const segOf=k=>s.find(x=>x[1].includes(k))[0];
 assert.equal(segOf('devices'),'🔐 Access ও নিরাপত্তা');
 assert.equal(segOf('suspicious'),'🔐 Access ও নিরাপত্তা');
 assert.equal(segOf('password'),'🔐 Access ও নিরাপত্তা');
 assert.equal(segOf('message'),'📢 যোগাযোগ');
 assert.equal(segOf('insights'),'📊 পর্যবেক্ষণ');
 assert.equal(segOf('aihealth'),'📊 পর্যবেক্ষণ');
 assert.equal(segOf('log'),'📊 পর্যবেক্ষণ');
});
test('merged options have real hints',()=>{
 const h=admin.match(/var AP_HINTS = \{([\s\S]*?)\n  \};/)[1];
 for(const k of ['userctl','qdelbin','contentaudit','notices','onoff','aihealth','backuprestore'])
  assert.match(h,new RegExp(k+": '"));
});
test('saved segment by title with old index migration, default Content',()=>{
 assert.match(admin,/OLD_SEGS/); assert.match(admin,/apOpenSeg = 2;/);
 assert.match(admin,/setItem\('itqa_ap_open_seg', AP_SEGMENTS\[i\]/);
});
test('guide paths match new segmentation',()=>{
 assert.match(admin,/৭ segment accordion/);
 assert.match(admin,/📊 পর্যবেক্ষণ → Insights/);
 assert.match(admin,/🔐 Access ও নিরাপত্তা → Device/);
 assert.doesNotMatch(admin,/⚙️ System → Insights/);
});
test('registry categories: remap Access, new cats in chip/search lists',()=>{
 assert.match(reg,/CAT_REMAP=\{'Access':'Access ও নিরাপত্তা'\}/);
 assert.match(reg,/'পর্যবেক্ষণ','🎮 Game','System'/);
 assert.match(reg,/_cats=\['System','Access ও নিরাপত্তা'/);
 assert.match(reg,/cat=\['System','Access ও নিরাপত্তা'.*'পর্যবেক্ষণ'\]/);
});
test('event control in User',()=>{
 assert.match(ev,/category: 'User', api: 'TuringEvent'/);
});
test('syntax all',()=>{new Function(admin);new Function(reg);new Function(ev);});
