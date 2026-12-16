(function(){
'use strict';
var CARDS=[],byId={},loadP=null;
var SRC='flashcards.json';
var SEED={title:'',count:0,flashcards:[]};
var KEY='turingFlashcards_v1';
var $=function(id){return document.getElementById(id)};
function bnum(n){return String(n).replace(/\d/g,function(d){return '০১২৩৪৫৬৭৮৯'.charAt(d)})}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fmt(s){return esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')}
var st={status:{},order:null,blurt:{}};
try{var raw=localStorage.getItem(KEY);if(raw){var o=JSON.parse(raw);if(o&&typeof o==='object'){st.status=o.status||{};st.order=Array.isArray(o.order)?o.order:null;st.blurt=(o.blurt&&typeof o.blurt==='object')?o.blurt:{}}}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
function mapCard(x){var q=x.quickCheck||null;return{blurt:x.blurt===true,id:x.id,term:x.term,bn:x.bn,cat:x.cat,icon:x.icon,c1:x.color1||'#6366f1',c2:x.color2||'#a855f7',d:x.definition||'',pts:x.points||[],tip:x.tip||'',n:x.questionCount||0,q:q&&q.opts?{q:q.q,opts:q.opts,ans:q.ans,exp:q.exp||''}:null}}
var CK='turingFlashcards_cache_v1';
/* ===== ব্লারটিং ও সেলফ-চেক: কোন কার্ডগুলোতে চালু থাকবে =====
   কোন কার্ডে চালু থাকবে তা flashcards.json-এ ঠিক হয়:
   সেই কার্ডে "blurt": true দিন। (BLURT_IDS শুধু জরুরি বিকল্প, খালি রাখা আছে)। */
var BLURT_IDS=[];
var BLSET={};
function blOn(c){return !!BLSET[c.id]}
function apply(j){
  var a=Array.isArray(j)?j:(j&&j.flashcards);if(!Array.isArray(a))a=[];
  CARDS=a.map(mapCard);byId={};CARDS.forEach(function(c){byId[c.id]=c});
BLSET={};CARDS.forEach(function(c){if(c.blurt||BLURT_IDS.indexOf(c.id)>=0)BLSET[c.id]=1});
if(!Object.keys(BLSET).length)CARDS.slice(0,10).forEach(function(c){BLSET[c.id]=1});
  var ok=st.order&&st.order.length===CARDS.length&&st.order.every(function(i){return byId[i]});
  if(!ok)st.order=CARDS.map(function(c){return c.id});
  var bt=$('fcBtn');if(bt)bt.querySelector('.fcb-n').textContent=bnum(CARDS.length);
}
function tryFetch(url){
  return new Promise(function(res,rej){
    var done=false,t=setTimeout(function(){if(!done){done=true;rej(new Error('timeout'))}},5000);
    try{fetch(url,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){if(!done){done=true;clearTimeout(t);res(j)}}).catch(function(e){if(!done){done=true;clearTimeout(t);rej(e)}})}
    catch(e){clearTimeout(t);rej(e)}
  });
}
function load(){
  if(loadP)return loadP;
  /* Private: flashcards শুধু login-এর পর Firebase থেকে (encrypted cache);
     public seed/GitHub copy নেই। */
  if(window.ITQA_DATA_LOADER){
    loadP=window.ITQA_DATA_LOADER(SRC).then(function(t){
      if(t==null)throw new Error('no-data');
      apply(JSON.parse(t));
    }).catch(function(){loadP=null;apply(SEED)});
    return loadP;
  }
  loadP=Promise.resolve();apply(SEED);return loadP;
}
var root,deck=[],idx=0,filter='all',mode='card',isOpen=false,busy=false,tTimer;

function cnt(s){return CARDS.filter(function(c){return st.status[c.id]===s}).length}
function buildDeck(keepId){
  deck=st.order.map(function(i){return byId[i]}).filter(function(c){
    if(mode==='blurt'){if(!blOn(c))return false;return filter==='all'||blStat(c)===filter}
    return filter==='all'||st.status[c.id]===filter});
  if(keepId){var k=deck.findIndex(function(c){return c.id===keepId});if(k>=0)idx=k}
  if(idx>=deck.length)idx=Math.max(0,deck.length-1);
}
function shell(){
  root=document.createElement('div');root.id='fcRoot';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-label','ফ্ল্যাশকার্ড');
  root.innerHTML='<div class="fc-blob a"></div><div class="fc-blob b"></div><div class="fc-wrap">'+
  '<div class="fc-top"><div class="fc-title"><div class="fc-logo">🃏</div><div><b>ফ্ল্যাশকার্ড</b><small id="fcSub">সবচেয়ে গুরুত্বপূর্ণ '+bnum(CARDS.length)+'টি টার্মিনোলজি</small></div></div><button class="fc-x" data-a="close" aria-label="বন্ধ করুন">✕</button></div>'+
  '<div class="fc-modes" id="fcModes" role="group" aria-label="মোড"><button type="button" class="on" data-m="card" aria-pressed="true">🃏 ফ্ল্যাশকার্ড</button><button type="button" data-m="blurt" aria-pressed="false">🧠 ব্লারটিং <em id="fcBlN"></em></button></div>'+
  '<div class="fc-chips" id="fcChips"></div>'+
  '<div class="fc-prog"><i id="fcBar"></i></div>'+
  '<div class="fc-meta"><span id="fcPos"></span><span id="fcStat"></span></div>'+
  '<div class="fc-stage" id="fcStage"></div>'+
  '<div class="fc-ctrl"><button class="fc-b nav" data-a="prev" aria-label="আগের কার্ড">‹</button><button class="fc-b again" data-a="again">↻ আবার দেখব</button><button class="fc-b know" data-a="know">✓ জানি</button><button class="fc-b nav" data-a="next" aria-label="পরের কার্ড">›</button></div>'+
  '<div class="fc-foot"><button class="fc-s" data-a="shuffle">🔀 এলোমেলো করুন</button><button class="fc-s" data-a="reset">🗑️ অগ্রগতি মুছুন</button></div>'+
  '<div class="fc-kb">⌨️ ← → দিয়ে কার্ড বদলান · Space দিয়ে উল্টান · Esc দিয়ে বন্ধ</div></div><div class="fc-toast" id="fcToast"></div>';
  document.body.appendChild(root);
  root.addEventListener('click',onClick);
  var dT;
  root.addEventListener('input',function(e){
    var t=e.target;if(!t||t.id!=='blTxt')return;var c=deck[idx];if(!c)return;
    clearTimeout(dT);dT=setTimeout(function(){
      var r=st.blurt[c.id]||(st.blurt[c.id]={t:'',c:[],r:0});if(r.r)return;r.t=t.value;save();
    },400);
  });
  root.addEventListener('keydown',function(e){
    if(e.target&&e.target.id==='blTxt'&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){
      e.preventDefault();var b=root.querySelector('[data-a="reveal"]');if(b)b.click();
    }
  });
  var stg=$('fcStage'),sx=0,sy=0,sw=false,sg=false;
  stg.addEventListener('touchstart',function(e){var t=e.touches[0];sx=t.clientX;sy=t.clientY;sw=false;sg=!!(e.target.closest&&e.target.closest('textarea'))},{passive:true});
  stg.addEventListener('touchend',function(e){var t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(!sg&&Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5){sw=true;go(dx<0?1:-1);setTimeout(function(){sw=false},350)}},{passive:true});
  stg.addEventListener('click',function(e){
    if(sw)return;
    if(e.target.closest('.fc-q'))return;
    var c=$('fcCard');if(c)c.classList.toggle('flip');
  });
}
function chips(){
  var h='',defs,k,tot;
  if(mode==='blurt'){
    var P=CARDS.filter(blOn),f=0,p=0;
    P.forEach(function(c){var s=blStat(c);if(s==='full')f++;else if(s==='part')p++});
    defs=[['all','🧠 সব',P.length],['part','↻ অসম্পূর্ণ',p],['full','✓ সম্পূর্ণ',f]];k=f;tot=P.length||1;
    $('fcStat').innerHTML='সম্পূর্ণ <b>'+bnum(f)+'/'+bnum(P.length)+'</b>';
  }else{
    var a=cnt('again');k=cnt('know');tot=CARDS.length;
    defs=[['all','🃏 সব',CARDS.length],['again','↻ আবার দেখব',a],['know','✓ জানি',k]];
    $('fcStat').innerHTML='আয়ত্তে <b>'+bnum(k)+'/'+bnum(CARDS.length)+'</b>';
  }
  defs.forEach(function(x){
    h+='<button class="fc-chip2'+(filter===x[0]?' on':'')+'" data-f="'+x[0]+'">'+x[1]+' <em>'+bnum(x[2])+'</em></button>';
  });
  $('fcChips').innerHTML=h;
  $('fcBar').style.width=(k/tot*100)+'%';
}
function cardHTML(c,n){
  var s=st.status[c.id],cat=c.cat;
  var front='<div class="fc-face fc-front"><span class="fc-cat">'+c.icon+' '+esc(cat)+'</span><span class="fc-no">কার্ড '+bnum(n)+'</span>'+
    (s?'<span class="fc-badge '+s+'">'+(s==='know'?'✓ জানি':'↻ আবার')+'</span>':'')+
    '<div class="fc-ic">'+c.icon+'</div><h2 class="fc-term">'+esc(c.term)+'</h2><div class="fc-bn">'+esc(c.bn)+'</div>'+
    (c.n>0?'<div class="fc-seen">📊 প্রশ্নব্যাংকে '+bnum(c.n)+'টি প্রশ্নে এসেছে</div>':'')+'<div class="fc-hint">👆 ট্যাপ করে উত্তর দেখুন</div></div>';
  var m=c.q,opts='';
  if(m){opts=m.opts.map(function(o,i){return '<button class="fc-opt" data-o="'+i+'">'+esc(o)+'</button>'}).join('')}
  var back='<div class="fc-face fc-back"><div class="fc-bk-top"><b>'+c.icon+' '+esc(c.term)+'</b><span>'+esc(cat)+'</span></div><div class="fc-bk-body">'+
    '<p class="fc-def">'+fmt(c.d)+'</p><ul class="fc-pts">'+c.pts.map(function(p){return '<li>'+fmt(p)+'</li>'}).join('')+'</ul>'+
    '<div class="fc-tip"><i>💡</i><div><b>মনে রাখার কৌশল:</b> '+fmt(c.tip)+'</div></div>'+
    (m?'<div class="fc-q"><div class="fc-qh">⚡ দ্রুত যাচাই'+(c.n>0?' (প্রশ্নব্যাংক থেকে)':'')+'</div><div class="fc-qt">'+esc(m.q)+'</div>'+opts+'<div class="fc-exp">'+esc(m.exp||'')+'</div></div>':'')+
    '<div class="fc-bk-hint">↺ কার্ডের ফাঁকা জায়গায় ট্যাপ করে সামনে ফিরুন</div></div></div>';
  return '<div class="fc-slide" id="fcSlide" style="--c1:'+c.c1+';--c2:'+c.c2+'"><div class="fc-card" id="fcCard">'+front+back+'</div></div>';
}
/* ===== ব্লারটিং ও সেলফ-চেক (Blurting / Key-Point Checklist) ===== */
function blItems(c){var a=[];if(c.d)a.push({l:'সংজ্ঞা',t:c.d});for(var i=0;i<c.pts.length;i++)a.push({l:'',t:c.pts[i]});return a}
function blRec(c){return st.blurt[c.id]||null}
function blGot(c,r){var n=blItems(c).length,k=0;for(var i=0;i<n;i++)if(r&&r.c&&r.c[i])k++;return k}
function blStat(c){var r=blRec(c);if(!r||!r.r)return '';return blGot(c,r)===blItems(c).length?'full':'part'}
function blSumHTML(c,r){
  var n=blItems(c).length,k=blGot(c,r),p=n?Math.round(k/n*100):0,m;
  if(k===n)m='🎉 চমৎকার! সবগুলো পয়েন্ট মনে ছিল।';
  else if(k===0)m='নিজের লেখার (বা কাগজের) সাথে মিলিয়ে, যে পয়েন্টগুলো মনে ছিল সেগুলোতে টিক দিন।';
  else if(k*2>=n)m='👍 ভালো হচ্ছে — যেগুলো বাদ পড়েছে সেগুলো আরেকবার পড়ে নিন।';
  else m='📖 কয়েকটি পয়েন্ট বাদ পড়েছে — একবার পড়ে \"আবার লিখুন\" দিয়ে চেষ্টা করুন।';
  return '<div class="fc-bl-sn">'+bnum(k)+' / '+bnum(n)+' পয়েন্ট মনে ছিল <span>('+bnum(p)+'%)</span></div><div class="fc-bl-bar"><i style="width:'+p+'%"></i></div><div class="fc-bl-sm">'+m+'</div>';
}
function blWriteHTML(c,r){
  return '<div class="fc-slide" id="fcSlide" style="--c1:'+c.c1+';--c2:'+c.c2+'"><div class="fc-bl">'+
   '<div class="fc-bl-hd"><span class="fc-bl-cat">'+c.icon+' '+esc(c.cat)+'</span><div class="fc-ic">'+c.icon+'</div><h2 class="fc-term">'+esc(c.term)+'</h2><div class="fc-bn">'+esc(c.bn)+'</div></div>'+
   '<div class="fc-bl-body"><div class="fc-bl-q">🧠 বই/নোট না দেখে এই টপিকের মূল পয়েন্টগুলো যা মনে আসে লিখুন।</div>'+
   '<textarea id="blTxt" class="fc-bl-ta" spellcheck="false" placeholder="যেমন: সংজ্ঞা, প্রকারভেদ, বৈশিষ্ট্য, উদাহরণ…">'+esc((r&&r.t)||'')+'</textarea>'+
   '<div class="fc-bl-note">✍️ কাগজে লিখলে এখানে কিছু না লিখেই নিচের বাটন চাপুন।</div>'+
   '<button type="button" class="fc-bl-go" data-a="reveal">👁 Key Points দেখুন</button></div></div></div>';
}
function blCheckHTML(c,r){
  var it=blItems(c),h='',i;
  for(i=0;i<it.length;i++){
    var on=!!(r.c&&r.c[i]);
    h+='<button type="button" class="fc-bl-pt'+(on?' on':'')+'" data-k="'+i+'" aria-pressed="'+(on?'true':'false')+'"><span class="bx">✓</span><span class="tx">'+(it[i].l?'<small>'+it[i].l+'</small>':'')+fmt(it[i].t)+'</span></button>';
  }
  var mine=r.t?'<div class="fc-bl-mine"><div class="fc-bl-mh">✍️ আপনার লেখা</div><div class="fc-bl-mt">'+esc(r.t)+'</div></div>':'<div class="fc-bl-mine paper">📄 আপনি কাগজে লিখেছেন — নিজের লেখার সাথে মিলিয়ে নিচে টিক দিন।</div>';
  return '<div class="fc-slide" id="fcSlide" style="--c1:'+c.c1+';--c2:'+c.c2+'"><div class="fc-bl">'+
   '<div class="fc-bl-hd sm"><span class="fc-bl-ico">'+c.icon+'</span><div><div class="fc-bl-t">'+esc(c.term)+'</div><div class="fc-bl-c">'+esc(c.bn)+' · '+esc(c.cat)+'</div></div></div>'+
   '<div class="fc-bl-body">'+mine+
   '<div class="fc-bl-h">✅ Key Points — যেগুলো লিখেছিলেন বা মনে ছিল, সেগুলোতে টিক দিন</div><div class="fc-bl-list">'+h+'</div>'+
   '<div class="fc-bl-sum" id="blSum">'+blSumHTML(c,r)+'</div>'+
   (c.tip?'<div class="fc-tip"><i>💡</i><div><b>মনে রাখার কৌশল:</b> '+fmt(c.tip)+'</div></div>':'')+
   '<div class="fc-bl-act"><button type="button" class="fc-bl-ghost" data-a="redo">✍️ আবার লিখুন</button><button type="button" class="fc-bl-go sm" data-a="next">পরের টপিক ›</button></div></div></div></div>';
}
function fillBlurt(){
  var stg=$('fcStage');
  if(!deck.length){
    stg.innerHTML='<div class="fc-empty"><b>'+(filter==='full'?'🌱':'🎉')+'</b><div>'+(filter==='full'?'এখনো কোনো টপিক \"সম্পূর্ণ\" হয়নি।':'এখনো কোনো টপিক অসম্পূর্ণ নেই।')+'</div></div>';
    $('fcPos').textContent='';return;
  }
  var c=deck[idx],r=blRec(c);
  stg.innerHTML=(r&&r.r)?blCheckHTML(c,r):blWriteHTML(c,r);
  $('fcPos').innerHTML='টপিক <b>'+bnum(idx+1)+'</b> / '+bnum(deck.length);
  root.scrollTop=0;
}
function syncMode(){
  if(!root)return;
  var b=mode==='blurt',nb=Object.keys(BLSET).length,ms=root.querySelectorAll('#fcModes [data-m]'),i;
  root.classList.toggle('bl',b);
  for(i=0;i<ms.length;i++){var on=ms[i].getAttribute('data-m')===mode;ms[i].classList.toggle('on',on);ms[i].setAttribute('aria-pressed',on?'true':'false')}
  var e=$('fcBlN');if(e)e.textContent=bnum(nb);
  var sb=$('fcSub');if(sb)sb.textContent=b?'ব্লারটিং ও সেলফ-চেক · '+bnum(nb)+'টি টপিক':'সবচেয়ে গুরুত্বপূর্ণ '+bnum(CARDS.length)+'টি টার্মিনোলজি';
  var pv=root.querySelector('[data-a="prev"]'),nx=root.querySelector('.fc-ctrl [data-a="next"]');
  if(pv)pv.textContent=b?'‹ আগের':'‹';
  if(nx)nx.textContent=b?'পরের ›':'›';
  var kb=root.querySelector('.fc-kb');
  if(kb)kb.textContent=b?'🧠 লিখুন → Key Points দেখুন → টিক দিন · Ctrl+Enter দিয়েও দেখা যায় · Esc দিয়ে বন্ধ':'⌨️ ← → দিয়ে কার্ড বদলান · Space দিয়ে উল্টান · Esc দিয়ে বন্ধ';
}
function setMode(m){
  if(m!==mode&&(m==='card'||m==='blurt')){mode=m;filter='all';idx=0;syncMode();buildDeck();fill()}
}
function fill(){
  chips();
  var stg=$('fcStage');
  if(mode==='blurt'){fillBlurt();return}
  if(!deck.length){
    stg.innerHTML='<div class="fc-empty"><b>'+(filter==='know'?'🌱':'🎉')+'</b><div>'+(filter==='know'?'এখনো কোনো কার্ড "জানি" চিহ্নিত করা হয়নি।':'চমৎকার! "আবার দেখব" তালিকা এখন ফাঁকা।')+'</div></div>';
    $('fcPos').textContent='';return;
  }
  var c=deck[idx],n=CARDS.indexOf(c)+1;
  stg.innerHTML=cardHTML(c,n);
  $('fcPos').innerHTML='কার্ড <b>'+bnum(idx+1)+'</b> / '+bnum(deck.length);
  var bd=stg.querySelector('.fc-bk-body');if(bd)bd.scrollTop=0;
}
function anim(dir,fn){
  if(busy)return;busy=true;
  var sl=$('fcSlide');
  if(!sl){fn();busy=false;return}
  sl.classList.add(dir>0?'outL':'outR');
  setTimeout(function(){
    fn();
    var s2=$('fcSlide');
    if(s2){s2.classList.add(dir>0?'preL':'preR');void s2.offsetWidth;s2.classList.remove('preL','preR')}
    busy=false;
  },160);
}
function go(d){
  if(deck.length<2)return;
  anim(d,function(){idx=(idx+d+deck.length)%deck.length;fill()});
}
function toast(msg){
  var t=$('fcToast');t.textContent=msg;t.classList.add('show');clearTimeout(tTimer);
  tTimer=setTimeout(function(){t.classList.remove('show')},2600);
}
function mark(s){
  if(!deck.length)return;
  var c=deck[idx];st.status[c.id]=s;save();
  if(s==='know'&&cnt('know')===CARDS.length)setTimeout(function(){toast('🎉 অভিনন্দন! সবগুলো টার্ম আয়ত্তে!')},300);
  if(filter==='all'){
    if(deck.length>1)anim(1,function(){idx=(idx+1)%deck.length;fill()});else fill();
  }else{
    anim(1,function(){buildDeck();fill()});
  }
}
function onClick(e){
  var mb=e.target.closest('[data-m]');
  if(mb){setMode(mb.getAttribute('data-m'));return}
  var pt=e.target.closest('.fc-bl-pt');
  if(pt){
    var bc=deck[idx],br=bc&&st.blurt[bc.id];if(!br)return;
    var bk=+pt.getAttribute('data-k');if(!br.c)br.c=[];br.c[bk]=br.c[bk]?0:1;save();
    var bon=!!br.c[bk];pt.classList.toggle('on',bon);pt.setAttribute('aria-pressed',bon?'true':'false');
    var bs=$('blSum');if(bs)bs.innerHTML=blSumHTML(bc,br);chips();
    if(bon&&blGot(bc,br)===blItems(bc).length)toast('🎉 সবগুলো পয়েন্ট মনে ছিল!');
    return;
  }
  var f=e.target.closest('[data-f]');
  if(f){filter=f.getAttribute('data-f');idx=0;buildDeck();fill();return}
  var o=e.target.closest('.fc-opt');
  if(o){
    var q=o.closest('.fc-q'),c=deck[idx];if(!c||!c.q||q.classList.contains('done'))return;
    var i=+o.getAttribute('data-o'),ok=c.q.ans;
    q.classList.add('done');
    var all=q.querySelectorAll('.fc-opt');
    if(all[ok])all[ok].classList.add('ok');
    if(i!==ok)o.classList.add('bad');
    return;
  }
  var a=e.target.closest('[data-a]');if(!a)return;
  switch(a.getAttribute('data-a')){
    case'close':close();break;
    case'prev':go(-1);break;
    case'next':go(1);break;
    case'know':mark('know');break;
    case'again':mark('again');break;
    case'shuffle':
      for(var i=st.order.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=st.order[i];st.order[i]=st.order[j];st.order[j]=t}
      save();idx=0;buildDeck();fill();toast('🔀 কার্ডগুলো এলোমেলো করা হয়েছে');break;
    case'reveal':
      var rc=deck[idx];if(!rc)break;
      var rt=$('blTxt'),rr=st.blurt[rc.id]||(st.blurt[rc.id]={t:'',c:[],r:0});
      if(rt)rr.t=rt.value.trim();rr.r=1;if(!rr.c)rr.c=[];save();fill();break;
    case'redo':
      var dc=deck[idx];if(!dc)break;
      st.blurt[dc.id]={t:'',c:[],r:0};save();fill();break;
    case'reset':
      if(mode==='blurt'){
        appConfirm('ব্লারটিং-এর সব লেখা ও টিক মুছে ফেলবেন?','মুছুন',function(){st.blurt={};save();filter='all';idx=0;buildDeck();fill();toast('ব্লারটিং অগ্রগতি রিসেট হয়েছে')});
      }else{appConfirm('সব "জানি / আবার দেখব" চিহ্ন মুছে ফেলবেন?','মুছুন',function(){st.status={};save();filter='all';idx=0;buildDeck();fill();toast('অগ্রগতি রিসেট হয়েছে')})}break;
  }
}
function onKey(e){
  if(!isOpen)return;
  var k=e.key;
  if(k==='Escape'){e.stopPropagation();e.preventDefault();var _am=document.getElementById('amod');if(_am){_am.click();return}close();return}
  if(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if(k==='ArrowRight'){e.preventDefault();go(1)}
  else if(k==='ArrowLeft'){e.preventDefault();go(-1)}
  else if((k===' '||k==='Enter')&&mode!=='blurt'){
    if(e.target&&e.target.tagName==='BUTTON')return;
    e.preventDefault();var c=$('fcCard');if(c)c.classList.toggle('flip');
  }
}
function open(){
  load().then(openUI);
}
function openUI(){
  if(!root)shell();
  mode='card';filter='all';idx=0;syncMode();buildDeck();fill();
  root.hidden=false;isOpen=true;document.body.style.overflow='hidden';root.scrollTop=0;
}
function close(){if(!root)return;root.hidden=true;isOpen=false;document.body.style.overflow=''}
function init(){
  document.addEventListener('keydown',onKey,true);
  load().catch(function(){});
  var b=document.createElement('button');b.id='fcBtn';b.type='button';
  b.innerHTML='<span>🃏 ফ্ল্যাশকার্ড</span><span class="fcb-n">'+bnum(SEED.flashcards.length)+'</span>';
  b.onclick=open;
  var row=document.querySelector('.syl-btnrow'),sa=$('saBtn'),mc=$('mcqBtn');
  var anchor=row||sa||mc;
  if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(b,anchor.nextSibling);
  else{b.style.cssText+=';position:fixed;right:12px;bottom:110px;z-index:40;width:auto';document.body.appendChild(b)}
  window.Flashcards={open:open,close:close};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();


/* ===== মোবাইল ব্যাক বাটন: অ্যাপ থেকে বের না হয়ে আগে খোলা স্ক্রিন বন্ধ করে, শেষে হোমে আনে ===== */
(function(){
 var toastEl=null,toastT=null;
 function q(s){return document.querySelector(s)}
 function hint(m){try{if(!toastEl){toastEl=document.createElement('div');toastEl.setAttribute('role','status');toastEl.style.cssText='position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(20,20,25,.92);color:#fff;padding:10px 16px;border-radius:999px;font-size:14px;z-index:2147483000;max-width:88vw;text-align:center;pointer-events:none;transition:opacity .25s';document.body.appendChild(toastEl)}
  toastEl.textContent=m;toastEl.style.opacity='1';clearTimeout(toastT);toastT=setTimeout(function(){toastEl.style.opacity='0'},2200)}catch(e){}}
 /* সবচেয়ে উপরের খোলা স্ক্রিনের বন্ধ করার ফাংশন (না থাকলে null = হোম) */
 function topLayer(){var e;
  if(e=q('.shview'))return function(){var b=e.querySelector('button');if(b)b.click();else e.remove()};
  if(e=q('.skim-md'))return function(){e.close()};
  if(e=q('.shmod,.amod'))return function(){e.click()};
  if(e=q('.sa-md,.syl-md'))return function(){e.remove()};
  if(e=q('#fcRoot'))if(!e.hidden)return function(){var b=e.querySelector('.fc-x');if(b)b.click()};
  if(e=q('#sylRoot'))if(!e.hidden)return function(){var b=e.querySelector('[data-a="x"]');if(b)b.click()};
  if(e=q('#saRoot'))if(!e.hidden)return function(){var b=e.querySelector('[data-sa="close"]');if(b)b.click()};
  if(e=q('#helpPanel'))if(!e.hidden)return function(){var b=$('helpClose');if(b)b.click();else e.hidden=true};
  if(document.body.classList.contains('menu'))return function(){document.body.classList.remove('menu')};
  if(e=q('#guideRoot'))if(!e.hidden)return function(){var b=e.querySelector('[data-g="x"]');if(b)b.click()};
  if(typeof mcqMode!=='undefined'&&mcqMode)return function(){var b=$('swBook');if(b)b.click()};
  return null}
 var APP=!!window.AndroidApp,guarded=false,exitArmed=false,ignorePop=false;
 function guard(){if(APP||guarded)return;try{history.pushState({itqaGuard:1},'');guarded=true}catch(e){}}
 try{if(APP){}else if(history.state&&history.state.itqaGuard)guarded=true;else{history.replaceState({itqaRoot:1},'');guard()}}catch(e){}
 /* হোমে ব্যাক চাপলে নিশ্চিতকরণ: "হ্যাঁ" দিলে তবেই বের হবে */
 function askExit(){if(q('#exitmod'))return;guard();var en=LANG==='en',w=document.createElement('div');w.className='amod';w.id='exitmod';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');
  var bx=document.createElement('div');bx.className='box';var p=document.createElement('p');p.textContent=en?'Warning: do you want to close the app?':'⚠️ সতর্কতা: আপনি কি অ্যাপটি বন্ধ করতে চান?';
  var bar=document.createElement('div');bar.className='bar';
  var no=document.createElement('button');no.type='button';no.textContent=en?'No, stay':'না, থাকব';
  var yes=document.createElement('button');yes.type='button';yes.className='o';yes.textContent=en?'Yes, close':'হ্যাঁ, বন্ধ করুন';
  function cancel(){w.remove()}
  w.onclick=function(e){if(e.target===w)cancel()};no.onclick=cancel;
  yes.onclick=function(){w.remove();if(APP){try{AndroidApp.exitApp()}catch(e){}return}ignorePop=true;exitArmed=true;try{history.back()}catch(e){ignorePop=false}try{window.close()}catch(e){}hint(en?'Press back once more to exit':'বের হতে আরেকবার ব্যাক চাপুন')};
  bar.appendChild(no);bar.appendChild(yes);bx.appendChild(p);bx.appendChild(bar);w.appendChild(bx);document.body.appendChild(w);no.focus()}
 /* "হ্যাঁ" দেওয়ার পর ব্যবহারকারী আবার অ্যাপ ব্যবহার শুরু করলে সুরক্ষা ফিরে আসে */
 document.addEventListener('pointerdown',function(){if(exitArmed){exitArmed=false;guard()}},true);
 /* অ্যান্ড্রয়েড অ্যাপ: নেটিভ ব্যাক বাটন সরাসরি এই ফাংশন কল করে */
 window.__itqaBack=function(){var c=topLayer();if(c){try{c()}catch(e){}return 'ok'}askExit();return 'ok'};
 window.addEventListener('popstate',function(){
  guarded=false;if(ignorePop){ignorePop=false;return}exitArmed=false;
  var c=topLayer();
  if(c){try{c()}catch(e){}guard();return}
  askExit()});
})();
