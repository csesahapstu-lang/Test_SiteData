import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
const DIR=new URL('../',import.meta.url).pathname;
const client=fs.readFileSync(DIR+'js/admin-device.js','utf8');
const idx=fs.readFileSync(DIR+'index.html','utf8');

test('version z233 + binding client pin',()=>{
  assert.equal(fs.readFileSync(DIR+'js/ver.txt','utf8').trim(),'2026.12.26z233');
  assert(idx.includes('admin-device.js?v=2026.12.26z233'));
  new vm.Script(client);
});

test('client: unbound renders no list/history/remove, add only if slot free',()=>{
  assert(client.includes('var canRemove=state.trusted;'));
  assert(client.includes("state.known&&state.trusted?devicesHtml():''"));
  assert(client.includes("state.known&&state.trusted?logHtml():''"));
  assert(client.includes('state.count<state.max?btn('),'add only slot free');
  assert(client.includes('bound device থেকে আগে একটা binding remove করুন'),'full message');
  assert(!client.includes('আগে নিচ থেকে একটা remove'),'old remove hint gone');
  assert(client.includes('state.devices=state.trusted?(j.devices||[]):[]'));
  assert(client.includes('state.devices=state.trusted?(cachedStatus.devices||[]):[]'));
  assert(client.includes('state.log=state.trusted?(j.log||[]):[]'));
  assert(!client.includes('reset-all'),'no unbind-all path in this batch');
});
