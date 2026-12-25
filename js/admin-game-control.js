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

/* z223: ভাসমান Game Control card সরানো — registry-র 🎮 Game category/search-ই একমাত্র জায়গা।
   আগের inject() যেকোনো Admin লেখা পেলেই card বসাত, তাই Device list-এর মতো
   অন্য module-এর ভেতরেও ঢুকে যেত। */
})();
