import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
const reg=fs.readFileSync(new URL('../js/module-registry.js',import.meta.url),'utf8');
test('voice alias panel duplicate hidden in admin',()=>{assert.match(reg,/PANEL_DUP=\{'voice-alias-admin':1\}/);assert.match(reg,/!PANEL_DUP\[e\.id\]/)});
test('2FA merged one card both jobs',()=>{assert.match(reg,/two-factor-admin.*নিজের 2FA চালু\/বন্ধ \+ per-user/s)});
test('auto guide distinct name',()=>{assert.match(reg,/নতুন feature যোগের নিয়ম/)});
test('z306: no ctl corner icon; card tap opens controls, star side',()=>{assert.doesNotMatch(reg,/data-mr-ctl/);assert.match(reg,/data-mr-fav/)});
test('generic title dedupe + chip count',()=>{assert.match(reg,/_seenT/);assert.match(reg,/mrTotal/)});
test('syntax',()=>{new Function(reg)});
