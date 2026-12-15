/* আইকন সেট — ৫টা সত্যিকারের ভিন্ন design (শুধু রঙ বদল নয়):
   emoji / line SVG / duotone filled / geometric shapes / glossy 3D gradient.
   শুধু আইকন glyph বদলায়; theme bar/drawer/rail container-এর design অপরিবর্তিত।
   আইকনের চারপাশে কোনো border/tile/box/background নয়। (SUBRATA, 2026-12-16) */
(function(){
'use strict';
var KEY='itqa_iconset';
var SETS=[
 {id:'emoji', bn:'রঙিন ইমোজি', en:'Colourful Emoji'},
 {id:'line', bn:'লাইন আইকন', en:'Line Icons'},
 {id:'duotone', bn:'ডুয়োটোন ভরা', en:'Duotone Filled'},
 {id:'geo', bn:'জ্যামিতিক আকৃতি', en:'Geometric Shapes'},
 {id:'glossy', bn:'গ্লসি 3D', en:'Glossy 3D'}
];
function valid(id){return SETS.some(function(s){return s.id===id})}
var cur='emoji';
try{var saved=localStorage.getItem(KEY);if(saved==='neon')saved='glossy';if(valid(saved))cur=saved}catch(e){}

var COLOR={home:'#3b82f6',search:'#06b6d4',written:'#f97316',mcq:'#10b981',wrong:'#f43f5e',self:'#ec4899',syllabus:'#6366f1',explorer:'#0d9488',flashcards:'#0ea5e9',logic:'#a855f7',skim:'#f59e0b',cloze:'#8b5cf6',compare:'#0ea5e9',visual:'#22c55e',reminisce:'#8b5cf6',daily:'#eab308',circulars:'#0891b2',blog:'#db2777',plan:'#16a34a',settings:'#14b8a6',help:'#3b82f6',account:'#0ea5e9'};
var EMOJI={home:'🏠',search:'🔎',written:'✍️',mcq:'✅',wrong:'🎯',self:'⏱️',syllabus:'📚',explorer:'🧭',flashcards:'🃏',logic:'🧩',skim:'⚡',cloze:'✏️',compare:'⚖️',visual:'📊',reminisce:'↩️',daily:'📅',circulars:'📣',blog:'📝',plan:'🗓️',settings:'🎨',help:'❓',account:'👤'};
var GEO={home:'⬟',search:'◎',written:'▲',mcq:'⬢',wrong:'◉',self:'◐',syllabus:'■',explorer:'◆',flashcards:'▦',logic:'✚',skim:'⚡',cloze:'△',compare:'◧',visual:'▥',reminisce:'◑',daily:'▤',circulars:'▶',blog:'✦',plan:'☰',settings:'✿',help:'?',account:'●'};
/* glossy: gradient-ভরা আকৃতি + উপরে highlight + নরম shadow — 3D-ভাব, border/box নেই */
var GLOSS={
home:'<path d="M12 2.5 21.5 11h-2.8v10h-5.2v-6.5h-3v6.5H5.3V11H2.5z"/>',
search:'<circle cx="10.5" cy="10.5" r="7"/><circle cx="10.5" cy="10.5" r="3.6" fill="#fff" opacity=".85"/><path d="m15.5 15.5 6 6-2.6 2.6-6-6z"/>',
written:'<path d="M20.7 3.3a2.4 2.4 0 0 0-3.4 0L6 14.6 4 21l6.4-2L21.7 7.7a2.4 2.4 0 0 0-1-4.4z"/><path d="M14.5 6.5l3 3" stroke="#fff" stroke-width="1.8" opacity=".7"/>',
mcq:'<circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3.2 3.2L17 9.3l2 1.9-8.3 7.4-5.2-5.2z" fill="#fff"/>',
wrong:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6" fill="#fff" opacity=".9"/><circle cx="12" cy="12" r="2.8"/>',
self:'<path d="M9 2h6v3H9z"/><circle cx="12" cy="14" r="8"/><path d="M12 9.5v4.8l3.6 2.2-1.2 1.9-4.4-2.7V9.5z" fill="#fff"/>',
syllabus:'<path d="M12 5.5C10 4 6.5 3.5 3.5 3.5v16c3 0 6.5.5 8.5 2 2-1.5 5.5-2 8.5-2v-16c-3 0-6.5.5-8.5 2z"/><path d="M12 5.5v16" stroke="#fff" stroke-width="1.6" opacity=".65"/>',
explorer:'<circle cx="12" cy="12" r="10"/><path d="m16.5 7.5-2.7 6.3-6.3 2.7 2.7-6.3z" fill="#fff"/><circle cx="12" cy="12" r="1.5"/>',
flashcards:'<rect x="8" y="2.5" width="13" height="16" rx="2.5" opacity=".55"/><rect x="3" y="6" width="13" height="16" rx="2.5"/><path d="M6.5 11h6M6.5 15h6" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>',
logic:'<path d="M9 3h6v3.8a2.7 2.7 0 1 0 5.4 0H21V21H3V8.2h6z"/><circle cx="12" cy="14.5" r="3" fill="#fff" opacity=".9"/>',
skim:'<path d="M13.5 1.5 4.5 14h6L9 22.5 19 10h-6.2z"/>',
cloze:'<rect x="3" y="4" width="18" height="4.5" rx="2.2"/><path d="m6.5 20 8.8-8.8 3.2 3.2L9.7 23H6.5z" transform="translate(0 -2)"/>',
compare:'<path d="M11 3h2v18h-2z"/><path d="M4 6l4-3 4 3a4.5 4.5 0 0 1-8 0z"/><path d="M12 18l4-3 4 3a4.5 4.5 0 0 1-8 0z" transform="translate(0 -1)"/>',
visual:'<rect x="3" y="13" width="4.5" height="8" rx="1.2"/><rect x="9.8" y="5" width="4.5" height="16" rx="1.2"/><rect x="16.5" y="9" width="4.5" height="12" rx="1.2"/>',
reminisce:'<path d="M12 3a9 9 0 1 1-8.6 6.2H.8L5 4l4.2 5.2H6.5A7 7 0 1 0 12 5z"/><path d="M11 8h2v5l4 2.4-1.1 1.8L11 14.4z" fill="#fff"/>',
daily:'<rect x="3" y="5" width="18" height="17" rx="3.5"/><path d="M3 9.5h18v-1A3.5 3.5 0 0 0 17.5 5h-11A3.5 3.5 0 0 0 3 8.5z" fill="#fff" opacity=".55"/><circle cx="8" cy="15" r="1.7" fill="#fff"/><circle cx="12" cy="15" r="1.7" fill="#fff"/><circle cx="16" cy="15" r="1.7" fill="#fff"/>',
circulars:'<path d="M3 9.5v5l13.5 6v-17z"/><path d="M7.5 15.5V20a2.2 2.2 0 0 0 4.4 0v-3.2z"/><path d="M19.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
blog:'<path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5z"/><path d="M8 10h8M8 13.5h5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
plan:'<rect x="4.5" y="3" width="15" height="18" rx="3.5"/><path d="m8.2 13.2 2.8 2.8 5-5.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
settings:'<circle cx="12" cy="12" r="10"/><circle cx="8.2" cy="10" r="2.1" fill="#fff"/><circle cx="13" cy="7.2" r="2.1" fill="#fff" opacity=".85"/><circle cx="16" cy="12.2" r="2.1" fill="#fff" opacity=".7"/><circle cx="11" cy="16.2" r="2.1" fill="#fff" opacity=".9"/>',
help:'<circle cx="12" cy="12" r="10"/><path d="M9.6 9.2A2.9 2.9 0 1 1 12 13v2.2h-2.1v-3a2.9 2.9 0 0 0-.3-3z" fill="#fff" transform="translate(1.05 0)"/><circle cx="12" cy="18.2" r="1.5" fill="#fff"/>',
account:'<circle cx="12" cy="8" r="4.8"/><path d="M2.8 22a9.2 9.2 0 0 1 18.4 0z"/>'};
var GLOSS_GRAD={home:['#7dd3fc','#2563eb'],search:['#67e8f9','#0891b2'],written:['#fdba74','#ea580c'],mcq:['#6ee7b7','#059669'],wrong:['#fda4af','#e11d48'],self:['#f9a8d4','#db2777'],syllabus:['#a5b4fc','#4f46e5'],explorer:['#5eead4','#0f766e'],flashcards:['#7dd3fc','#0284c7'],logic:['#d8b4fe','#9333ea'],skim:['#fcd34d','#d97706'],cloze:['#c4b5fd','#7c3aed'],compare:['#7dd3fc','#0369a1'],visual:['#86efac','#16a34a'],reminisce:['#c4b5fd','#6d28d9'],daily:['#fde68a','#ca8a04'],circulars:['#67e8f9','#0e7490'],blog:['#f9a8d4','#be185d'],plan:['#86efac','#15803d'],settings:['#5eead4','#0d9488'],help:['#93c5fd','#1d4ed8'],account:['#7dd3fc','#0369a1']};
function glossySVG(key){
 var g=GLOSS_GRAD[key]||['#93c5fd','#2563eb'];
 return '<svg viewBox="0 0 24 24"><defs><linearGradient id="gloss-'+key+'" x1="0" y1="0" x2="0" y2="1">'+
  '<stop offset="0" stop-color="'+g[0]+'"/><stop offset="1" stop-color="'+g[1]+'"/></linearGradient>'+
  '<clipPath id="glossclip-'+key+'">'+(GLOSS[key]||'')+'</clipPath></defs>'+
  '<g fill="url(#gloss-'+key+')" color="'+g[1]+'">'+(GLOSS[key]||'')+'</g>'+
  '<ellipse cx="9" cy="5" rx="6" ry="2.8" fill="#fff" opacity=".35" clip-path="url(#glossclip-'+key+')"/></svg>';
}
/* duotone: ভরা আকৃতি, দুই স্তরের opacity — line set থেকে সম্পূর্ণ আলাদা আকৃতি */
var DUO={
home:'<path d="M12 2 22 11h-3v11h-5v-7h-4v7H5V11H2z"/>',
search:'<circle cx="10" cy="10" r="7" opacity=".45"/><path d="m15 15 7 7-2.5 2.5-7-7z"/>',
written:'<path d="M3 21l1-5L16.5 3.5a2.1 2.1 0 0 1 3 3L7 19z"/><path d="M3 21h18v2H3z" opacity=".45"/>',
mcq:'<rect x="3" y="3" width="18" height="18" rx="4" opacity=".35"/><path d="m8 12.5 3 3 6-7 2 1.8-8 9-5-5z"/>',
wrong:'<circle cx="12" cy="12" r="10" opacity=".35"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" fill="#fff"/>',
self:'<circle cx="12" cy="13" r="9" opacity=".4"/><path d="M12 8v5l4 3-1.5 2L10 14.5V8z"/><path d="M9 2h6v3H9z"/>',
syllabus:'<path d="M12 5C10 3.5 6 3 3 3v16c3 0 7 .5 9 2 2-1.5 6-2 9-2V3c-3 0-7 .5-9 2z" opacity=".5"/><path d="M12 5v16"/>',
explorer:'<circle cx="12" cy="12" r="10" opacity=".35"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/>',
flashcards:'<rect x="7" y="2" width="14" height="17" rx="2" opacity=".4"/><rect x="3" y="6" width="14" height="17" rx="2"/>',
logic:'<path d="M9 3h6v4a2.5 2.5 0 1 0 5 0h2v14H3V8h6z" opacity=".55"/><circle cx="12" cy="14" r="3"/>',
skim:'<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
cloze:'<path d="M4 4h16v4H4z" opacity=".4"/><path d="m6 18 9-9 3 3-9 9H6z"/>',
compare:'<rect x="3" y="4" width="8" height="16" rx="2"/><rect x="13" y="4" width="8" height="16" rx="2" opacity=".45"/>',
visual:'<rect x="3" y="12" width="4" height="9"/><rect x="10" y="5" width="4" height="16" opacity=".55"/><rect x="17" y="9" width="4" height="12"/>',
reminisce:'<path d="M12 3a9 9 0 1 1-8.5 6H1l4-5 4 5H6.6A7 7 0 1 0 12 5z"/><path d="M11 8h2v5l4 2-1 1.8-5-2.8z"/>',
daily:'<rect x="3" y="5" width="18" height="17" rx="3" opacity=".4"/><rect x="3" y="5" width="18" height="5"/><circle cx="8" cy="15" r="1.6"/><circle cx="12" cy="15" r="1.6"/><circle cx="16" cy="15" r="1.6"/>',
circulars:'<path d="M3 10v4l14 6V4z"/><path d="M7 15v5a2 2 0 0 0 4 0v-3.5z" opacity=".55"/><path d="M20 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2"/>',
blog:'<rect x="4" y="3" width="16" height="18" rx="3" opacity=".4"/><path d="M8 8h8M8 12h8M8 16h5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>',
plan:'<rect x="4" y="3" width="16" height="18" rx="3" opacity=".4"/><path d="m8 13 3 3 5-6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
settings:'<circle cx="12" cy="12" r="10" opacity=".4"/><circle cx="8" cy="10" r="2"/><circle cx="13" cy="7" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="11" cy="16" r="2"/>',
help:'<circle cx="12" cy="12" r="10" opacity=".4"/><path d="M9.5 9.5A2.8 2.8 0 1 1 12 13v2h-2v-3a2.8 2.8 0 0 0-.5-2.5z" transform="translate(1 0)"/><circle cx="12" cy="18" r="1.4"/>',
account:'<circle cx="12" cy="8" r="4.5"/><path d="M3 22a9 9 0 0 1 18 0z" opacity=".55"/>'};

var css=[
/* শুধু আইকন glyph: চারপাশে border/tile/box/background নেই (container অপরিবর্তিত) */
'#appRail button.ri:not(.rail-brand),.gn-ico,.gn-ico.gi{background:transparent!important;border:0!important;box-shadow:none!important;outline:none!important}',
'#appRail button.ri.active{background:transparent!important;border:0!important;box-shadow:none!important}',
'.gn-item.active .gn-ico.gi{background:transparent!important;box-shadow:none!important}',
'.guide-glow{box-shadow:none!important;filter:drop-shadow(0 0 6px rgba(250,204,21,.9))}',
'.is-glyph{display:inline-grid;place-items:center;width:24px;height:24px;font-size:21px;line-height:1}',
'.is-glyph svg{width:23px;height:23px;fill:currentColor}',
'.is-glossy svg{filter:drop-shadow(0 2px 2.5px rgba(0,0,0,.35))}',
'.iconset-box{margin-top:16px}',
'.iconset-title{font-weight:700;font-size:14.5px;margin-bottom:4px}',
'.iconset-hint{opacity:.75;font-size:12.5px;margin-bottom:10px}',
'.iconset-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:8px}',
'.iconset-btn{border:0!important;outline:none!important;box-shadow:none!important;background:rgba(127,127,127,.10)!important;border-radius:14px;padding:12px 10px;cursor:pointer;text-align:left;color:var(--fg);font:inherit}',
'.iconset-btn:hover{background:rgba(127,127,127,.18)!important}',
'.iconset-btn.sel{background:color-mix(in srgb,var(--accent,#3b82f6) 20%,transparent)!important}',
'.iconset-btn .prev{display:flex;gap:10px;margin-bottom:8px;align-items:center}',
'.iconset-btn .nm{font-weight:700;font-size:13.5px;display:block}',
'.iconset-btn .en{opacity:.7;font-size:11.5px;display:block}',
'.iconset-btn .tick{float:right;font-weight:800}'
].join('\n');
var st=document.createElement('style');st.id='iconSetsCss';st.textContent=css;
(document.head||document.documentElement).appendChild(st);

/* original line SVG সংরক্ষণ (line set) */
var originals=new WeakMap();
function keyOf(el){
 var go=el.getAttribute&&el.getAttribute('data-go');
 if(go)return go;
 var item=el.closest&&el.closest('[data-go]');
 if(item)return item.getAttribute('data-go');
 var sum=el.closest&&el.closest('summary');
 if(sum){var t=sum.textContent||'';if(/Written/.test(t))return 'written';if(/MCQ/.test(t))return 'mcq'}
 return null;
}
function glyphHTML(setId,key){
 if(setId==='emoji')return '<span class="is-glyph" aria-hidden="true">'+(EMOJI[key]||'•')+'</span>';
 if(setId==='duotone')return '<span class="is-glyph" aria-hidden="true" style="color:'+(COLOR[key]||'#888')+'"><svg viewBox="0 0 24 24">'+(DUO[key]||'')+'</svg></span>';
 if(setId==='geo')return '<span class="is-glyph" aria-hidden="true" style="color:'+(COLOR[key]||'#888')+'">'+(GEO[key]||'●')+'</span>';
 if(setId==='glossy')return '<span class="is-glyph is-glossy" aria-hidden="true">'+glossySVG(key)+'</span>';
 return null; /* line = original */
}
function setGlyph(host,setId,key){
 if(!originals.has(host))originals.set(host,host.innerHTML);
 var dot=host.querySelector('.guide-new-dot');
 var html=glyphHTML(setId,key);
 host.innerHTML=(html===null?originals.get(host):html);
 if(dot&&!host.querySelector('.guide-new-dot'))host.appendChild(dot);
 if(setId==='line')host.style.color=COLOR[key]||'';
 else if(setId==='emoji'||setId==='glossy')host.style.color='';
}
function applyGlyphs(setId){
 document.querySelectorAll('#appRail button.ri[data-go]').forEach(function(b){
  var k=b.getAttribute('data-go');if(COLOR[k])setGlyph(b,setId,k);
 });
 document.querySelectorAll('.gn-ico').forEach(function(ic){
  var k=keyOf(ic);if(k&&COLOR[k])setGlyph(ic,setId,k);
 });
}
function apply(id,save){
 if(!valid(id))id='emoji';
 cur=id;
 document.body.setAttribute('data-iconset',id);
 applyGlyphs(id);
 if(save){try{localStorage.setItem(KEY,id)}catch(e){}}
 document.querySelectorAll('.iconset-btn').forEach(function(b){
  var on=b.getAttribute('data-iconset-pick')===id;
  b.classList.toggle('sel',on);
  b.setAttribute('aria-pressed',on?'true':'false');
  var t=b.querySelector('.tick');if(t)t.textContent=on?'✓':'';
 });
}
var SAMPLE=['home','written','visual','blog'];
var LINE_SAMPLE={home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v11h4v-6h6v6h4V9" fill="none" stroke="currentColor" stroke-width="2"/>',
written:'<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" fill="none" stroke="currentColor" stroke-width="2"/>',
visual:'<path d="M4 20V10M10 20V4M16 20v-7" fill="none" stroke="currentColor" stroke-width="2"/>',
blog:'<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z" fill="none" stroke="currentColor" stroke-width="2"/>'};
function previewHTML(setId){
 return SAMPLE.map(function(k){
  if(setId==='line')return '<span class="is-glyph" style="color:'+COLOR[k]+'"><svg viewBox="0 0 24 24">'+LINE_SAMPLE[k]+'</svg></span>';
  return glyphHTML(setId,k);
 }).join('');
}
function buildPicker(){
 var host=document.getElementById('sp-settings');
 if(!host||document.getElementById('iconSetBox'))return;
 var box=document.createElement('div');
 box.className='iconset-box';box.id='iconSetBox';
 var html='<div class="iconset-title">🎨 আইকন সেট / Icon Set</div>'+
  '<div class="iconset-hint">৫টা সম্পূর্ণ ভিন্ন design-এর সেট। একটায় চাপ দিলেই সাইডবারের সব আইকন সেই design-এ বদলে যাবে। পছন্দটা মনে থাকবে। / Five genuinely different designs. Tap one and every sidebar icon changes. Your choice is remembered.</div>'+
  '<div class="iconset-grid">';
 SETS.forEach(function(s){
  html+='<button type="button" class="iconset-btn" data-iconset-pick="'+s.id+'" aria-pressed="false">'+
   '<span class="tick"></span><span class="prev">'+previewHTML(s.id)+'</span>'+
   '<span class="nm">'+s.bn+'</span><span class="en">'+s.en+'</span></button>';
 });
 html+='</div>';
 box.innerHTML=html;
 host.appendChild(box);
 box.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-iconset-pick]');
  if(b)apply(b.getAttribute('data-iconset-pick'),true);
 });
}
function init(){buildPicker();apply(cur,false)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.IconSets={apply:function(id){apply(id,true)},current:function(){return cur},sets:SETS.map(function(s){return s.id})};
})();
