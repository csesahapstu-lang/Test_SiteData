/* দিনের পাজল · এক মিনিটের পড়া · প্রতিশোধ পরীক্ষা — local + itqa_* sync, বাড়তি Firestore read নেই */
(function(){
'use strict';
var DAY=86400000;
function dayNum(now){return Math.floor(((now==null?Date.now():now)+216e5)/DAY)}
function hash(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;return h>>>0}
function rng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuf(r,a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function mkOpts(r,ans,cands){var seen={},o=[String(ans)];seen[o[0]]=1;cands.forEach(function(x){x=String(x);if(!seen[x]){seen[x]=1;o.push(x)}});
 var base=parseFloat(ans);for(var k=1;o.length<4&&k<20;k++){var v=String(isNaN(base)?ans+' '+k:Math.round((base+k)*100)/100);if(!seen[v]){seen[v]=1;o.push(v)}}
 o=shuf(r,o.slice(0,4));return{opts:o,ans:o.indexOf(String(ans))}}
/* দিনের পাজল: তারিখের seed-এ সবার একই পাজল */
function dailyPuzzle(day){
 var r=rng(hash('puzzle|'+day)),kind=Math.floor(r()*4),q,o;
 if(kind===0){var a=2+Math.floor(r()*8),d=2+Math.floor(r()*7),seq=[a,a+d,a+2*d,a+3*d],ans=a+4*d;
  q={tag:'সংখ্যার ধারা',title:'ধারাটির পরের সংখ্যা কোনটি? '+seq.join(', ')+', ?',exp:'প্রতিবার '+d+' করে বাড়ছে, তাই পরেরটা '+ans+'।'};
  o=mkOpts(r,ans,[ans+d,ans-d,ans+1]);}
 else if(kind===1){var n=3+Math.floor(r()*6),ans2=Math.pow(2,n);
  q={tag:'বাইনারি',title:'2^'+n+' = কত? ('+n+' bit দিয়ে কয়টি আলাদা মান হয়)',exp:'2^'+n+' = '+ans2+'।'};
  o=mkOpts(r,ans2,[ans2*2,ans2/2,ans2+n]);}
 else if(kind===2){var bt=[2+Math.floor(r()*6),2+Math.floor(r()*6),2+Math.floor(r()*6)],ord=bt.map(function(x,i){return i}).sort(function(x,y){return bt[x]-bt[y]||x-y}),wait=0,t=0;
  ord.forEach(function(i){wait+=t;t+=bt[i]});var avg=Math.round(wait/3*100)/100;
  q={tag:'CPU Scheduling · SJF',title:'তিনটি প্রসেসের burst time P0='+bt[0]+', P1='+bt[1]+', P2='+bt[2]+' (সবাই t=0-তে এসেছে)। SJF-এ গড় waiting time কত?',exp:'ক্রম '+ord.map(function(i){return 'P'+i}).join(' → ')+', মোট অপেক্ষা '+wait+', গড় '+avg+'।'};
  o=mkOpts(r,avg,[Math.round((avg+1)*100)/100,Math.max(0,Math.round((avg-1)*100)/100),wait]);}
 else{var refs=[],i;for(i=0;i<8;i++)refs.push(1+Math.floor(r()*4));
  var fr=[],faults=0;refs.forEach(function(p){if(fr.indexOf(p)<0){faults++;if(fr.length<3)fr.push(p);else{fr.shift();fr.push(p)}}});
  q={tag:'Page Replacement · FIFO',title:'ফ্রেম ৩টি, FIFO। রেফারেন্স: '+refs.join(', ')+' — মোট কয়টি page fault?',exp:'FIFO-তে সবচেয়ে পুরনো page বের হয়। ধাপে ধাপে গুনলে fault '+faults+'টি।'};
  o=mkOpts(r,faults,[faults+1,Math.max(3,faults-1),faults+2]);}
 q.opts=o.opts;q.ans=o.ans;return q;
}
function dailyPick(list,day,key){var pool=(list||[]).filter(function(x){return x&&x.id});if(!pool.length)return null;
 return pool.slice().sort(function(a,b){return hash(key+'|'+day+'|'+a.id)-hash(key+'|'+day+'|'+b.id)})[0]}
/* এক মিনিটের পড়া: দুর্বল/revision-marked written আগে (SUBRATA 2026-12-16)।
   score: revision mark ১০০, star প্রতি ২০, দুর্বল chapter ৪০, বেশি সময় ১৫, অপঠিত ৫।
   কোনো weak signal না থাকলে date-seed fallback, source label-এ জানানো হয়। */
function weakWrittenPick(pool,marks,weakCh,day){
 var m=marks||{},rev=m.rev||{},star=m.star||{},time=m.time||{},read=m.read||{};
 var scored=(pool||[]).filter(function(x){return x&&x.id}).map(function(x){
  var sc=0,src='';
  if(rev[x.id]){sc+=100;src='revision'}
  if(+star[x.id]>0){sc+=(+star[x.id])*20;if(!src)src='star'}
  if(weakCh&&weakCh[x.chapter]){sc+=40;if(!src)src='weak-topic'}
  if(+time[x.id]>=180){sc+=15;if(!src)src='slow'}
  if(!read[x.id])sc+=5;
  return{x:x,score:sc,src:src}});
 var weak=scored.filter(function(o){return o.score>=20});
 if(weak.length){weak.sort(function(a,b){return b.score-a.score||hash('onemin|'+day+'|'+a.x.id)-hash('onemin|'+day+'|'+b.x.id)});
  return{x:weak[0].x,src:weak[0].src,score:weak[0].score}}
 var f=dailyPick(pool,day,'onemin');return f?{x:f,src:'fallback',score:0}:null;
}
/* প্রতিশোধ: সবচেয়ে বেশি আটকে থাকা প্রশ্ন আগে (stage কম, due পেরিয়ে গেছে বেশি) */
function revengePick(book,nr,today,limit){
 var ids={},out=[];
 Object.keys(book||{}).forEach(function(id){ids[id]=1;var e=book[id]||{};out.push({id:id,score:(3-(e.stage|0))*10+Math.max(0,today-(e.due||today))})});
 Object.keys(nr||{}).forEach(function(id){if(!ids[id])out.push({id:id,score:5})});
 return out.sort(function(a,b){return b.score-a.score}).slice(0,limit||10).map(function(x){return x.id});
}
if(typeof document==='undefined'){if(typeof module!=='undefined'&&module.exports)module.exports={dayNum:dayNum,hash:hash,dailyPuzzle:dailyPuzzle,dailyPick:dailyPick,revengePick:revengePick,weakWrittenPick:weakWrittenPick};return}
function bn(n){return String(n).replace(/\d/g,function(d){return '০১২৩৪৫৬৭৮৯'[+d]})}
function esc(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function strip(x){var d=document.createElement('div');d.innerHTML=String(x||'');return d.textContent||''}
function jget(k,fb){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?fb:v}catch(e){return fb}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function en(){return typeof LANG!=='undefined'&&LANG==='en'}
function markStreak(){var today=dayNum(),s=jget('itqa_streak',null);if(!s||!Array.isArray(s.days))s={days:[],best:0};
 if(s.days.indexOf(today)<0){s.days.push(today);s.days=s.days.filter(function(d){return d>today-90}).sort(function(a,b){return a-b});
  var n=0,d=today;while(s.days.indexOf(d)>=0){n++;d--}if(n>(s.best|0))s.best=n;jset('itqa_streak',s)}
 var a=jget('itqa_activity',null);if(!a||a.day!==today)a={day:today,count:0};a.count++;jset('itqa_activity',a)}
var ov=null,timer=null;
function close(){if(timer){clearInterval(timer);timer=null}if(ov){ov.remove();ov=null}}
function open(title,html){
 close();ov=document.createElement('div');
 ov.style.cssText='position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:18px 10px';
 ov.innerHTML='<div style="background:var(--card,#fff);color:var(--fg,#111);border-radius:16px;max-width:620px;width:100%;padding:18px">'+
 '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">'+esc(title)+'</b>'+
 '<button type="button" id="dfX" style="border:none;background:none;font-size:20px;cursor:pointer;color:inherit">✕</button></div>'+
 '<div id="dfBody" style="margin-top:10px;line-height:1.65">'+html+'</div></div>';
 document.body.appendChild(ov);
 ov.querySelector('#dfX').onclick=close;
 ov.onclick=function(e){if(e.target===ov)close()};
 return ov.querySelector('#dfBody');
}
function optBtns(opts,attr){return opts.map(function(o,i){return '<button type="button" data-'+attr+'="'+i+'" style="display:block;width:100%;text-align:left;margin:7px 0;padding:11px 13px;border:1.5px solid var(--border,#ccc);border-radius:12px;background:var(--bg,#fff);color:inherit;cursor:pointer;font-size:15px">'+esc(o)+'</button>'}).join('')}
/* 🧩 দিনের পাজল */
function openPuzzle(){
 var today=dayNum(),s=jget('itqa_dailypuzzle',{points:0}),p=dailyPuzzle(today),done=s.day===today;
 var body=open(en()?'🧩 Daily Puzzle':'🧩 দিনের পাজল',
  '<div style="color:var(--mut,#666);font-size:13px">'+esc(p.tag)+' · '+(en()?'same puzzle for everyone today · correct +15 points':'আজ সবার একই পাজল · সঠিক হলে +১৫ point')+' · ⭐ '+bn(+s.points||0)+'</div>'+
  '<p><b>'+esc(p.title)+'</b></p>'+optBtns(p.opts,'pz')+'<div id="dfMsg"></div>');
 body.querySelectorAll('[data-pz]').forEach(function(b){b.onclick=function(){
  if(done)return;done=true;var pick=+b.getAttribute('data-pz'),ok=pick===p.ans;
  s.day=today;s.correct=ok;if(ok)s.points=(+s.points||0)+15;jset('itqa_dailypuzzle',s);markStreak();
  body.querySelectorAll('[data-pz]').forEach(function(x,i){x.disabled=true;
   if(i===p.ans)x.style.borderColor='#16a34a';if(i===pick&&!ok)x.style.borderColor='#dc2626'});
  body.querySelector('#dfMsg').innerHTML='<p>'+(ok?(en()?'🎉 Correct! +15 points.':'🎉 সঠিক! +১৫ point।'):(en()?'❌ Not quite.':'❌ হলো না।'))+' '+esc(p.exp)+'</p>';
  inject();
 }});
 if(done)body.querySelector('#dfMsg').innerHTML='<p>'+(en()?'Already played today. New puzzle tomorrow.':'আজকেরটা দেওয়া হয়েছে। কাল নতুন পাজল।')+' '+esc(p.exp)+'</p>';
}
/* 📚 এক মিনিটের পড়া */
function openRead(){
 var today=dayNum(),s=jget('itqa_onemin',{points:0}),pool=(typeof DB!=='undefined'&&Array.isArray(DB)?DB:[]).filter(function(x){return x&&x.q&&x.a});
 var marks=jget('itqa',{}),weakCh={},nr=jget('itqa_nr',{}),book=jget('itqa_mistakebook',{});
 (typeof MCQ_DB!=='undefined'&&Array.isArray(MCQ_DB)?MCQ_DB:[]).forEach(function(q){if(nr[q.id]||book[q.id])weakCh[q.chapter]=1});
 var pick=weakWrittenPick(pool,marks,weakCh,today),x=pick&&pick.x,done=s.day===today;
 var srcLabel=!pick?'':pick.src==='revision'?(en()?'🔁 from your revision-marked questions':'🔁 আপনার revision-mark করা প্রশ্ন থেকে')
  :pick.src==='star'?(en()?'⭐ from your starred questions':'⭐ আপনার star দেওয়া প্রশ্ন থেকে')
  :pick.src==='weak-topic'?(en()?'🎯 from your weak topic':'🎯 আপনার দুর্বল topic থেকে')
  :pick.src==='slow'?(en()?'⏱ a question that took you long':'⏱ যে প্রশ্নে আপনার বেশি সময় লেগেছিল')
  :(en()?'no weak/revision marks yet — today\'s pick':'এখনো weak/revision mark নেই — আজকের বাছাই');
 if(!x){open('📚 এক মিনিটের পড়া','<p>'+(en()?'Questions are still loading — try again in a moment.':'প্রশ্ন লোড হচ্ছে — একটু পরে আবার চেষ্টা করুন।')+'</p>');return}
 var ans=strip(x.a).trim();if(ans.length>900)ans=ans.slice(0,900)+'…';
 var body=open(en()?'📚 One-minute Read':'📚 এক মিনিটের পড়া',
  '<div style="color:var(--mut,#666);font-size:13px">'+esc(x.chapter||'')+' · '+esc(srcLabel)+' · '+(en()?'read for 1 minute, streak saved':'১ মিনিট পড়লেই আজকের streak বাঁচবে')+'</div>'+
  '<p><b>'+esc(strip(x.q))+'</b></p><p>'+esc(ans)+'</p>'+
  '<div style="height:8px;background:var(--border,#ddd);border-radius:99px;overflow:hidden"><div id="dfBar" style="height:100%;width:0;background:#16a34a;transition:width 1s linear"></div></div>'+
  '<p id="dfMsg">'+(done?(en()?'✅ Done today — streak saved.':'✅ আজকের পড়া শেষ — streak বেঁচে গেছে।'):(en()?'Reading…':'পড়ুন…'))+'</p>');
 if(done)return;
 var sec=0;timer=setInterval(function(){sec++;
  var bar=body.querySelector('#dfBar');if(bar)bar.style.width=Math.min(100,sec/60*100)+'%';
  if(sec>=60){clearInterval(timer);timer=null;s.day=today;s.points=(+s.points||0)+5;jset('itqa_onemin',s);markStreak();
   var m=body.querySelector('#dfMsg');if(m)m.textContent=en()?'✅ One minute done! +5 points, streak saved.':'✅ এক মিনিট শেষ! +৫ point, streak বেঁচে গেছে।';inject()}
 },1000);
}
/* 🔁 প্রতিশোধ পরীক্ষা */
function openRevenge(){
 var today=dayNum(),week=Math.floor(today/7),s=jget('itqa_revenge',{points:0});
 var book=jget('itqa_mistakebook',{}),nr=jget('itqa_nr',{});
 var mcqs=(typeof MCQ_DB!=='undefined'&&Array.isArray(MCQ_DB)?MCQ_DB:[]);
 var ids=revengePick(book,nr,today,10).filter(function(id){return mcqs.some(function(x){return x.id===id&&x.opts&&x.opts.length>1})});
 if(!ids.length){open('🔁 প্রতিশোধ পরীক্ষা','<p>'+(en()?'No missed questions yet — answer some MCQs first, wrong ones will gather here for weekly revenge.':'এখনো ভুল প্রশ্ন জমেনি — আগে কিছু MCQ উত্তর দিন, ভুলগুলো এখানে জমে সাপ্তাহিক প্রতিশোধ হবে।')+'</p>');return}
 var idx=0,score=0;
 function step(){
  if(idx>=ids.length){s.week=week;s.score=score;s.total=ids.length;s.points=(+s.points||0)+score*5;jset('itqa_revenge',s);markStreak();
   open(en()?'🔁 Revenge Test':'🔁 প্রতিশোধ পরীক্ষা','<p style="font-size:18px"><b>'+bn(score)+'/'+bn(ids.length)+'</b> '+(en()?'correct — +'+bn(score*5)+' points.':'সঠিক — +'+bn(score*5)+' point।')+'</p><p>'+(score===ids.length?(en()?'🎉 Full revenge! Those questions are yours now.':'🎉 পুরো প্রতিশোধ! এই প্রশ্নগুলো এখন আপনার।'):(en()?'The rest stay in the Mistake Book for another round.':'বাকিগুলো ভুলের খাতায় থাকবে, আবার সুযোগ আসবে।'))+'</p>');inject();return}
  var x=mcqs.filter(function(q){return q.id===ids[idx]})[0];
  var body=open(en()?'🔁 Revenge Test':'🔁 প্রতিশোধ পরীক্ষা',
   '<div style="color:var(--mut,#666);font-size:13px">'+(en()?'Question ':'প্রশ্ন ')+bn(idx+1)+'/'+bn(ids.length)+' · '+(en()?'your most-missed questions':'সবচেয়ে বেশি ভুল করা প্রশ্ন')+'</div>'+
   '<p><b>'+esc(strip(x.q))+'</b></p>'+optBtns(x.opts,'rv')+'<div id="dfMsg"></div>');
  body.querySelectorAll('[data-rv]').forEach(function(b){b.onclick=function(){
   var pick=+b.getAttribute('data-rv'),ok=pick===x.ans;if(ok)score++;
   body.querySelectorAll('[data-rv]').forEach(function(y,i){y.disabled=true;if(i===x.ans)y.style.borderColor='#16a34a';if(i===pick&&!ok)y.style.borderColor='#dc2626'});
   body.querySelector('#dfMsg').innerHTML='<p>'+(ok?'🎉 '+(en()?'Correct!':'সঠিক!'):'❌ '+(en()?'Wrong again.':'আবার ভুল।'))+'</p>'+
    '<button type="button" id="dfNext" style="padding:9px 18px;border:none;border-radius:99px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer">'+(idx+1>=ids.length?(en()?'Result':'ফলাফল'):(en()?'Next →':'পরেরটা →'))+'</button>';
   body.querySelector('#dfNext').onclick=function(){idx++;step()};
  }});
 }
 step();
}
function cardBtn(label,fn){var b=document.createElement('button');b.type='button';b.textContent=label;
 b.style.cssText='border:1px solid var(--border);background:var(--card);color:var(--fg);border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap';
 b.onclick=fn;return b}
function inject(){
 /* 🧩 দিনের পাজল → Logic Puzzle module-এর ভিতরে */
 var lp=document.querySelector('#lpRoot .lp-in');
 if(lp&&!document.getElementById('dfPuzzleCard')){
  var pc=document.createElement('div');pc.id='dfPuzzleCard';
  pc.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px;padding:10px 12px;border:1.5px solid var(--border);border-radius:14px;background:var(--card)';
  var top=lp.querySelector('.lp-top');
  if(top&&top.nextSibling)lp.insertBefore(pc,top.nextSibling);else lp.insertBefore(pc,lp.firstChild);
 }
 var pc2=document.getElementById('dfPuzzleCard');
 if(pc2){var today=dayNum(),pz=jget('itqa_dailypuzzle',{points:0});
  pc2.innerHTML='<b>🧩 '+(en()?'Daily Puzzle':'দিনের পাজল')+'</b><span style="color:var(--mut);font-size:12.5px">'+
   (pz.day===today?(en()?'done today':'আজ দেওয়া হয়েছে'):(en()?'same for everyone · +15':'সবার একই · +১৫ point'))+'</span>';
  pc2.appendChild(cardBtn('🧩 '+(en()?'Play':'খেলুন'),openPuzzle));
 }
 /* 📚 এক মিনিটের পড়া → Study Plan-এর ভিতরে */
 var plan=document.getElementById('planRoot');
 if(plan&&!document.getElementById('dfReadCard')){
  var rc0=document.createElement('div');rc0.id='dfReadCard';
  rc0.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px;padding:10px 12px;border:1.5px solid var(--border);border-radius:14px;background:var(--card)';
  plan.insertBefore(rc0,plan.firstChild);
 }
 var rc3=document.getElementById('dfReadCard');
 if(rc3){var today2=dayNum(),om=jget('itqa_onemin',{points:0});
  rc3.innerHTML='<b>📚 '+(en()?'One-minute Read':'এক মিনিটের পড়া')+'</b><span style="color:var(--mut);font-size:12.5px">'+
   (om.day===today2?(en()?'done · streak saved':'শেষ · streak বেঁচেছে'):(en()?'save today\'s streak':'আজকের streak বাঁচান'))+'</span>';
  rc3.appendChild(cardBtn('📚 '+(en()?'Read':'পড়ুন'),openRead));
 }
 var anchor2=document.getElementById('intBookCard')||document.getElementById('wrBar')||document.getElementById('nrBar');
 if(anchor2&&!document.getElementById('dfRevengeCard')){
  var rc=document.createElement('div');rc.id='dfRevengeCard';
  rc.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px;padding:10px 12px;border:1.5px solid var(--border);border-radius:14px;background:var(--card)';
  anchor2.parentNode.insertBefore(rc,anchor2.nextSibling);
 }
 var rc2=document.getElementById('dfRevengeCard');
 if(rc2){var week=Math.floor(dayNum()/7),rv=jget('itqa_revenge',{points:0});
  rc2.innerHTML='<b>🔁 '+(en()?'Revenge Test':'প্রতিশোধ পরীক্ষা')+'</b><span style="color:var(--mut);font-size:12.5px">'+
   (rv.week===week?(en()?'this week: ':'এই সপ্তাহে: ')+bn(rv.score||0)+'/'+bn(rv.total||0):(en()?'weekly test of your most-missed questions':'সপ্তাহে একবার সবচেয়ে বেশি ভুল করা প্রশ্নের পরীক্ষা'))+'</span>';
  rc2.appendChild(cardBtn('🔁 '+(en()?'Start':'শুরু করুন'),openRevenge));
 }
}
setInterval(inject,1600);setTimeout(inject,900);
window.DailyFeatures={openPuzzle:openPuzzle,openRead:openRead,openRevenge:openRevenge};
})();
