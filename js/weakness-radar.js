/* 🎯 দুর্বলতা রাডার — Next Read (itqa_nr) + MCQ progress (itqa_mcqdone)-এর উপর হিসাবের স্তর।
   নতুন data জমা হয় না, Firestore read-ও নেই — হিসাব ফোনেই। */
(function(){
'use strict';
function classify(o){
  if(o.attempted<5)return'unknown';
  if(o.acc<50||o.nr>=5)return'weak';
  if(o.acc<75)return'medium';
  return'strong';
}
function compute(list,done,nr){
  var map={};
  (list||[]).forEach(function(x){
    var key=x.ch+'|'+(x.chapter||'');
    var o=map[key]||(map[key]={key:key,ch:x.ch,name:x.chapter||'',total:0,attempted:0,correct:0,wrong:0,viewed:0,nr:0,ids:[]});
    o.total++;o.ids.push(x.id);
    var s=done[x.id];
    if(s===1){o.attempted++;o.correct++}
    else if(s===2){o.attempted++;o.wrong++}
    else if(s===3)o.viewed++;
    if(nr[x.id])o.nr++;
  });
  var out=Object.keys(map).map(function(k){var o=map[k];
    o.acc=o.attempted?Math.round(o.correct*100/o.attempted):0;
    o.coverage=o.total?Math.round(o.attempted*100/o.total):0;
    o.level=classify(o);
    o.score=(o.level==='unknown'?40:(100-o.acc))+Math.min(o.nr,20)*1.5+(o.level==='weak'?20:0);
    return o});
  var rank={weak:0,medium:1,unknown:2,strong:3};
  out.sort(function(a,b){return(rank[a.level]-rank[b.level])||(b.score-a.score)||(a.ch-b.ch)});
  return out;
}
window.WeaknessRadar={compute:compute,classify:classify};

var queue=null,queueLabel='';
function T(){return (typeof LANG!=='undefined'&&LANG==='en')?{
 title:'🎯 Weakness Radar',sub:'Built from your Next Read wrong answers + MCQ progress. No new data, no cloud cost.',
 weak:'Weak',medium:'Medium',strong:'Strong',unknown:'Unknown',
 att:'attempted',acc:'accuracy',cov:'covered',nr:'in Next Read',
 study:function(n){return'▶ Study these '+n+' now'},diag:'🧪 Start 20-question diagnostic',
 diagHint:'Too little data yet. Answer 20 questions across topics — wrong ones go to Next Read and the radar wakes up.',
 exit:'✕ Exit radar set',inSet:function(l,n){return'🎯 Radar set: '+l+' ('+n+' questions) — answer correctly and they leave Next Read.'},
 diagLabel:'Diagnostic 20',allStrong:'Great — no weak topic right now. Keep practising to stay sharp.'
}:{
 title:'🎯 দুর্বলতা রাডার',sub:'Next Read-এর ভুল + MCQ progress থেকে হিসাব। নতুন data জমে না, cloud খরচও নেই।',
 weak:'দুর্বল',medium:'মাঝারি',strong:'শক্তিশালী',unknown:'অজানা',
 att:'উত্তর দিয়েছেন',acc:'সঠিক হার',cov:'কভার',nr:'Next Read-এ',
 study:function(n){return'▶ এখন এই '+n+'টা পড়ো'},diag:'🧪 ২০ প্রশ্নের diagnostic শুরু করো',
 diagHint:'এখনো data কম। সব topic মিলিয়ে ২০টা প্রশ্নের উত্তর দিন — ভুলগুলো Next Read-এ যাবে, রাডার চালু হয়ে যাবে।',
 exit:'✕ রাডার সেট থেকে বেরোন',inSet:function(l,n){return'🎯 রাডার সেট: '+l+' ('+n+'টি প্রশ্ন) — সঠিক উত্তর দিলেই Next Read থেকে সরে যাবে।'},
 diagLabel:'Diagnostic ২০',allStrong:'দারুণ — এখন কোনো দুর্বল topic নেই। অনুশীলন চালিয়ে যান।'
}}
var CSS='.wr-bar{margin:0 0 10px;padding:12px;border:1.5px solid var(--border);border-radius:14px;background:var(--card)}'+
'.wr-bar h3{margin:0 0 2px;font-size:15px}.wr-sub{font-size:12px;color:var(--mut);line-height:1.5;margin-bottom:8px}'+
'.wr-row{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--border)}'+
'.wr-main{flex:1;min-width:0}.wr-name{font-size:13.5px;font-weight:700;overflow-wrap:anywhere}'+
'.wr-meta{font-size:11.5px;color:var(--mut);line-height:1.5}'+
'.wr-track{height:7px;border-radius:99px;background:var(--border);overflow:hidden;margin-top:4px}'+
'.wr-fill{height:100%;border-radius:99px;transition:width .3s}'+
'.wr-weak .wr-fill{background:#ef4444}.wr-medium .wr-fill{background:#f59e0b}.wr-strong .wr-fill{background:#22c55e}.wr-unknown .wr-fill{background:#94a3b8}'+
'.wr-badge{flex:none;font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px}'+
'.wr-weak .wr-badge{background:rgba(239,68,68,.14);color:#dc2626}.wr-medium .wr-badge{background:rgba(245,158,11,.16);color:#b45309}'+
'.wr-strong .wr-badge{background:rgba(34,197,94,.14);color:#15803d}.wr-unknown .wr-badge{background:rgba(148,163,184,.18);color:#64748b}'+
'.wr-study{flex:none;padding:7px 10px;font-size:12.5px;border-radius:10px}'+
'.wr-diag{width:100%;padding:10px;border-radius:11px;font-weight:700}'+
'.wr-banner{display:flex;gap:8px;align-items:center;justify-content:space-between;margin:0 0 10px;padding:9px 12px;border-radius:12px;background:rgba(124,58,237,.12);font-size:13px;line-height:1.5}';
function ensureUi(){
  if(!document.getElementById('wrCss')){var st=document.createElement('style');st.id='wrCss';st.textContent=CSS;document.head.appendChild(st)}
  var bar=document.getElementById('nrBar');
  if(bar&&!document.getElementById('wrBar')){
    var d=document.createElement('div');d.className='wr-bar';d.id='wrBar';
    bar.parentNode.insertBefore(d,bar.nextSibling);
  }
}
function topicQueue(o){
  var byId={};MCQ_DB.forEach(function(x){byId[x.id]=x});
  var ids=o.ids.slice();
  var nrIds=ids.filter(function(id){return NR[id]}).sort(function(a,b){return((NR[b]||{}).t||0)-((NR[a]||{}).t||0)});
  var wrongIds=ids.filter(function(id){return !NR[id]&&mcqDone[id]===2});
  var unreadIds=ids.filter(function(id){return !NR[id]&&!mcqDone[id]});
  var seenIds=ids.filter(function(id){return !NR[id]&&mcqDone[id]===3});
  return nrIds.concat(wrongIds,unreadIds,seenIds).slice(0,20);
}
function openQueue(ids,label){
  if(!ids.length)return;
  queue={};ids.forEach(function(id){queue[id]=1});queueLabel=label;
  /* diagnostic/radar ভুল Next Read-এ যাক — tracking চালু না থাকলে চালু করি */
  if(typeof nrOn==='function'&&!nrOn()){
    NR_ON=true;try{localStorage.setItem('itqa_nr_on','1')}catch(e){}
    if(typeof nrSyncOpt==='function')nrSyncOpt();
  }
  if(typeof setMode==='function'&&!mcqMode)setMode('mcq');
  var st=document.getElementById('mcqSt');if(st)st.value='all';
  var ch=document.getElementById('mcqCh');if(ch)ch.value='0';
  mcqLimit=20;
  renderMcq();
  var list=document.getElementById('mcqList');
  if(list)list.scrollIntoView({behavior:'smooth',block:'start'});
}
function diagnosticIds(){
  var topics=compute(MCQ_DB,mcqDone,NR);
  var byTopic=topics.map(function(o){
    return o.ids.filter(function(id){return !mcqDone[id]});
  }).filter(function(a){return a.length});
  var out=[],i=0;
  while(out.length<20&&byTopic.some(function(a){return a.length})){
    var a=byTopic[i%byTopic.length];
    if(a.length)out.push(a.shift());
    i++;
  }
  return out;
}
function render(){
  ensureUi();
  var box=document.getElementById('wrBar');if(!box||typeof MCQ_DB==='undefined'||!MCQ_DB.length)return;
  var t=T(),topics=compute(MCQ_DB,mcqDone,(typeof NR!=='undefined'?NR:{}));
  var attempted=topics.reduce(function(s,o){return s+o.attempted},0);
  var html='<h3>'+t.title+'</h3><div class="wr-sub">'+t.sub+'</div>';
  if(queue){
    html+='<div class="wr-banner"><span>'+esc(t.inSet(queueLabel,Object.keys(queue).length))+'</span>'+
      '<button type="button" class="o" id="wrExit">'+t.exit+'</button></div>';
  }
  if(attempted<20){
    html+='<div class="wr-sub">'+t.diagHint+'</div><button type="button" class="wr-diag" id="wrDiag">'+t.diag+'</button>';
  }
  var shown=topics.slice(0,12);
  html+=shown.map(function(o){
    var qn=topicQueue(o).length;
    var btn=(o.level!=='strong'&&qn)?'<button type="button" class="wr-study" data-wr="'+esc(o.key)+'">'+t.study(qn)+'</button>':'';
    return '<div class="wr-row wr-'+o.level+'"><div class="wr-main">'+
      '<div class="wr-name">'+o.ch+'. '+esc(o.name)+'</div>'+
      '<div class="wr-meta">'+o.attempted+'/'+o.total+' '+t.att+' · '+t.acc+' '+o.acc+'% · '+t.cov+' '+o.coverage+'% · 📌 '+o.nr+' '+t.nr+'</div>'+
      '<div class="wr-track"><div class="wr-fill" style="width:'+(o.attempted?o.acc:0)+'%"></div></div></div>'+
      '<span class="wr-badge">'+t[o.level]+'</span>'+btn+'</div>';
  }).join('');
  if(attempted>=20&&!topics.some(function(o){return o.level==='weak'||o.level==='medium'}))
    html+='<div class="wr-sub" style="margin-top:8px">'+t.allStrong+'</div>';
  box.innerHTML=html;
  var dg=document.getElementById('wrDiag');
  if(dg)dg.onclick=function(){openQueue(diagnosticIds(),t.diagLabel)};
  var ex=document.getElementById('wrExit');
  if(ex)ex.onclick=function(){queue=null;queueLabel='';renderMcq()};
  box.querySelectorAll('[data-wr]').forEach(function(b){
    b.onclick=function(){
      var o=topics.filter(function(x){return x.key===b.getAttribute('data-wr')})[0];
      if(o)openQueue(topicQueue(o),o.ch+'. '+o.name);
    };
  });
}
/* queue থাকলে শুধু ওই প্রশ্নগুলোই দেখাও */
if(typeof mcqFiltered==='function'){
  var _mf=mcqFiltered;
  mcqFiltered=function(){
    var a=_mf.apply(this,arguments);
    if(!queue)return a;
    var order=Object.keys(queue);
    return MCQ_DB.filter(function(x){return queue[x.id]})
      .sort(function(p,q){return order.indexOf(p.id)-order.indexOf(q.id)});
  };
}
/* সঠিক উত্তর দিলে Next Read থেকে সরে যাক, রাডারও ভালো হোক */
if(typeof mcqShow==='function'){
  var _ms=mcqShow;
  mcqShow=function(id,pick){
    if(pick!=null&&!mcqRevealed[id]&&typeof NR!=='undefined'&&NR[id]){
      var x=MCQ_DB.find(function(i){return i.id===id});
      if(x&&+pick===x.ans){delete NR[id];if(typeof nrSave==='function')nrSave()}
    }
    _ms.apply(this,arguments);
    render();
  };
}
if(typeof renderMcq==='function'){
  var _rm=renderMcq;
  renderMcq=function(){_rm.apply(this,arguments);render()};
}
function init(){ensureUi();render()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
setTimeout(render,1500); /* data load-এর পর আবার */
window.WeaknessRadar.render=render;
})();
