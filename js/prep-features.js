/* টার্গেট লক · প্রস্তুতির মিটার · ঘুমানোর আগের রিভিশন · স্পিড রান · সার্টিফিকেট — local + itqa_* sync */
(function(){
'use strict';
var DAY=86400000;
function dayNum(now){return Math.floor(((now==null?Date.now():now)+216e5)/DAY)}
function hash(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;return h>>>0}
/* প্রস্তুতি % = coverage ৪০ + accuracy ৪০ + দুর্বলতা-মুক্তি ২০ */
function readiness(total,attempted,correct,weakCount){
 if(!total)return 0;
 var cov=Math.min(1,attempted/total),acc=attempted?correct/attempted:0;
 var weakFree=attempted?Math.max(0,1-weakCount/Math.max(1,attempted)):0;
 return Math.round((cov*40+acc*40+weakFree*20));
}
function nightPick(list,day,n){return (list||[]).filter(function(x){return x&&x.id&&x.opts&&x.opts.length>1})
 .slice().sort(function(a,b){return hash('night|'+day+'|'+a.id)-hash('night|'+day+'|'+b.id)}).slice(0,n||5)}
function chapterDone(total,done){return total>0&&done>=total}
if(typeof document==='undefined'){if(typeof module!=='undefined'&&module.exports)module.exports={dayNum:dayNum,readiness:readiness,nightPick:nightPick,chapterDone:chapterDone};return}
function bn(n){return String(n).replace(/\d/g,function(d){return '০১২৩৪৫৬৭৮৯'[+d]})}
function esc(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function strip(x){var d=document.createElement('div');d.innerHTML=String(x||'');return d.textContent||''}
function jget(k,fb){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?fb:v}catch(e){return fb}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function en(){return typeof LANG!=='undefined'&&LANG==='en'}
function mcqs(){return typeof MCQ_DB!=='undefined'&&Array.isArray(MCQ_DB)?MCQ_DB:[]}
function chapters(){var m={},out=[];mcqs().forEach(function(x){if(!m[x.ch]){m[x.ch]=x.chapter;out.push({ch:x.ch,name:x.chapter})}});
 return out.sort(function(a,b){return a.ch-b.ch})}
function markStreak(){var today=dayNum(),s=jget('itqa_streak',null);if(!s||!Array.isArray(s.days))s={days:[],best:0};
 if(s.days.indexOf(today)<0){s.days.push(today);jset('itqa_streak',s)}}
var ov=null,timer=null;
function close(){if(timer){clearInterval(timer);timer=null}if(ov){ov.remove();ov=null}}
function open(title,html){close();ov=document.createElement('div');
 ov.style.cssText='position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:18px 10px';
 ov.innerHTML='<div style="background:var(--card,#fff);color:var(--fg,#111);border-radius:16px;max-width:620px;width:100%;padding:18px">'+
 '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">'+esc(title)+'</b>'+
 '<button type="button" id="pfX" style="border:none;background:none;font-size:20px;cursor:pointer;color:inherit">✕</button></div>'+
 '<div id="pfBody" style="margin-top:10px;line-height:1.65">'+html+'</div></div>';
 document.body.appendChild(ov);ov.querySelector('#pfX').onclick=close;
 ov.onclick=function(e){if(e.target===ov)close()};
 return ov.querySelector('#pfBody')}
function optBtns(opts,attr){return opts.map(function(o,i){return '<button type="button" data-'+attr+'="'+i+'" style="display:block;width:100%;text-align:left;margin:7px 0;padding:11px 13px;border:1.5px solid var(--border,#ccc);border-radius:12px;background:var(--bg,#fff);color:inherit;cursor:pointer;font-size:15px">'+esc(o)+'</button>'}).join('')}
function bigBtn(label,id){return '<button type="button" id="'+id+'" style="padding:9px 18px;border:none;border-radius:99px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer">'+esc(label)+'</button>'}
/* 🎯 টার্গেট লক */
function lock(){return jget('itqa_targetlock',null)}
if(typeof mcqFiltered==='function'){var _mf=mcqFiltered;
 mcqFiltered=function(){var a=_mf.apply(this,arguments),l=lock();
  if(l&&l.ch)return a.filter(function(x){return x.ch===l.ch});return a}}
function openLock(){
 var l=lock(),chs=chapters();
 var body=open(en()?'🎯 Target Lock':'🎯 টার্গেট লক',
  '<p>'+(en()?'Lock one chapter until finished — MCQ will show only that chapter. Unlock anytime.':'একটা অধ্যায় শেষ না হওয়া পর্যন্ত লক করুন — MCQ-তে শুধু ওই অধ্যায়ই দেখাবে। যেকোনো সময় unlock করা যাবে।')+'</p>'+
  (l?'<p><b>🔒 '+esc(l.name)+'</b></p>'+bigBtn(en()?'🔓 Unlock':'🔓 Unlock করুন','pfUnlock')
    :'<select id="pfCh" style="width:100%;padding:10px;border-radius:10px;border:1.5px solid var(--border,#ccc);background:var(--bg,#fff);color:inherit">'+
     chs.map(function(c){return '<option value="'+c.ch+'">'+bn(c.ch)+'. '+esc(c.name)+'</option>'}).join('')+'</select><p></p>'+bigBtn(en()?'🎯 Lock this chapter':'🎯 এই অধ্যায় লক করুন','pfLock')));
 var lb=body.querySelector('#pfLock');if(lb)lb.onclick=function(){var sel=body.querySelector('#pfCh'),ch=+sel.value;
  var c=chs.filter(function(x){return x.ch===ch})[0];jset('itqa_targetlock',{ch:ch,name:c?c.name:'',day:dayNum()});close();inject();
  if(typeof renderMcq==='function')renderMcq()};
 var ub=body.querySelector('#pfUnlock');if(ub)ub.onclick=function(){jset('itqa_targetlock',null);close();inject();
  if(typeof renderMcq==='function')renderMcq()};
}
/* 📊 প্রস্তুতির মিটার */
function readinessNow(){
 var all=mcqs(),done=jget('itqa_mcqdone',{}),att=0,cor=0;
 Object.keys(done).forEach(function(id){att++;if(done[id]===1)cor++});
 var weak=Object.keys(jget('itqa_mistakebook',{})).length;
 return{pct:readiness(all.length,att,cor,weak),total:all.length,att:att,cor:cor,weak:weak};
}
/* 🌙 ঘুমানোর আগের রিভিশন */
function openNight(){
 var today=dayNum(),s=jget('itqa_nightrev',{points:0}),cards=nightPick(mcqs(),today,5),idx=0;
 if(!cards.length){open('🌙 ঘুমানোর আগের রিভিশন','<p>প্রশ্ন লোড হচ্ছে — একটু পরে আবার চেষ্টা করুন।</p>');return}
 function step(){
  if(idx>=cards.length){if(s.day!==today){s.day=today;s.points=(+s.points||0)+10;jset('itqa_nightrev',s);markStreak()}
   open(en()?'🌙 Bedtime Revision':'🌙 ঘুমানোর আগের রিভিশন','<p>🌙 '+(en()?'Done — 5 cards revised, +10 points, streak saved. Sleep well!':'শেষ — ৫টা কার্ড রিভিশন, +১০ point, streak বেঁচে গেছে। শুভ রাত্রি!')+'</p>');inject();return}
  var x=cards[idx];
  var body=open(en()?'🌙 Bedtime Revision':'🌙 ঘুমানোর আগের রিভিশন',
   '<div style="color:var(--mut,#666);font-size:13px">কার্ড '+bn(idx+1)+'/'+bn(cards.length)+' · '+esc(x.chapter||'')+'</div>'+
   '<p><b>'+esc(strip(x.q))+'</b></p><div id="pfAns"></div><p>'+bigBtn(en()?'👁 Show answer':'👁 উত্তর দেখুন','pfShow')+'</p>');
  body.querySelector('#pfShow').onclick=function(){
   body.querySelector('#pfAns').innerHTML='<p style="padding:12px;border-radius:12px;background:rgba(22,163,74,.12)"><b>'+esc(x.opts[x.ans])+'</b></p>'+bigBtn(idx+1>=cards.length?(en()?'Finish':'শেষ করুন'):(en()?'Next card →':'পরের কার্ড →'),'pfNext');
   body.querySelector('#pfShow').remove();
   body.querySelector('#pfNext').onclick=function(){idx++;step()};
  };
 }
 step();
}
/* 🏃 স্পিড রান */
function openSpeed(){
 var pool=mcqs().filter(function(x){return x.opts&&x.opts.length>1});
 if(pool.length<10){open('🏃 স্পিড রান','<p>প্রশ্ন লোড হচ্ছে — একটু পরে আবার চেষ্টা করুন।</p>');return}
 var s=jget('itqa_speedrun',{best:0}),order=pool.slice().sort(function(){return Math.random()-.5}),idx=0,score=0,left=60;
 function step(){
  var x=order[idx%order.length];
  var body=open(en()?'🏃 Speed Run':'🏃 স্পিড রান',
   '<div style="display:flex;justify-content:space-between"><span>⏱ <b id="pfT">'+bn(left)+'</b>s</span><span>✅ '+bn(score)+' · '+(en()?'best':'রেকর্ড')+' '+bn(s.best||0)+'</span></div>'+
   '<p><b>'+esc(strip(x.q))+'</b></p>'+optBtns(x.opts,'sp'));
  body.querySelectorAll('[data-sp]').forEach(function(b){b.onclick=function(){
   if(+b.getAttribute('data-sp')===x.ans)score++;idx++;step()}});
 }
 step();
 timer=setInterval(function(){left--;var t=ov&&ov.querySelector('#pfT');if(t)t.textContent=bn(left);
  if(left<=0){clearInterval(timer);timer=null;var rec=score>(s.best|0);if(rec)s.best=score;
   s.last=score;s.day=dayNum();jset('itqa_speedrun',s);markStreak();
   open(en()?'🏃 Speed Run':'🏃 স্পিড রান','<p style="font-size:20px"><b>'+bn(score)+'</b> '+(en()?'correct in 60 seconds':'সঠিক ৬০ সেকেন্ডে')+'</p><p>'+(rec?'🏆 '+(en()?'New personal record!':'নতুন ব্যক্তিগত রেকর্ড!'):(en()?'Record: ':'রেকর্ড: ')+bn(s.best))+'</p>');inject()}
 },1000);
}
/* 🎓 সার্টিফিকেট */
function chapterProgress(){
 var done=jget('itqa_mcqdone',{}),by={};
 mcqs().forEach(function(x){var o=by[x.ch]||(by[x.ch]={ch:x.ch,name:x.chapter,total:0,done:0});
  o.total++;if(done[x.id]!=null)o.done++});
 return Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return a.ch-b.ch});
}
function openCert(){
 var rows=chapterProgress(),prof=jget('turingProfile_v1',{}),name=(prof&&prof.name)||'';
 var body=open(en()?'🎓 Chapter Certificate':'🎓 অধ্যায় সার্টিফিকেট',
  '<p>'+(en()?'Finish every MCQ of a chapter to earn its certificate.':'একটা অধ্যায়ের সব MCQ শেষ করলেই সেই অধ্যায়ের সার্টিফিকেট।')+'</p>'+
  rows.map(function(r){var pct=r.total?Math.round(r.done/r.total*100):0,fin=chapterDone(r.total,r.done);
   return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border,#eee)">'+
   '<span>'+(fin?'🎓':'📖')+' '+esc(r.name)+' <small style="color:var(--mut,#666)">'+bn(r.done)+'/'+bn(r.total)+' ('+bn(pct)+'%)</small></span>'+
   (fin?'<button type="button" data-cert="'+r.ch+'" style="border:none;border-radius:99px;padding:6px 14px;background:#b45309;color:#fff;font-weight:700;cursor:pointer">'+(en()?'Certificate':'সার্টিফিকেট')+'</button>':'')+'</div>'}).join(''));
 body.querySelectorAll('[data-cert]').forEach(function(b){b.onclick=function(){
  var r=rows.filter(function(x){return x.ch===+b.getAttribute('data-cert')})[0];drawCert(name||(en()?'Student':'শিক্ষার্থী'),r)}});
}
function drawCert(name,r){
 var c=document.createElement('canvas');c.width=1200;c.height=800;var g=c.getContext('2d');
 g.fillStyle='#fffaf0';g.fillRect(0,0,1200,800);
 g.strokeStyle='#b45309';g.lineWidth=10;g.strokeRect(35,35,1130,730);
 g.strokeStyle='#d97706';g.lineWidth=2;g.strokeRect(60,60,1080,680);
 g.fillStyle='#92400e';g.textAlign='center';
 g.font='700 44px Georgia,serif';g.fillText('TURING',600,160);
 g.font='20px Georgia,serif';g.fillText('IT JOB SOLUTION',600,195);
 g.font='700 54px Georgia,serif';g.fillStyle='#111827';g.fillText('Certificate of Completion',600,300);
 g.font='26px Georgia,serif';g.fillStyle='#374151';g.fillText('This is to certify that',600,370);
 g.font='700 52px Georgia,serif';g.fillStyle='#92400e';g.fillText(name,600,450);
 g.font='26px Georgia,serif';g.fillStyle='#374151';
 g.fillText('has completed every MCQ of the chapter',600,520);
 g.font='700 36px Georgia,serif';g.fillStyle='#111827';g.fillText(r.name,600,580);
 g.font='22px Georgia,serif';g.fillStyle='#6b7280';
 g.fillText(new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})+'  ·  '+r.total+' questions',600,670);
 c.toBlob(function(blob){
  var url=URL.createObjectURL(blob),body=open('🎓 সার্টিফিকেট',
   '<img src="'+url+'" style="width:100%;border-radius:10px"><p style="display:flex;gap:8px;flex-wrap:wrap">'+
   '<a href="'+url+'" download="turing-certificate-'+r.ch+'.png" style="padding:9px 18px;border-radius:99px;background:#b45309;color:#fff;font-weight:700;text-decoration:none">⬇ Download</a>'+
   bigBtn(en()?'Share':'Share করুন','pfShare')+'</p>');
  body.querySelector('#pfShare').onclick=function(){
   var f=new File([blob],'turing-certificate.png',{type:'image/png'});
   if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],title:'Turing Certificate'});
   else if(navigator.share)navigator.share({title:'Turing Certificate',text:name+' — '+r.name});
  };
 },'image/png');
}
function cardBtn(label,fn){var b=document.createElement('button');b.type='button';b.textContent=label;
 b.style.cssText='border:1px solid var(--border);background:var(--card);color:var(--fg);border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap';
 b.onclick=fn;return b}
