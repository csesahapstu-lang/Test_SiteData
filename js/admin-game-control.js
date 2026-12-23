/* Admin Panel → 🎮 Game Control (z184, test): মোট ৫টা game।
   Generic auto-control system-এর প্রমাণ: এই feature শুধু controls
   declare করে register করেছে — per-user panel, user picker, search,
   category সব module-registry.js-এর generic renderer বানায়।
   নিয়ম: energy শুধু বাড়ানো, কমানো 🔒। Life বাড়ানো/কমানো 🔒।
   এই তথ্য user Guide-এ নেই — শুধু Admin Panel-এ। */
(function(){
'use strict';
if(window.__ITQA_ADMIN_GAME)return;window.__ITQA_ADMIN_GAME=1;
function eng(){return window.ITQA_GAME_ENERGY||null}
function isAdmin(){var e=eng();return e&&e.isAdmin()}
function open(){
 if(window.ITQA_MODULES&&window.ITQA_MODULES.openControls)
  window.ITQA_MODULES.openControls('game-control');
}
function progressText(state,item){
 var e=eng(),names=(e&&e.names)||{};
 if(item.key==='journey'){
  var parts=(e&&e.journeyParts)||[],out=[];
  parts.forEach(function(part){
   var sv=state&&state.saves&&state.saves[part];
   if(sv)out.push((names[part]||part)+': '
    +(sv.phase==='end'?'শেষ':'ধাপ '+((sv.step||0)+1)+' save'));});
  return out.length?out.join(' · '):'শুরু হয়নি';
 }
 var s=state&&state.saves&&state.saves[item.key];
 if(!s)return 'শুরু হয়নি';
 if(s.phase==='end')return 'শেষ হয়েছে (পয়েন্ট '+(s.score||0)+')';
 return 'ধাপ '+((s.step||0)+1)+' পর্যন্ত save আছে';
}
function gameControls(){
 var e=eng(),names=(e&&e.names)||{},ids=(e&&e.games)||[];
 var items=ids.map(function(g){return {key:g,label:names[g]||g}});
 var journeyExtra={};
 if(e&&e.journeyParts)
  journeyExtra.journey=e.journeyParts.map(function(p){return 'saves.'+p});
 return [
  {type:'number',label:'⚡ Energy',path:'energy',max:50,
   increaseOnly:true,steps:[5,10,25],full:true},
  {type:'locked-view',label:'❤️ Life',group:'game',groupLabel:'Game',items:items,
   path:'lives.{item}.n',
   format:function(v){var n=(v==null?5:+v);return '❤️'.repeat(n)+' '+n}},
  {type:'view',label:'Progress',group:'game',items:items,path:'saves.{item}',
   format:function(v,state,item){return progressText(state,item)}},
  {type:'toggle',label:'চালু/বন্ধ',group:'game',items:items,
   path:'disabled.{item}',invert:true},
  {type:'reset',label:'Reset',group:'game',items:items,
   path:'saves.{item}',clearExtra:journeyExtra},
  {type:'reset',label:'সব game progress reset',path:'saves',
   note:'শুধু save মুছবে; energy/life বদলাবে না।'},
  {type:'locked',label:'🎓 Exam free life 🔒',
   note:'life ফেরে refill হয়ে অথবা daily exam pass করে — admin দিতে পারবেন না।'}
 ];
}
if(window.ITQA_MODULES){
 window.ITQA_MODULES.register({id:'game-control',title:'Game Control',icon:'🎮',
  category:'🎮 Game',adminOnly:true,storageDoc:'gameState',
  aliases:'game control energy life progress reset গেম কন্ট্রোল এনার্জি লাইফ প্রগ্রেস user game',
  desc:'প্রত্যেক user ধরে energy/life/progress, energy শুধু বাড়ানো, game চালু/বন্ধ, progress reset',
  adminGuide:'প্রত্যেক user ধরে সব game-এর control। Energy শুধু বাড়ানো যাবে, '
   +'কমানো যাবে না 🔒। Life বাড়ানো/কমানো admin-এর পক্ষেও বন্ধ 🔒 — life ফেরে '
   +'সময়ে refill হয়ে অথবা daily exam pass করে। Game বন্ধ করলে ওই user ওই '
   +'game খুলতে পারবে না। Reset করলে শুধু save মুছবে; energy/life বদলাবে না।',
  controls:gameControls,
  open:open});
}
window.ITQA_ADMIN_GAME_CONTROL={open:open};

/* Admin Panel-এর ভেতরে 🎮 Game Control card (z181 full-width layout) */
function inject(){
 if(!isAdmin())return;
 var heads=document.querySelectorAll('h1,h2,h3,[class*="admin"],[id*="admin"],[id*="Admin"]');
 for(var i=0;i<heads.length;i++){
  var el=heads[i],t=(el.textContent||'');
  if(t.indexOf('Admin Panel')<0&&t.indexOf('অ্যাডমিন প্যানেল')<0&&t.indexOf('Admin')!==0)continue;
  if(document.querySelector('#agcCard'))return;
  var row=el,vw=document.documentElement.clientWidth||window.innerWidth||360,guard=0;
  while(row.parentElement&&row!==document.body&&(row.offsetWidth||0)<vw*0.9&&guard<10){
   row=row.parentElement;guard++;
  }
  var host=row.parentElement;
  if(!host||row===document.body)continue;
  var card=document.createElement('div');card.id='agcCard';
  card.style.cssText='display:block;clear:both;flex:none;grid-column:1/-1;width:100%;'
  +'max-width:100%;box-sizing:border-box;border:1px solid rgba(232,196,118,.55);'
  +'border-radius:14px;padding:13px;margin:12px 0;text-align:left';
  card.innerHTML='<h3 style="margin:0 0 6px;font-size:18px;line-height:1.35">🎮 Game Control</h3>'
  +'<p style="opacity:.85;font-size:13.5px;line-height:1.6;margin:0 0 10px">'
  +'প্রত্যেক user ধরে সব game-এর control: energy/life/progress দেখা, energy শুধু '
  +'বাড়ানো (কমানো 🔒), life 🔒, game চালু/বন্ধ, progress reset।</p>'
  +'<button id="agcOpen" style="display:inline-block;width:auto;max-width:100%;'
  +'box-sizing:border-box;white-space:normal;padding:10px 16px;border-radius:10px;'
  +'font:inherit;font-size:15px;font-weight:700;cursor:pointer">🎮 Game Control খুলুন</button>';
  host.insertBefore(card,row.nextSibling);
  card.querySelector('#agcOpen').onclick=open;
  return;
 }
}
setInterval(inject,2500);
})();
