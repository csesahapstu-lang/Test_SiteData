import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';
const DIR=new URL('../',import.meta.url).pathname;
const idx=fs.readFileSync(DIR+'index.html','utf8');
const splash=fs.readFileSync(DIR+'turing-splash.html','utf8');
const loader=fs.readFileSync(DIR+'turing-splash.js','utf8');

test('version z232',()=>{
 assert.equal(fs.readFileSync(DIR+'js/ver.txt','utf8').trim(),'2026.12.26z233');
 assert(idx.includes('2026.12.26z233'));
});

test('splash logo capped responsive, centered, loading visible',()=>{
 assert(idx.includes('#tsp .tsplogo{display:block;width:min(280px,72vw,58dvh)!important;max-width:280px!important;max-height:58dvh!important'));
 assert(!idx.includes('width:min(560px,92vw)'),'huge desktop splash gone');
 assert(idx.includes('margin-top:clamp(20px,4dvh,32px)'),'loading gap shrinks on short screens');
 assert(idx.includes('লোড হচ্ছে…'),'loading text kept');
 // size maths: phone / tablet / desktop / short landscape
 const size=(w,h)=>Math.min(280,.72*w,.58*h);
 assert.equal(Math.round(size(390,844)),280);
 assert.equal(size(768,1024),280);
 assert.equal(size(1440,900),280);
 assert(Math.round(size(844,390))===226,'short landscape shrinks by height');
 assert(Math.round(size(320,568))===230,'small phone by width');
});

test('login logo same component capped, animation untouched',()=>{
 assert(idx.includes('#authGate #agLogo{display:block;width:min(112px,34vw,18dvh)!important;max-width:112px!important;max-height:18dvh!important'));
 assert(idx.includes('padding:clamp(16px,3dvh,22px) 22px'),'login card tighter, fields higher');
 const login=(w,h)=>Math.min(112,.34*w,.18*h);
 assert.equal(login(390,844),112);assert.equal(login(768,1024),112);assert.equal(login(1440,900),112);
 assert(Math.round(login(320,568))===102,'small phone login logo shrinks');
 assert(!idx.includes('width:min(360px,78vw)'),'huge login logo gone');
 assert(idx.includes('@keyframes tsplogoPulse'),'pulse animation kept');
 assert(idx.includes('animation:tsplogoPulse 1.6s'),'pulse timing kept');
});

test('iframe wordmark splash capped, animation maths untouched',()=>{
 assert(splash.includes('font-size:min(18vw,22vh,7rem)'));
 assert(splash.includes('font-size:min(3.2vw,4vh,1.125rem)'));
 assert(splash.includes('#hand{width:clamp(34px,9vw,48px);'));
 assert(!splash.includes('10rem'),'huge wordmark cap gone');
 assert(splash.includes('requestAnimationFrame(frame)'),'animation loop kept');
 assert(splash.includes("stage.onclick=done"),'tap skip kept');
});

test('desktop wordmark animation runs despite reduced-motion, font cannot stall it',()=>{
 assert(splash.includes('const still=false'),'reduced-motion no longer kills animation');
 assert(!splash.includes("matchMedia('(prefers-reduced-motion: reduce)').matches"),'old reduced-motion gate gone');
 assert(splash.includes('setTimeout(playOnce,600)'),'font-ready fallback starts animation');
 assert(loader.includes('turingSplashZ233'),'new session key: fixed splash retests on reload');
 assert(loader.includes('turing-splash.html?v=2026.12.26z233'),'iframe cache-busted');
 assert(idx.includes('turing-splash.js?v=2026.12.26z233'),'loader cache-busted');
});