function inject(){
 var sa=document.getElementById('saRoot');
 if(sa&&!document.getElementById('pfHomeCard')){
  var hc=document.createElement('div');hc.id='pfHomeCard';
  hc.style.cssText='margin:0 0 10px;padding:12px;border:1.5px solid var(--border);border-radius:14px;background:var(--card)';
  sa.insertBefore(hc,sa.firstChild);
 }
 var hc2=document.getElementById('pfHomeCard');
 if(hc2){var r=readinessNow(),l=lock(),hour=new Date().getHours();
  hc2.innerHTML='<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px"><b>📊 '+(en()?'Exam Readiness':'প্রস্তুতির মিটার')+'</b><b>'+bn(r.pct)+'%</b></div>'+
   '<div style="height:10px;background:var(--border,#ddd);border-radius:99px;overflow:hidden;margin:7px 0"><div style="height:100%;width:'+r.pct+'%;background:linear-gradient(90deg,#2563eb,#16a34a)"></div></div>'+
   '<div style="color:var(--mut);font-size:12.5px">'+(en()?'answered ':'উত্তর ')+bn(r.att)+'/'+bn(r.total)+' · '+(en()?'correct ':'সঠিক ')+bn(r.cor)+' · '+(en()?'weak in book ':'খাতায় দুর্বল ')+bn(r.weak)+
   (l?' · 🔒 '+esc(l.name):'')+'</div><div id="pfBtns" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:9px"></div>';
  var box=hc2.querySelector('#pfBtns');
  box.appendChild(cardBtn(l?'🎯 🔒 '+l.name:'🎯 '+(en()?'Target Lock':'টার্গেট লক'),openLock));
  box.appendChild(cardBtn('🌙 '+(en()?'Bedtime Revision':'ঘুমানোর আগের রিভিশন')+(hour>=20||hour<4?' ✨':''),openNight));
  box.appendChild(cardBtn('🏃 '+(en()?'Speed Run':'স্পিড রান'),openSpeed));
  box.appendChild(cardBtn('🎓 '+(en()?'Certificate':'সার্টিফিকেট'),openCert));
 }
}
setInterval(inject,1600);setTimeout(inject,950);
window.PrepFeatures={openLock:openLock,openNight:openNight,openSpeed:openSpeed,openCert:openCert,readinessNow:readinessNow};
})();
