(function(){
'use strict';
var KT='itqa_sa_tokens',KR='itqa_sa_reports',KA='itqa_sa_active',KC='itqa_sa_cfg';
var DAY=864e5,TOKEN_DAYS=15,REPORT_DAYS=30,MAXREV=2,MAXEX=2,NMIN=20,NMAX=50;
var LV=[
 {name:'সহজ',sec:30,pen:.25,pass:50,mix:[80,15,5],c:'var(--ok)',hex:'#16a34a'},
 {name:'মাঝারি',sec:25,pen:.5,pass:60,mix:[20,70,10],c:'var(--star)',hex:'#d97706'},
 {name:'কঠিন',sec:15,pen:.75,pass:70,mix:[10,20,70],c:'var(--bad)',hex:'#ef4444'}];
var LNAME=['সহজ','মাঝারি','কঠিন'];
var $=function(id){return document.getElementById(id)};
var root=$('saRoot');
var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var BD='০১২৩৪৫৬৭৮৯';
var nb=function(v){return String(v).replace(/\d/g,function(d){return BD[d]})};
var fn=function(v){var r=Math.round(v*100)/100;return nb(String(r).replace('-','−'))};
var ft=function(s){s=Math.max(0,Math.round(s));var m=Math.floor(s/60),x=s%60;return nb((m<10?'0':'')+m+':'+(x<10?'0':'')+x)};
var jget=function(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
var jset=function(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
var DBQ=function(){return typeof MCQ_DB!=='undefined'?MCQ_DB:[]};
var LET=['A','B','C','D','E','F'];

/* ---------- storage ---------- */
function getTokens(){var n=Date.now();return jget(KT,[]).filter(function(t){return t.exp>n})}
function getReports(){var n=Date.now();return jget(KR,[]).filter(function(r){return r.exp>n}).sort(function(a,b){return b.ts-a.ts}).slice(0,10)}
function purge(){jset(KT,getTokens());jset(KR,getReports())}
function tokUsable(t,exId){return t.exp>Date.now()&&t.rev<MAXREV&&(t.exams.indexOf(exId)>=0||t.exams.length<MAXEX)}
function tokLive(t){return t.rev<MAXREV&&t.exams.length<MAXEX}
function daysLeft(ts){return Math.max(1,Math.ceil((ts-Date.now())/DAY))}

/* ---------- maths ---------- */
function split(N,mix){var raw=mix.map(function(p){return N*p/100}),fl=raw.map(Math.floor),rem=N-fl.reduce(function(a,b){return a+b},0);
 raw.map(function(r,i){return[r-fl[i],i]}).sort(function(a,b){return b[0]-a[0]}).slice(0,rem).forEach(function(o){fl[o[1]]++});return fl}
function calc(lv,N){var L=LV[lv],pass=N*L.pass/100;return{dist:split(N,L.mix),sec:N*L.sec,total:N,pass:pass,need:Math.ceil((pass+L.pen*N)/(1+L.pen)-1e-9),min:-L.pen*N}}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function chapters(){var m={},WK=wkInfo();DBQ().forEach(function(x){if(x.d<0||x.d>2)return;var o=m[x.ch]||(m[x.ch]={ch:x.ch,name:x.chapter,c:[0,0,0]});if(!WK.ids[x.id])o.c[x.d]++});
 return Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return a.ch-b.ch})}
function poolBy(chs){var by=[[],[],[]],WK=wkInfo();DBQ().forEach(function(x){if(!WK.ids[x.id]&&chs.indexOf(x.ch)>=0&&x.d>=0&&x.d<=2&&x.opts&&x.opts.length>1)by[x.d].push(x)});return by}
function pickSet(by,N,lv){var want=split(N,LV[lv].mix),short=0,i,order=[0,1,2].sort(function(a,b){return Math.abs(a-lv)-Math.abs(b-lv)});
 for(i=0;i<3;i++)if(want[i]>by[i].length){short+=want[i]-by[i].length;want[i]=by[i].length}
 order.forEach(function(j){var room=by[j].length-want[j],g=Math.min(room,short);if(g>0){want[j]+=g;short-=g}});
 var out=[];for(i=0;i<3;i++)out=out.concat(shuffle(by[i]).slice(0,want[i]));
 return shuffle(out).map(function(x){var ord=shuffle(x.opts.map(function(_,k){return k}));
  return{id:x.id,ch:x.ch,chapter:x.chapter,d:x.d,q:x.q,opts:ord.map(function(k){return x.opts[k]}),ans:ord.indexOf(x.ans),exp:x.exp||'',pick:null,revs:0,ban:[]}})}


/* ---------- Weak questions (= MCQ portal Next Read list; active only while Next Read tracking is ON) ---------- */
function wkInfo(){var on=false,m={};try{on=localStorage.getItem('itqa_nr_on')==='1';m=JSON.parse(localStorage.getItem('itqa_nr')||'{}')||{}}catch(e){on=false;m={}}
 var by=[[],[],[]],ids={};if(on)DBQ().forEach(function(x){if(m[x.id]&&x.d>=0&&x.d<=2&&x.opts&&x.opts.length>1){by[x.d].push(x);ids[x.id]=1}});
 return{on:on,by:by,ids:ids,total:by[0].length+by[1].length+by[2].length}}
function wmode(){var W=wkInfo();return(W.on&&W.total>0&&cfg.wk)?(cfg.wm==='mix'?'mix':'only'):''}
function plan(N,by){var mode=wmode(),Wt=wkInfo().total,Ot=by[0].length+by[1].length+by[2].length,nW=0,nO=N;
 if(mode){nW=Math.min(mode==='only'?N:Math.ceil(N/2),Wt);nO=N-nW;if(nO>Ot){nO=Ot;nW=Math.min(Wt,N-nO)}}
 return{mode:mode,Wt:Wt,Ot:Ot,nW:nW,nO:nO,cap:Ot+(mode?Wt:0)}}
function compose(by,pl,lv){var w=pl.nW?pickSet(wkInfo().by,pl.nW,lv):[],o=pl.nO?pickSet(by,pl.nO,lv):[];w.forEach(function(x){x.wk=1});return shuffle(w.concat(o))}
function wkBlock(){var W=wkInfo(),dis=!W.on||!W.total,chk=!dis&&!!cfg.wk,m=cfg.wm==='mix'?'mix':'only';
 return'<div class="sa-wk'+(dis?' dis':'')+'" id="saWk"><label class="sa-ch sa-wkrow"><input type="checkbox" data-wk="on"'+(chk?' checked':'')+(dis?' disabled':'')+'><span>⚠️ Weak questions</span><em>'+nb(W.total)+'টি</em></label>'+
 '<div class="sa-wkm" id="saWkM"'+(chk?'':' hidden')+'><label><input type="radio" name="sawk" data-wk="mode" value="only"'+(m==='only'?' checked':'')+'><span>শুধু Weak questions দিয়ে পরীক্ষা</span></label><label><input type="radio" name="sawk" data-wk="mode" value="mix"'+(m==='mix'?' checked':'')+'><span>অন্য প্রশ্নের সাথে ১:১ মিক্স</span></label></div>'+
 '<div class="sa-hint" style="margin-top:6px">'+(!W.on?'MCQ পোর্টালে Next Read ট্র্যাকিং বন্ধ আছে, তাই Weak questions নেই।':(!W.total?'Next Read-এ এখনো কোনো প্রশ্ন নেই।':'MCQ পোর্টালের Next Read-এর প্রশ্নগুলো। এটি বেছে না নিলে এই প্রশ্নগুলো পরীক্ষায় আসবে না। Weak কম পড়লে বাকি প্রশ্ন অন্য প্রশ্ন দিয়ে পূরণ হবে।'))+'</div></div>'}
/* ---------- state ---------- */
var cfg=jget(KC,{n:20,lv:0,chs:null});
var V={view:'new',rep:null,flt:'all',fromHist:false},ACT=jget(KA,null),tick=null,ready=false;
function saveCfg(){jset(KC,cfg)}
function saveAct(){if(ACT)jset(KA,ACT);else try{localStorage.removeItem(KA)}catch(e){}}

/* ---------- shell ---------- */
function toast(m){var t=document.createElement('div');t.className='sa-toast';t.textContent=m;root.appendChild(t);setTimeout(function(){t.remove()},2800)}
function modal(msg,yes,no,cb){var m=document.createElement('div');m.className='sa-md';m.innerHTML='<div><p>'+esc(msg)+'</p><div class="sa-row" style="justify-content:flex-end"><button class="sa-b o" data-m="0">'+esc(no)+'</button><button class="sa-b" data-m="1">'+esc(yes)+'</button></div></div>';
 m.onclick=function(e){var b=e.target.closest('[data-m]');if(!b)return;m.remove();if(b.dataset.m==='1')cb()};root.appendChild(m)}
function buildShell(){root.innerHTML='<div class="sa-top"><div class="in" id="saTopIn"></div><div class="sa-tabs" id="saTabs"></div></div><div class="sa-wrap" id="saBody"></div>'}
function topNormal(){
 $('saTopIn').innerHTML='<h2>🎯 Self Assessment</h2><button class="sa-b o sm" data-sa="guide">❓ গাইড</button><button class="sa-b o sm" data-sa="close">✕ বন্ধ করুন</button>';
 var nt=getTokens().filter(tokLive).length,nr=getReports().length;
 $('saTabs').style.display='';
 $('saTabs').innerHTML=[['day','🗓 দৈনিক পরীক্ষা'],['new','📝 নতুন পরীক্ষা'],['tok','🛡 লাইফ টোকেন ('+nb(nt)+')'],['rep','📋 রিপোর্ট ('+nb(nr)+')']].map(function(t){return'<button class="sa-tab'+(V.view===t[0]?' on':'')+'" data-sa="tab" data-t="'+t[0]+'">'+t[1]+'</button>'}).join('')}
function topExam(){
 $('saTabs').style.display='none';
 $('saTopIn').innerHTML='<div class="sa-tm" id="saTm">--:--</div><div class="sa-prog" id="saProg"></div><button class="sa-b" data-sa="fin">শেষ করুন</button>'}
function render(){
 if(!ready)return;
 var v=V.view;
 if(v==='exam'){topExam();viewExam()}
 else{topNormal();if(v==='day')viewDay();else if(v==='new')viewNew();else if(v==='tok')viewTok();else if(v==='rep')viewRep();else if(v==='res')viewRes()}
 $('saBody').scrollTop=0;root.scrollTop=0}

/* ---------- setup view ---------- */
function viewNew(){
 var chs=chapters();
 if(!cfg.chs)cfg.chs=chs.map(function(c){return c.ch});
 cfg.chs=cfg.chs.filter(function(c){return chs.some(function(o){return o.ch===c})});
 cfg.n=Math.min(NMAX,Math.max(NMIN,+cfg.n||NMIN));if(!(cfg.lv>=0&&cfg.lv<3))cfg.lv=0;
 $('saBody').innerHTML=
 '<div class="sa-card"><h3>১. প্রশ্ন সংখ্যা</h3><div class="sa-nrow"><button class="sa-b o sm" data-sa="nm">−</button><input type="range" id="saN" min="'+NMIN+'" max="'+NMAX+'" value="'+cfg.n+'"><button class="sa-b o sm" data-sa="np">+</button><b id="saNv"></b></div><div class="sa-hint">সর্বনিম্ন '+nb(NMIN)+'টি, সর্বোচ্চ '+nb(NMAX)+'টি প্রশ্ন।</div></div>'+
 '<div class="sa-card"><h3>২. অধ্যায় বেছে নিন</h3><div class="sa-row"><button class="sa-b o sm" data-sa="chall">সব নির্বাচন</button><button class="sa-b o sm" data-sa="chnone">সব বাদ</button></div>'+wkBlock()+'<div class="sa-chs" id="saChs">'+
 chs.map(function(c){return'<label class="sa-ch"><input type="checkbox" data-ch="'+c.ch+'"'+(cfg.chs.indexOf(c.ch)>=0?' checked':'')+'><span>'+nb(c.ch)+'. '+esc(c.name)+'</span><em>'+nb(c.c[0]+c.c[1]+c.c[2])+'টি</em></label>'}).join('')+
 '</div><div class="sa-hint" id="saPool"></div></div>'+
 '<div class="sa-card"><h3>৩. কঠিনতার স্তর</h3><div class="sa-hint" style="margin:-4px 0 10px">প্রতিটি স্তরে আপনার নির্বাচিত প্রশ্ন সংখ্যা অনুযায়ী সময় ও মার্কের হিসাব নিচে দেখুন।</div><div class="sa-lvs" id="saCalc"></div></div>'+
 '<button class="sa-b" id="saStart" style="width:100%;padding:14px;font-size:17px" data-sa="start">▶ পরীক্ষা শুরু করুন</button><div class="sa-msg" id="saSMsg"></div>'+
 '<div class="sa-hint" style="margin-top:12px">নিয়ম: একবার উত্তর দাগালে বদলানো যায় না (লাইফ টোকেন ছাড়া)। সময় শেষ হলে পরীক্ষা নিজে থেকেই শেষ হবে। পরীক্ষায় পাস করলে ১টি লাইফ টোকেন পাবেন।</div>';
 refreshSetup()}
function refreshSetup(){
 var N=cfg.n,by=poolBy(cfg.chs),pl=plan(N,by),tot=pl.cap;
 $('saNv').textContent=nb(N);$('saN').value=N;
 $('saPool').innerHTML='নির্বাচিত অধ্যায়ে মোট <b>'+nb(pl.Ot)+'</b>টি প্রশ্ন আছে (সহজ '+nb(by[0].length)+', মাঝারি '+nb(by[1].length)+', কঠিন '+nb(by[2].length)+')।'+(pl.mode?'<br>⚠️ এই পরীক্ষায়: Weak questions <b>'+nb(pl.nW)+'</b>টি + অন্য প্রশ্ন <b>'+nb(pl.nO)+'</b>টি'+(pl.nW<(pl.mode==='only'?N:Math.ceil(N/2))?' (Weak কম থাকায় বাকিটা অন্য প্রশ্ন দিয়ে পূরণ হবে)':''):'');
 $('saCalc').innerHTML=LV.map(function(L,i){var c=calc(i,N);
  return'<label class="sa-lv'+(cfg.lv===i?' on':'')+'" data-lv="'+i+'" style="--c:'+L.c+'"><div class="hd"><input type="radio" name="salv"'+(cfg.lv===i?' checked':'')+'><b>'+L.name+'</b><span class="tag">পাস '+nb(L.pass)+'%</span></div><div class="sa-kv">'+
  '<div>প্রশ্ন বিন্যাস</div><div>সহজ '+nb(L.mix[0])+'% · মাঝারি '+nb(L.mix[1])+'% · কঠিন '+nb(L.mix[2])+'%<br><b>= '+nb(c.dist[0])+' + '+nb(c.dist[1])+' + '+nb(c.dist[2])+' টি</b></div>'+
  '<div>সময়</div><div>প্রতি প্রশ্নে '+nb(L.sec)+' সেকেন্ড<br><span class="big">মোট '+ft(c.sec)+' মিনিট</span> ('+nb(N)+' × '+nb(L.sec)+')</div>'+
  '<div>মার্কিং</div><div>সঠিক +১ · ভুল −'+fn(L.pen)+' · উত্তর না দিলে ০</div>'+
  '<div>মোট মার্ক</div><div class="big">'+nb(c.total)+'</div>'+
  '<div>পাস মার্ক</div><div class="big">'+fn(c.pass)+' ('+nb(L.pass)+'%)</div>'+
  '<div>পাসের জন্য</div><div>সব প্রশ্নের উত্তর দিলে কমপক্ষে <b>'+nb(c.need)+'টি</b> সঠিক লাগবে</div>'+
  '<div>সবচেয়ে খারাপ</div><div>সব ভুল হলে '+fn(c.min)+' মার্ক</div></div></label>'}).join('');
 var msg='',ok=true;
 if(!cfg.chs.length&&!(pl.mode==='only'&&pl.Wt>=N)){ok=false;msg='কমপক্ষে একটি অধ্যায় বেছে নিন।'}
 else if(tot<NMIN){ok=false;msg='এই অধ্যায়গুলোতে মাত্র '+nb(tot)+'টি প্রশ্ন আছে; পরীক্ষার জন্য কমপক্ষে '+nb(NMIN)+'টি লাগবে। আরও অধ্যায় যোগ করুন।'}
 else if(tot<N){ok=false;msg='এই অধ্যায়গুলোতে মাত্র '+nb(tot)+'টি প্রশ্ন আছে। প্রশ্ন সংখ্যা কমান (সর্বোচ্চ '+nb(tot)+') অথবা আরও অধ্যায় যোগ করুন।'}
 else{var sh=pickShort(by,pl.nO,cfg.lv);if(sh)msg='কিছু স্তরে প্রশ্ন কম থাকায় বিন্যাস সামান্য ভিন্ন হতে পারে।'}
 $('saStart').disabled=!ok;var m=$('saSMsg');m.className='sa-msg'+(ok?'':' bad');m.textContent=msg}
function pickShort(by,N,lv){var w=split(N,LV[lv].mix);return w.some(function(x,i){return x>by[i].length})}

/* ---------- exam ---------- */
function startExam(){
 var N=cfg.n,by=poolBy(cfg.chs),pl=plan(N,by),tot=pl.cap;
 if((!cfg.chs.length&&!(pl.mode==='only'&&pl.Wt>=N))||tot<N||N<NMIN)return;
 var items=compose(by,pl,cfg.lv),L=LV[cfg.lv],now=Date.now(),names=chapters().filter(function(c){return cfg.chs.indexOf(c.ch)>=0}).map(function(c){return c.name});
 if(pl.nW)names=['Weak questions'].concat(names);
 ACT={id:'x'+now.toString(36),start:now,deadline:now+N*L.sec*1000,lv:cfg.lv,n:N,sec:L.sec,chs:names,items:items,cur:0};
 saveCfg();saveAct();V.view='exam';render();startTick()}
function startTick(){clearInterval(tick);tick=setInterval(onTick,250);onTick()}
function onTick(){
 if(!ACT){clearInterval(tick);return}
 var left=ACT.deadline-Date.now();
 var tm=$('saTm');if(tm){tm.textContent=ft(left/1000);tm.className='sa-tm'+(left<=60000?' low':'')}
 if(left<=0){finish(true)}}
function viewExam(){
 $('saBody').innerHTML='<div id="saQ"></div><div class="sa-card"><h3 style="font-size:14px">প্রশ্ন তালিকা</h3><div class="sa-pal" id="saPal"></div></div>';
 renderQ()}
function curTok(){if(ACT.daily)return null;var t=getTokens().filter(function(t){return tokUsable(t,ACT.id)}).sort(function(a,b){return a.exp-b.exp});return t[0]||null}
function renderQ(){
 var it=ACT.items[ACT.cur],L=LV[it.d],answered=ACT.items.filter(function(x){return x.pick!=null}).length;
 var prog=$('saProg');if(prog)prog.textContent='উত্তর দেওয়া: '+nb(answered)+'/'+nb(ACT.n);
 var locked=it.pick!=null,wrong=locked&&it.pick!==it.ans,tk=wrong?curTok():null;
 var h='<div class="sa-card"><div class="sa-qn"><b>প্রশ্ন '+nb(ACT.cur+1)+'/'+nb(ACT.n)+'</b><span class="sa-pill" style="--c:'+L.c+'">'+LNAME[it.d]+'</span><span>অধ্যায় '+nb(it.ch)+'</span></div><div class="sa-q">'+esc(it.q)+'</div>';
 h+=it.opts.map(function(o,i){var c='sa-opt';if(it.ban.indexOf(i)>=0)c+=' ban';else if(locked){c+=' lock'+(it.pick===i?' sel':'')}
  return'<button class="'+c+'" data-sa="pick" data-i="'+i+'"'+((locked||it.ban.indexOf(i)>=0)?' aria-disabled="true"':'')+'><span class="l">'+LET[i]+'</span><span class="t">'+esc(o)+'</span></button>'}).join('');
 if(locked)h+='<div class="sa-locknote">🔒 উত্তর লক হয়েছে। এটি আর বদলানো যাবে না।</div>';
 if(tk)h+='<div class="sa-warn">⚠️ এই উত্তরটি <b>ভুল</b>। লাইফ টোকেন দিয়ে এটি ফিরিয়ে নিয়ে আবার উত্তর দিতে পারবেন।<div style="margin-top:8px"><button class="sa-b sm" data-sa="rev">🛡 লাইফ টোকেন ব্যবহার করুন (টোকেনে বাকি রিভার্স: '+nb(MAXREV-tk.rev)+')</button></div></div>';
 h+='<div class="sa-nav"><button class="sa-b o" data-sa="prev"'+(ACT.cur===0?' disabled':'')+'>◀ আগের</button><button class="sa-b o" data-sa="next"'+(ACT.cur===ACT.n-1?' disabled':'')+'>পরের ▶</button></div></div>';
 $('saQ').innerHTML=h;
 $('saPal').innerHTML=ACT.items.map(function(x,i){return'<button class="sa-pn'+(x.pick!=null?' an':'')+(i===ACT.cur?' cur':'')+'" data-sa="go" data-i="'+i+'">'+nb(i+1)+'</button>'}).join('')}
function pick(i){
 if(!ACT||Date.now()>=ACT.deadline)return;var it=ACT.items[ACT.cur];
 if(it.pick!=null||it.ban.indexOf(i)>=0)return;it.pick=i;saveAct();renderQ()}
function reverse(){
 var it=ACT.items[ACT.cur];if(it.pick==null||it.pick===it.ans)return;var t=curTok();if(!t){toast('ব্যবহারযোগ্য লাইফ টোকেন নেই');renderQ();return}
 var all=jget(KT,[]),k=all.findIndex(function(x){return x.id===t.id});if(k<0)return;
 all[k].rev++;if(all[k].exams.indexOf(ACT.id)<0)all[k].exams.push(ACT.id);jset(KT,all);
 it.ban.push(it.pick);it.pick=null;it.revs++;ACT.tr=(ACT.tr||0)+1;saveAct();renderQ();toast('🛡 ভুল উত্তর ফিরিয়ে নেওয়া হয়েছে। আবার উত্তর দিন।')}

function finish(auto){
 if(!ACT)return;clearInterval(tick);
 var A=ACT,L=LV[A.lv],now=Date.now(),end=Math.min(now,A.deadline),score=0,right=0,wrong=0,per=[0,1,2].map(function(){return{n:0,r:0,w:0,s:0,pos:0,neg:0}});
 A.items.forEach(function(x){var p=per[x.d];p.n++;if(x.pick==null){p.s++;return}if(x.pick===x.ans){p.r++;p.pos+=1;right++}else{p.w++;p.neg+=L.pen;wrong++}});
 per.forEach(function(p){score+=p.pos-p.neg});
 var total=A.n,pass=total*L.pass/100,passed=score>=pass-1e-9;
 var R={id:'r'+A.id.slice(1),ts:A.start,end:end,exp:now+REPORT_DAYS*DAY,lv:A.lv,n:A.n,chs:A.chs,sec:A.sec,allot:A.n*A.sec,used:Math.round((end-A.start)/1000),auto:!!auto&&end>=A.deadline,
  score:score,total:total,passMark:pass,passed:passed,pen:L.pen,right:right,wrong:wrong,answered:right+wrong,skipped:A.n-right-wrong,per:per,tr:A.tr||0,wk:A.items.filter(function(x){return x.wk}).length,tok:false,
  items:A.items.map(function(x){return{q:x.q,opts:x.opts,ans:x.ans,pick:x.pick,exp:x.exp,d:x.d,ch:x.ch,tags:x.tags||[],revs:x.revs,wk:x.wk||0}})};
 if(A.daily){R.tok=false;dDone(A,R)}
 else{
 if(passed){var ts=jget(KT,[]).filter(function(t){return t.exp>now});ts.push({id:'t'+now.toString(36)+Math.floor(Math.random()*1e3),t:now,exp:now+TOKEN_DAYS*DAY,rev:0,exams:[]});jset(KT,ts);R.tok=true}
 var rs=getReports();rs.push(R);rs.sort(function(a,b){return b.ts-a.ts});if(rs.length>10)rs=rs.slice(0,10);   /* সর্বোচ্চ ১০টি রিপোর্ট; নতুন এলে সবচেয়ে পুরনোটা বাদ */
 while(rs.length&&!jset(KR,rs))rs.sort(function(a,b){return b.ts-a.ts}).pop();}
 ACT=null;saveAct();
 V.rep=R;V.flt='all';V.fromHist=false;V.view='res';
 if(!root.hidden)render();else toast('একটি পরীক্ষা সময় শেষে স্বয়ংক্রিয়ভাবে জমা হয়েছে। রিপোর্ট দেখুন।')}
function guardExpired(){if(ACT&&Date.now()>=ACT.deadline){finish(true);return true}return false}

/* ---------- result ---------- */
function resHTML(R){
 var L=LV[R.lv],bar=function(n,c){return n?'<i style="width:'+(n/R.n*100)+'%;background:'+c+'"></i>':''};
 var rows=R.per.map(function(p,i){return'<tr><td>'+LNAME[i]+'</td><td>'+nb(p.n)+'</td><td>'+nb(p.r)+'</td><td>'+nb(p.w)+'</td><td>'+nb(p.s)+'</td><td>+'+fn(p.pos)+'</td><td>−'+fn(p.neg)+'</td><td><b>'+fn(p.pos-p.neg)+'</b></td></tr>'}).join('');
 var h='<div class="sa-card"><div class="sa-score"><div class="n" style="color:'+(R.passed?'var(--ok)':'var(--bad)')+'">'+fn(R.score)+' <small>/ '+nb(R.total)+'</small></div><span class="sa-badge '+(R.passed?'p':'f')+'">'+(R.passed?'✅ উত্তীর্ণ (PASS)':'❌ অনুত্তীর্ণ (FAIL)')+'</span>'+
 '<div class="sa-hint">'+L.name+' স্তর · পাস মার্ক '+fn(R.passMark)+' ('+nb(L.pass)+'%) · '+new Date(R.ts).toLocaleString('bn-BD',{dateStyle:'medium',timeStyle:'short'})+'</div></div>'+
 '<div class="sa-grid">'+[['⏱ সময় লেগেছে',ft(R.used)+(R.auto?' (সময় শেষ)':'')],['⌛ মোট সময়',ft(R.allot)],['✅ সঠিক',nb(R.right)],['❌ ভুল',nb(R.wrong)],['✍️ উত্তর দেওয়া',nb(R.answered)],['⏭ উত্তর দেওয়া হয়নি',nb(R.skipped)]].map(function(s){return'<div class="sa-st"><b>'+s[1]+'</b><span>'+s[0]+'</span></div>'}).join('')+'</div>'+
 '<div class="sa-bar">'+bar(R.right,'var(--ok)')+bar(R.wrong,'var(--bad)')+bar(R.skipped,'var(--mut)')+'</div><div class="sa-leg"><span><i style="background:var(--ok)"></i>সঠিক</span><span><i style="background:var(--bad)"></i>ভুল</span><span><i style="background:var(--mut)"></i>উত্তর দেওয়া হয়নি</span></div>'+
 (R.wk?'<div class="sa-hint">⚠️ এই পরীক্ষায় '+nb(R.wk)+'টি Weak question ছিল।</div>':'')+
 (R.tr?'<div class="sa-hint">🛡 এই পরীক্ষায় '+nb(R.tr)+'বার লাইফ টোকেন ব্যবহার হয়েছে।</div>':'')+
 (R.tok&&!V.fromHist?'<div class="sa-tok">🎉 অভিনন্দন! পাস করার জন্য আপনি ১টি <b>লাইফ টোকেন</b> পেয়েছেন। এটি '+nb(TOKEN_DAYS)+' দিন পর্যন্ত বৈধ এবং "লাইফ টোকেন" সেকশনে যোগ হয়েছে।</div>':'')+'</div>'+
 '<div class="sa-card"><h3>মার্ক ডিস্ট্রিবিউশন</h3><div class="sa-tw"><table class="sa-tbl"><thead><tr><th>স্তর</th><th>মোট</th><th>সঠিক</th><th>ভুল</th><th>বাদ</th><th>+ মার্ক</th><th>− কাটা</th><th>নেট</th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><td>মোট</td><td>'+nb(R.n)+'</td><td>'+nb(R.right)+'</td><td>'+nb(R.wrong)+'</td><td>'+nb(R.skipped)+'</td><td>+'+fn(R.right)+'</td><td>−'+fn(R.wrong*R.pen)+'</td><td>'+fn(R.score)+'</td></tr></tfoot></table></div></div>'+
 '<div class="sa-card"><h3>রেজাল্ট ডাউনলোড / শেয়ার</h3>'+
  '<div class="sa-hint" style="margin-top:0">📋 <b>শুধু রেজাল্ট সামারি</b> — মোট প্রশ্ন, সঠিক/ভুল/বাদ, অধ্যায় ও টপিক অনুযায়ী ফলাফল (প্রশ্ন ও ব্যাখ্যা ছাড়া)</div><div class="sa-row">'+exBtns('sum')+'</div>'+
  '<div class="sa-hint">📖 <b>ডিটেইল আনসার শিট</b> — রেজাল্টসহ সব প্রশ্ন, সঠিক উত্তর ও ব্যাখ্যা</div><div class="sa-row">'+exBtns('det')+'</div>'+
  '<div class="sa-msg" id="saExMsg"></div></div>'+
 '<div class="sa-card"><h3>সঠিক উত্তর ও ব্যাখ্যা</h3><div class="sa-flt" id="saFlt"></div><div id="saRv"></div></div>'+
 '<div class="sa-row"><button class="sa-b" data-sa="newexam">📝 নতুন পরীক্ষা</button>'+(V.fromHist?'<button class="sa-b o" data-sa="tab" data-t="rep">◀ রিপোর্ট তালিকা</button>':'')+'</div>';
 return h}
function viewRes(){
 var R=V.rep;if(!R){V.view='new';return viewNew()}
 $('saBody').innerHTML=resHTML(R);renderRv()}
function renderRv(){
 var R=V.rep,f=V.flt;
 var cnt={all:R.n,wrong:R.wrong,right:R.right,skip:R.skipped};
 $('saFlt').innerHTML=[['all','সব'],['wrong','ভুল'],['right','সঠিক'],['skip','উত্তর নেই']].map(function(o){return'<button class="sa-tab'+(f===o[0]?' on':'')+'" data-sa="flt" data-f="'+o[0]+'">'+o[1]+' ('+nb(cnt[o[0]])+')</button>'}).join('');
 $('saRv').innerHTML=R.items.map(function(x,i){var st=x.pick==null?'skip':(x.pick===x.ans?'right':'wrong');if(f!=='all'&&f!==st)return'';
  return'<div class="sa-rv '+(st==='right'?'ok':st==='wrong'?'bad':'')+'"><div class="rh"><b>প্রশ্ন '+nb(i+1)+'</b><span class="sa-pill" style="--c:'+LV[x.d].c+'">'+LNAME[x.d]+'</span><span>অধ্যায় '+nb(x.ch)+'</span>'+(x.wk?'<span class="sa-pill" style="--c:var(--star)">⚠️ Weak</span>':'')+'<span>'+(st==='right'?'✅ সঠিক':st==='wrong'?'❌ ভুল':'⏭ উত্তর দেওয়া হয়নি')+'</span></div><div class="rq">'+esc(x.q)+'</div>'+
  x.opts.map(function(o,k){var c=k===x.ans?' ok':(k===x.pick?' bad':'');return'<div class="ro'+c+'"><b>'+LET[k]+'.</b> '+esc(o)+(k===x.ans?' ✓':(k===x.pick?' ✗ (আপনার উত্তর)':''))+'</div>'}).join('')+
  '<div class="sa-hint">সঠিক উত্তর: <b>'+LET[x.ans]+'</b> · আপনার উত্তর: <b>'+(x.pick==null?'—':LET[x.pick])+'</b></div>'+(x.exp?'<div class="rx">💡 <b>ব্যাখ্যা:</b> '+esc(x.exp)+'</div>':'')+'</div>'}).join('')||'<div class="sa-hint">এই ফিল্টারে কোনো প্রশ্ন নেই।</div>'}

/* ---------- tokens & reports ---------- */
function viewTok(){
 var ts=getTokens().sort(function(a,b){return a.exp-b.exp}),live=ts.filter(tokLive);
 var h='<div class="sa-card"><h3>🛡 লাইফ টোকেন</h3><div class="sa-hint" style="margin-top:0">প্রতিটি পরীক্ষা পাস করলে ১টি টোকেন পাবেন। টোকেন দিয়ে ভুল দাগানো উত্তর ফিরিয়ে আবার উত্তর দেওয়া যায়।<br>• একটি টোকেনে সর্বোচ্চ <b>'+nb(MAXREV)+'টি</b> ভুল রিভার্স<br>• একটি টোকেন সর্বোচ্চ <b>'+nb(MAXEX)+'টি</b> পরীক্ষায় ব্যবহারযোগ্য<br>• মেয়াদ <b>'+nb(TOKEN_DAYS)+' দিন</b></div><div class="sa-msg ok"><b>ব্যবহারযোগ্য টোকেন: '+nb(live.length)+'টি</b></div></div>';
 if(!ts.length)h+='<div class="sa-card sa-hint">এখনো কোনো টোকেন নেই। একটি পরীক্ষায় পাস করলে টোকেন পাবেন।</div>';
 h+=ts.map(function(t,i){var live=tokLive(t);return'<div class="sa-li" style="'+(live?'':'opacity:.55')+'"><div class="m"><b>🛡 টোকেন #'+nb(i+1)+'</b> '+(live?'':'<span class="sa-pill">ব্যবহৃত</span>')+'<div class="s">অর্জিত: '+new Date(t.t).toLocaleDateString('bn-BD',{dateStyle:'medium'})+' · মেয়াদ বাকি: '+nb(daysLeft(t.exp))+' দিন</div><div class="s">রিভার্স বাকি: '+nb(MAXREV-t.rev)+'/'+nb(MAXREV)+' · পরীক্ষা বাকি: '+nb(MAXEX-t.exams.length)+'/'+nb(MAXEX)+'</div></div></div>'}).join('');
 $('saBody').innerHTML=h}
function viewRep(){
 var rs=getReports();
 var h='<div class="sa-card"><h3>📋 পরীক্ষার রিপোর্ট</h3><div class="sa-hint" style="margin-top:0">রিপোর্ট এই ডিভাইসের লোকাল স্টোরেজে সর্বোচ্চ '+nb(REPORT_DAYS)+' দিন সংরক্ষিত থাকে।</div></div>';
 if(!rs.length)h+='<div class="sa-card sa-hint">এখনো কোনো রিপোর্ট নেই।</div>';
 h+=rs.map(function(r){return'<div class="sa-li"><div class="m"><b style="color:'+(r.passed?'var(--ok)':'var(--bad)')+'">'+(r.passed?'✅ পাস':'❌ ফেল')+' · '+fn(r.score)+'/'+nb(r.total)+'</b><div class="s">'+LNAME[r.lv]+' · '+nb(r.n)+'টি প্রশ্ন · '+new Date(r.ts).toLocaleString('bn-BD',{dateStyle:'medium',timeStyle:'short'})+'</div><div class="s">মুছে যাবে: '+nb(daysLeft(r.exp))+' দিন পর</div></div><div class="sa-row"><button class="sa-b sm" data-sa="open" data-id="'+r.id+'">দেখুন</button><button class="sa-b dg sm" data-sa="del" data-id="'+r.id+'">🗑</button></div></div>'}).join('');
 $('saBody').innerHTML=h}

/* ---------- export (canvas) ---------- */
var FF='"Noto Sans Bengali","Hind Siliguri","Nirmala UI","Kohinoor Bangla","Bangla Sangam MN",Roboto,"Segoe UI",system-ui,sans-serif',SW=900;
function segs(s){return window.Intl&&Intl.Segmenter?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s)).map(function(x){return x.segment}):Array.from(s)}
function wrap(ctx,text,maxW){var out=[];String(text).split('\n').forEach(function(par){var line='';par.split(/(\s+)/).forEach(function(w){if(!w)return;if(ctx.measureText(line+w).width<=maxW){line+=w;return}
 if(line.trim()){out.push(line.trimEnd());line=''}w=w.trimStart();if(!w)return;if(ctx.measureText(w).width<=maxW){line=w;return}
 var cur='';segs(w).forEach(function(g){if(cur&&ctx.measureText(cur+g).width>maxW){out.push(cur);cur=g}else cur+=g});line=cur});out.push(line.trimEnd())});return out}
function drawSheet(ctx,R,full){
 var y=0,brk=[],M=36,CW=SW-2*M,L=LV[R.lv];
 var font=function(w,s){ctx.font=w+' '+s+'px '+FF};
 var txt=function(t,x,yy,col,al){ctx.fillStyle=col;ctx.textAlign=al||'left';ctx.fillText(t,x,yy)};
 var para=function(t,x,w,sz,wt,col,lh){font(wt,sz);var ls=wrap(ctx,t,w);ls.forEach(function(l){y+=lh;txt(l,x,y-(lh-sz)/2-2,col)});};
 /* header */
 var g=ctx.createLinearGradient(0,0,SW,120);g.addColorStop(0,'#1f6aa5');g.addColorStop(1,'#3b8fd6');ctx.fillStyle=g;ctx.fillRect(0,0,SW,120);
 font('700',28);txt(full?'Self Assessment — ডিটেইল আনসার শিট':'Self Assessment — রেজাল্ট সামারি',M,52,'#fff');font('500',16);txt('Turing IT Job Solution',M,82,'#e6f1fb');
 txt(new Date(R.ts).toLocaleString('bn-BD',{dateStyle:'medium',timeStyle:'short'})+' · '+L.name+' স্তর · '+nb(R.n)+'টি প্রশ্ন',M,106,'#e6f1fb');
 y=150;brk.push(0);
 /* score */
 font('800',54);txt(fn(R.score)+' / '+nb(R.total),M,y+40,R.passed?'#16a34a':'#ef4444');
 ctx.fillStyle=R.passed?'#16a34a':'#ef4444';var bt=R.passed?'উত্তীর্ণ (PASS)':'অনুত্তীর্ণ (FAIL)';font('700',20);var bw=ctx.measureText(bt).width+36;
 ctx.beginPath();if(ctx.roundRect)ctx.roundRect(SW-M-bw,y+8,bw,40,20);else ctx.rect(SW-M-bw,y+8,bw,40);ctx.fill();txt(bt,SW-M-bw/2,y+35,'#fff','center');
 y+=62;font('500',15);txt('মোট প্রশ্ন: '+nb(R.n)+' · পাস মার্ক: '+fn(R.passMark)+' ('+nb(L.pass)+'%) · ভুলে কাটা: '+fn(R.pen)+' · সঠিক: +১',M,y+10,'#475569');y+=34;
 /* stats */
 var st=[['সময় লেগেছে',ft(R.used)+(R.auto?' (সময় শেষ)':'')],['মোট সময়',ft(R.allot)],['সঠিক',nb(R.right)],['ভুল',nb(R.wrong)],['উত্তর দেওয়া',nb(R.answered)],['উত্তর দেওয়া হয়নি',nb(R.skipped)]],bw2=(CW-2*12)/3;
 st.forEach(function(s,i){var x=M+(i%3)*(bw2+12),yy=y+Math.floor(i/3)*74;ctx.strokeStyle='#cbd5e1';ctx.lineWidth=1;ctx.fillStyle='rgba(255,255,255,.7)';ctx.fillRect(x,yy,bw2,62);ctx.strokeRect(x,yy,bw2,62);font('700',22);txt(s[1],x+bw2/2,yy+30,'#0f172a','center');font('500',13);txt(s[0],x+bw2/2,yy+51,'#64748b','center')});
 y+=156;
 /* bar */
 var bx=M,segsB=[[R.right,'#16a34a'],[R.wrong,'#ef4444'],[R.skipped,'#94a3b8']];segsB.forEach(function(s){var w=s[0]/R.n*CW;if(w>0){ctx.fillStyle=s[1];ctx.fillRect(bx,y,w,14);bx+=w}});y+=40;
 /* table */
 brk.push(y-10);font('700',18);txt('মার্ক ডিস্ট্রিবিউশন',M,y,'#0f172a');y+=14;
 var cols=['স্তর','মোট','সঠিক','ভুল','বাদ','+ মার্ক','− কাটা','নেট'],cx0=[M,M+130,M+210,M+290,M+370,M+450,M+560,M+660],hw=['left','center','center','center','center','center','center','center'];
 var rowsT=R.per.map(function(p,i){return[LNAME[i],nb(p.n),nb(p.r),nb(p.w),nb(p.s),'+'+fn(p.pos),'−'+fn(p.neg),fn(p.pos-p.neg)]});
 rowsT.push(['মোট',nb(R.n),nb(R.right),nb(R.wrong),nb(R.skipped),'+'+fn(R.right),'−'+fn(R.wrong*R.pen),fn(R.score)]);
 var tw=[130,80,80,80,80,110,100,CW-660];
 ctx.fillStyle='rgba(31,106,165,.12)';ctx.fillRect(M,y,CW,30);font('700',14);cols.forEach(function(c,i){txt(c,hw[i]==='left'?cx0[i]+8:cx0[i]+tw[i]/2,y+20,'#0f172a',hw[i])});y+=30;
 rowsT.forEach(function(r,ri){font(ri===rowsT.length-1?'700':'500',14);r.forEach(function(c,i){txt(c,hw[i]==='left'?cx0[i]+8:cx0[i]+tw[i]/2,y+21,'#1e293b',hw[i])});ctx.strokeStyle='#e2e8f0';ctx.beginPath();ctx.moveTo(M,y+30);ctx.lineTo(M+CW,y+30);ctx.stroke();y+=30});
 y+=22;
 font('500',13);var chL=wrap(ctx,'অধ্যায়: '+R.chs.join(', '),CW);chL.slice(0,3).forEach(function(l){txt(l,M,y+4,'#64748b');y+=18});
 y+=18;
 /* chapter-wise and topic-wise result (in both the summary and the detailed sheet) */
 var cmap={};try{chapters().forEach(function(c){cmap[c.ch]=c.name})}catch(e){}
 var fit=function(s,w){if(ctx.measureText(s).width<=w)return s;var g=segs(s);while(g.length&&ctx.measureText(g.join('')+'…').width>w)g.pop();return g.join('')+'…'};
 var group=function(title,keys,label,sortFn,note){
  var m={},ord=[];R.items.forEach(function(x){keys(x).forEach(function(k){var o=m[k];if(!o){o=m[k]={k:k,n:0,r:0,w:0,s:0};ord.push(o)}o.n++;if(x.pick==null)o.s++;else if(x.pick===x.ans)o.r++;else o.w++})});
  if(!ord.length)return;ord.sort(sortFn);
  brk.push(y-10);font('700',18);txt(title,M,y,'#0f172a');y+=12;
  if(note){font('500',12.5);txt(note,M,y+12,'#64748b');y+=20}
  var hd=['নাম','মোট','সঠিক','ভুল','বাদ','সফলতা'],c0=[M,M+422,M+496,M+570,M+644,M+718],w0=[422,74,74,74,74,110];
  ctx.fillStyle='rgba(31,106,165,.12)';ctx.fillRect(M,y,CW,30);font('700',14);hd.forEach(function(c,i){txt(c,i?c0[i]+w0[i]/2:c0[i]+8,y+20,'#0f172a',i?'center':'left')});y+=30;
  ord.forEach(function(o){brk.push(y-2);var pc=Math.round(o.r/o.n*100),col=pc>=70?'#16a34a':pc>=40?'#d97706':'#ef4444';
   font('500',14);txt(fit(label(o.k),w0[0]-16),c0[0]+8,y+21,'#1e293b');
   [o.n,o.r,o.w,o.s].forEach(function(v,i){txt(nb(v),c0[i+1]+w0[i+1]/2,y+21,i===1?'#16a34a':i===2?'#ef4444':'#1e293b','center')});
   font('700',14);txt(nb(pc)+'%',c0[5]+w0[5]/2,y+21,col,'center');
   ctx.strokeStyle='#e2e8f0';ctx.beginPath();ctx.moveTo(M,y+30);ctx.lineTo(M+CW,y+30);ctx.stroke();y+=30});
  y+=26};
 group('অধ্যায় অনুযায়ী ফলাফল',function(x){return[x.ch]},function(k){return nb(k)+'. '+(cmap[k]||'')},function(a,b){return a.k-b.k});
 var anyTag=R.items.some(function(x){return x.tags&&x.tags.length});
 if(anyTag)group('টপিক অনুযায়ী ফলাফল',function(x){return x.tags||[]},function(k){return k},function(a,b){return b.n-a.n||(a.k<b.k?-1:1)},'শুধু টপিক ট্যাগ দেওয়া প্রশ্নগুলো এখানে গণনা হয়েছে।');
 if(!full){font('500',13);txt('এটি শুধু রেজাল্ট সামারি — প্রশ্ন, উত্তর ও ব্যাখ্যা এতে নেই।',SW/2,y+4,'#64748b','center');y+=26}
 if(full){brk.push(y-8);
 font('700',20);txt('সঠিক উত্তর ও ব্যাখ্যা',M,y+6,'#0f172a');y+=26;
 /* questions */
 R.items.forEach(function(x,i){
  brk.push(y-6);var y0=y,st2=x.pick==null?'skip':(x.pick===x.ans?'ok':'bad'),col=st2==='ok'?'#16a34a':st2==='bad'?'#ef4444':'#94a3b8';
  font('700',14);var head='প্রশ্ন '+nb(i+1)+' · '+LNAME[x.d]+' · অধ্যায় '+nb(x.ch)+' · '+(st2==='ok'?'সঠিক':st2==='bad'?'ভুল':'উত্তর দেওয়া হয়নি');
  y+=22;txt(head,M+14,y,col);y+=6;
  para(x.q,M+14,CW-14,16,'600','#0f172a',24);y+=4;
  x.opts.forEach(function(o,k){var isA=k===x.ans,isP=k===x.pick&&!isA;font(isA||isP?'700':'500',14.5);var lines=wrap(ctx,LET[k]+'. '+o+(isA?'  ✓':isP?'  ✗ (আপনার উত্তর)':''),CW-40);
   var hgt=lines.length*21+6;if(isA||isP){ctx.fillStyle=isA?'rgba(22,163,74,.14)':'rgba(239,68,68,.14)';ctx.fillRect(M+14,y,CW-14,hgt)}
   lines.forEach(function(l,li){txt(l,M+24,y+17+li*21,isA?'#166534':isP?'#b91c1c':'#334155')});y+=hgt+3});
  font('500',13.5);txt('সঠিক উত্তর: '+LET[x.ans]+'   |   আপনার উত্তর: '+(x.pick==null?'—':LET[x.pick]),M+14,y+16,'#475569');y+=24;
  if(x.exp){para('ব্যাখ্যা: '+x.exp,M+14,CW-14,14,'500','#334155',22);y+=2}
  y+=10;ctx.fillStyle=col;ctx.fillRect(M,y0,4,y-y0-6);ctx.strokeStyle='#e2e8f0';ctx.beginPath();ctx.moveTo(M,y-4);ctx.lineTo(M+CW,y-4);ctx.stroke();y+=8})}
 font('500',13);txt('Turing IT Job Solution · Self Assessment',SW/2,y+16,'#94a3b8','center');y+=40;
 return{H:Math.ceil(y),brk:brk}}
function watermark(ctx,W,H){ctx.save();ctx.globalAlpha=.09;ctx.fillStyle='#1f6aa5';ctx.font='700 40px '+FF;ctx.textAlign='center';ctx.translate(W/2,H/2);ctx.rotate(-Math.PI/6);var d=Math.hypot(W,H);for(var yy=-d/2;yy<d/2;yy+=150)for(var xx=-d/2;xx<d/2;xx+=470)ctx.fillText('Turing IT Job Solution',xx+((Math.round(yy/150)%2)?235:0),yy);ctx.restore()}
function paint(cv,R,scale,top,H,full){var c=cv.getContext('2d');c.setTransform(scale,0,0,scale,0,0);c.fillStyle='#fff';c.fillRect(0,0,SW,H);watermark(c,SW,H);c.save();c.beginPath();c.rect(0,0,SW,H);c.clip();c.translate(0,-top);c.textBaseline='alphabetic';drawSheet(c,R,full);c.restore()}
function fontsReady(){var p=(document.fonts&&document.fonts.load)?Promise.all([document.fonts.load('500 16px "Noto Sans Bengali"','অআক'),document.fonts.load('700 16px "Noto Sans Bengali"','অআক')]).catch(function(){}):Promise.resolve();return Promise.race([p,new Promise(function(r){setTimeout(r,2500)})])}
function measure(R,full){var cv=document.createElement('canvas');cv.width=10;cv.height=10;return drawSheet(cv.getContext('2d'),R,full)}
/* Blob -> bytes without Blob.arrayBuffer (missing in older Android WebView) */
function bytes(b){return new Promise(function(res,rej){var fr=new FileReader();fr.onload=function(){res(new Uint8Array(fr.result))};fr.onerror=function(){rej(fr.error||new Error('read'))};fr.readAsArrayBuffer(b)})}
/* canvas -> Blob with a toDataURL fallback (toBlob returns null / is missing on some Android WebViews) */
function toBlob(cv,type,q){return new Promise(function(res,rej){
 function viaUrl(){try{var u=cv.toDataURL(type,q),bin=atob(u.split(',')[1]),a=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);res(new Blob([a],{type:type}))}catch(e){rej(e)}}
 if(!cv.toBlob)return viaUrl();
 try{cv.toBlob(function(b){b?res(b):viaUrl()},type,q)}catch(e){viaUrl()}})}
function pageStarts(m,PH){var starts=[0],s=0;while(true){var lim=s+PH;if(lim>=m.H)break;var b=m.brk.filter(function(v){return v>s+PH*.4&&v<=lim}).pop();s=b||lim;starts.push(s)}return starts}
function pageBlobs(R,m,type,q,full){var PH=Math.round(SW*841.89/595.28),starts=pageStarts(m,PH),out=[],chain=Promise.resolve();
 starts.forEach(function(top){chain=chain.then(function(){var cv=document.createElement('canvas');cv.width=SW*2;cv.height=PH*2;paint(cv,R,2,top,PH,full);return toBlob(cv,type,q).then(function(b){var w=cv.width,h=cv.height;cv.width=cv.height=0;return bytes(b).then(function(u8){out.push({blob:b,u8:u8,w:w,h:h})})})})});
 return chain.then(function(){return out})}
/* PNG: one image when it is small enough for Android canvas limits, otherwise several A4-shaped page images */
function makePng(R,full){return fontsReady().then(function(){var m=measure(R,full),sc=Math.min(2,Math.sqrt(6e6/(SW*m.H)),6000/m.H);
 if(sc>=1){var cv=document.createElement('canvas');cv.width=Math.round(SW*sc);cv.height=Math.round(m.H*sc);paint(cv,R,sc,0,m.H,full);return toBlob(cv,'image/png').then(function(b){cv.width=cv.height=0;return[b]})}
 return pageBlobs(R,m,'image/png',undefined,full).then(function(p){return p.map(function(x){return x.blob})})})}
function makePdf(R,full){return fontsReady().then(function(){var m=measure(R,full);return pageBlobs(R,m,'image/jpeg',.85,full).then(function(p){return pdfBlob(p.map(function(x){return{u8:x.u8,w:x.w,h:x.h}}))})})}
function pdfBlob(pg){
 var enc=new TextEncoder(),parts=[],len=0,off=[],n=pg.length,add=function(x){var b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length};
 add('%PDF-1.4\n');off[1]=len;add('1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n');
 off[2]=len;add('2 0 obj\n<</Type/Pages/Kids['+pg.map(function(_,i){return(3+i*3)+' 0 R'}).join(' ')+']/Count '+n+'>>\nendobj\n');
 pg.forEach(function(p,i){var pi=3+i*3,ci=pi+1,ii=pi+2,cs='q 595.28 0 0 841.89 0 0 cm /I'+i+' Do Q';
  off[pi]=len;add(pi+' 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I'+i+' '+ii+' 0 R>>>>/Contents '+ci+' 0 R>>\nendobj\n');
  off[ci]=len;add(ci+' 0 obj\n<</Length '+cs.length+'>>\nstream\n'+cs+'\nendstream\nendobj\n');
  off[ii]=len;add(ii+' 0 obj\n<</Type/XObject/Subtype/Image/Width '+p.w+'/Height '+p.h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+p.u8.length+'>>\nstream\n');add(p.u8);add('\nendstream\nendobj\n')});
 var tot=3+n*3,xr=len,x='xref\n0 '+tot+'\n0000000000 65535 f \n';for(var i=1;i<tot;i++)x+=String(off[i]).padStart(10,'0')+' 00000 n \n';
 add(x+'trailer\n<</Size '+tot+'/Root 1 0 R>>\nstartxref\n'+xr+'\n%%EOF');return new Blob(parts,{type:'application/pdf'})}
/* ---------- delivery (share / save / view) ---------- */
function say(t,bad){var m=$('saExMsg');if(m){m.className='sa-msg'+(bad?' bad':'');m.textContent=t}}
function isNative(){return !!(window.AndroidShare&&typeof window.AndroidShare.shareFile==='function')}
function isWV(){var u=navigator.userAgent;return /\bwv\b/.test(u)||(/Android/.test(u)&&/Version\/\d/.test(u)&&/Chrome\//.test(u))}
function canShareFile(type,ext){if(isNative())return true;try{return !!(navigator.share&&navigator.canShare&&navigator.canShare({files:[new File([new Blob(['x'])],'a.'+ext,{type:type})]}))}catch(e){return false}}
var WVHINT='এই অ্যাপে সেভ না হলে “ছবি দেখুন” চেপে ছবিটি চেপে ধরে সেভ/শেয়ার করুন।';
function deliver(blob,name,type,share){
 try{window.FS&&FS.add(blob,name,type)}catch(e){}
 var wv=isWV(),f;try{f=new File([blob],name,{type:type})}catch(e){}
 function dl(){try{var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;if(wv){a.target='_blank';a.rel='noopener'}document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},8000)}catch(e){}
  say(wv?'সেভ করার চেষ্টা করা হয়েছে। '+WVHINT:'ডাউনলোড শুরু হয়েছে ✓')}
 if(isNative()){var fr=new FileReader();fr.onload=function(){try{window.AndroidShare.shareFile(String(fr.result).split(',')[1],name,type,'Turing IT Job Solution');say('শেয়ার/সেভ উইন্ডো খোলা হয়েছে ✓')}catch(e){dl()}};fr.onerror=dl;fr.readAsDataURL(blob);return}
 if(share&&f&&canShareFile(type,name.split('.').pop())){navigator.share({files:[f],title:'Turing IT Job Solution — Self Assessment'}).then(function(){say('')}).catch(function(e){if(!e||e.name!=='AbortError'){say('শেয়ার করা যায়নি, ফাইল সেভ করা হচ্ছে…');dl()}});return}
 if(share)say('এই ডিভাইসে সরাসরি শেয়ার সমর্থিত নয়; ফাইল সেভ করা হচ্ছে।');
 dl()}
function deliverMany(blobs,base,share){var n=blobs.length,wv=isWV();
 function save(b,nm){try{window.FS&&FS.add(b,nm,'image/png')}catch(e){}try{var u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=nm;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},8000)}catch(e){}}
 function dlAll(){var i=0;(function nx(){if(i>=n){say('ডাউনলোড শুরু হয়েছে ✓ ('+nb(n)+'টি ছবি)'+(wv?' '+WVHINT:''));return}save(blobs[i],base+'-p'+(i+1)+'.png');i++;setTimeout(nx,700)})()}
 if(isNative()&&typeof rpZip==='function'){Promise.all(blobs.map(bytes)).then(function(bs){deliver(rpZip(bs.map(function(b,i){return{name:base+'-p'+(i+1)+'.png',data:b}})),base+'.zip','application/zip',true)},dlAll);return}
 if(share){try{var files=blobs.map(function(b,i){return new File([b],base+'-p'+(i+1)+'.png',{type:'image/png'})});if(navigator.share&&navigator.canShare&&navigator.canShare({files:files})){navigator.share({files:files,title:'Turing IT Job Solution — Self Assessment'}).catch(function(e){if(!e||e.name!=='AbortError')dlAll()});return}}catch(e){}}
 dlAll()}
function viewImgs(blobs){var urls=blobs.map(function(b){return URL.createObjectURL(b)}),v=document.createElement('div');v.className='shview';
 v.innerHTML='<div class="vh"><span>ছবি চেপে ধরে সেভ বা শেয়ার করুন।</span><button type="button" class="o">✕</button></div><div class="vb"></div>';
 var vb=v.querySelector('.vb');urls.forEach(function(u){var im=new Image();im.alt='';im.src=u;im.style.cssText='width:100%;display:block;border-bottom:6px solid #cbd5e1';vb.appendChild(im)});
 v.querySelector('button').onclick=function(){v.remove();urls.forEach(function(u){URL.revokeObjectURL(u)})};document.body.appendChild(v)}
/* The sheet is built once and cached, so a Share tap can run inside a fresh user gesture (Android Chrome blocks share() after a long async wait) */
function exBtns(w){var B=function(k,m,l,o){return'<button class="sa-b'+(o?' o':'')+' sm" data-sa="ex" data-w="'+w+'" data-k="'+k+'" data-m="'+m+'">'+l+'</button>'};
 if(w==='det')return B('pdf','save','📄 PDF')+B('pdf','share','📤 PDF শেয়ার',1);
 return B('png','save','🖼 ছবি')+B('pdf','save','📄 PDF')+B('png','share','📤 ছবি শেয়ার',1)+B('pdf','share','📤 PDF শেয়ার',1)+B('png','view','👁 ছবি দেখুন',1)}
var XC={id:null},XBUSY=false;
function exportSheet(kind,mode,which){
 if(which==='det'&&kind!=='pdf')return;
 var R=V.rep;if(!R||XBUSY)return;var rid=R.id||String(R.ts);if(XC.id!==rid)XC={id:rid};
 var full=which==='det',ck=(full?'det_':'sum_')+kind,base='self-assessment-'+new Date(R.ts).toISOString().slice(0,10)+(full?'-detailed':'-summary'),isPdf=kind==='pdf',share=mode==='share';
 function go(){var d=XC[ck];
  if(isPdf)deliver(d,base+'.pdf','application/pdf',share);
  else if(mode==='view'){try{FS.addMany(d,base)}catch(e){}viewImgs(d)}
  else if(d.length===1)deliver(d[0],base+'.png','image/png',share);
  else deliverMany(d,base,share)}
 if(XC[ck]){go();return}
 XBUSY=true;say('⏳ '+(full?'ডিটেইল আনসার শিট':'রেজাল্ট সামারি')+' তৈরি হচ্ছে…'+(full?' (একটু সময় লাগতে পারে)':''));
 (isPdf?makePdf(R,full):makePng(R,full)).then(function(b){XBUSY=false;XC[ck]=b;
  var type=isPdf?'application/pdf':'image/png';
  if(share&&!isNative()&&canShareFile(type,isPdf?'pdf':'png')){say('✅ তৈরি হয়েছে। শেয়ার করতে এখন আবার একই বাটন চাপুন।');return}
  say('');go()
 }).catch(function(e){XBUSY=false;try{console.error(e)}catch(_){}say('শিট তৈরি করা যায়নি। আবার চেষ্টা করুন।'+(e&&e.message?' ('+e.message+')':''),true)})}

/* ---------- events ---------- */
root.addEventListener('click',function(e){
 e.stopPropagation();
 var lv=e.target.closest('[data-lv]');if(lv&&V.view==='new'){cfg.lv=+lv.dataset.lv;saveCfg();refreshSetup();return}
 var b=e.target.closest('[data-sa]');if(!b||b.disabled)return;var a=b.dataset.sa;
 if(a==='close')close();
 else if(a==='guide')guideModal();
 else if(a==='dstart')dStart(+b.dataset.i);
 else if(a==='dlv'){DS.lv=+b.dataset.i;root.querySelectorAll('[data-sa="dlv"]').forEach(function(x){x.classList.toggle('on',x===b)});dDash()}
 else if(a==='dreload'){dDash();dRefreshMine()}
 else if(a==='tab'){V.view=b.dataset.t;V.rep=V.rep;render()}
 else if(a==='nm'||a==='np'){cfg.n=Math.min(NMAX,Math.max(NMIN,cfg.n+(a==='np'?1:-1)));saveCfg();refreshSetup()}
 else if(a==='chall'){cfg.chs=chapters().map(function(c){return c.ch});saveCfg();document.querySelectorAll('#saChs input').forEach(function(i){i.checked=true});refreshSetup()}
 else if(a==='chnone'){cfg.chs=[];saveCfg();document.querySelectorAll('#saChs input').forEach(function(i){i.checked=false});refreshSetup()}
 else if(a==='start')startExam();
 else if(a==='pick')pick(+b.dataset.i);
 else if(a==='rev')reverse();
 else if(a==='prev'){ACT.cur=Math.max(0,ACT.cur-1);saveAct();renderQ()}
 else if(a==='next'){ACT.cur=Math.min(ACT.n-1,ACT.cur+1);saveAct();renderQ()}
 else if(a==='go'){ACT.cur=+b.dataset.i;saveAct();renderQ()}
 else if(a==='fin'){var un=ACT.items.filter(function(x){return x.pick==null}).length;modal(un?nb(un)+'টি প্রশ্নের উত্তর দেওয়া হয়নি। তবুও পরীক্ষা শেষ করবেন?':'পরীক্ষা শেষ করে রেজাল্ট দেখবেন?','হ্যাঁ, শেষ করুন','না, চালিয়ে যাই',function(){finish(false)})}
 else if(a==='flt'){V.flt=b.dataset.f;renderRv()}
 else if(a==='newexam'){V.view='new';render()}
 else if(a==='open'){var r=getReports().find(function(x){return x.id===b.dataset.id});if(r){V.rep=r;V.flt='all';V.fromHist=true;V.view='res';render()}}
 else if(a==='del'){var id=b.dataset.id;modal('এই রিপোর্টটি মুছে ফেলবেন?','মুছুন','বাতিল',function(){jset(KR,getReports().filter(function(x){return x.id!==id}));render()})}
 else if(a==='ex')exportSheet(b.dataset.k,b.dataset.m,b.dataset.w)});
root.addEventListener('input',function(e){e.stopPropagation();if(e.target.id==='saN'){cfg.n=+e.target.value;saveCfg();refreshSetup()}});
root.addEventListener('change',function(e){e.stopPropagation();var c=e.target.closest('[data-ch]');if(c){var n=+c.dataset.ch,i=cfg.chs.indexOf(n);if(c.checked&&i<0)cfg.chs.push(n);if(!c.checked&&i>=0)cfg.chs.splice(i,1);saveCfg();refreshSetup()}});

root.addEventListener('change',function(e){var w=e.target.closest('[data-wk]');if(!w)return;
 if(w.dataset.wk==='on')cfg.wk=!!w.checked;else cfg.wm=(w.value==='mix')?'mix':'only';
 saveCfg();var m=$('saWkM');if(m)m.hidden=!cfg.wk;refreshSetup()});
function open(){
 document.body.classList.remove('menu');root.hidden=false;document.body.style.overflow='hidden';
 if(ACT&&guardExpired()){render();return}
 if(ACT){V.view='exam';render();startTick()}
 else{if(V.view==='exam'||(V.view==='res'&&!V.rep))V.view='new';render()}}
function close(){if(ACT)return;root.hidden=true;document.body.style.overflow='';clearInterval(tick)}

/* ---------- দৈনিক পরীক্ষা (বাংলাদেশ সময় ১২:০০ AM – ১১:৫৯:৫৯ PM) ---------- */
var KD='itqa_daily',KDN='itqa_daily_name',DQN=20,DLOC=7,DCLOUD=30,DCOL='dailyScores',DS={lv:0,day:null,busy:false};
function dToday(){return Math.floor((Date.now()+216e5)/DAY)}
function dEnd(d){return (d+1)*DAY-216e5}
function dLabel(d){return new Date(d*DAY).toLocaleDateString('bn-BD',{timeZone:'UTC',day:'numeric',month:'long'})}
function dCloud(){var C=window.ITQA_CLOUD;return C&&C.ready?C:null}
function dUid(){var C=window.ITQA_CLOUD;if(C&&C.uid)return C.uid;try{return(JSON.parse(localStorage.getItem('itqa_auth_last'))||{}).uid||''}catch(e){return''}}
function dAll(){var min=dToday()-DLOC+1;return jget(KD,[]).filter(function(r){return r&&r.day>=min})}
function dMine(){var u=dUid();return dAll().filter(function(r){return r.uid===u})}
function dKey(r){return r.uid+'_'+r.day+'_'+r.lv}
function dPut(r){var a=dAll().filter(function(x){return dKey(x)!==dKey(r)});a.push(r);jset(KD,a)}
function dHash(s){var h=2166136261,i;for(i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;return h>>>0}
/* তারিখ থেকে প্রশ্ন বাছাই: একই দিনে সবার একই সেট, কোথাও জমা রাখতে হয় না */
function dSet(day,lv){
 var used={},out=[],l;
 for(l=0;l<=lv;l++){
  var seed=day+'|'+l+'|',by=[[],[],[]];
  DBQ().forEach(function(x){if(!used[x.id]&&x.d>=0&&x.d<=2&&x.opts&&x.opts.length>1)by[x.d].push(x)});
  by.forEach(function(a){a.sort(function(p,q){return dHash(seed+p.id)-dHash(seed+q.id)})});
  var want=split(DQN,LV[l].mix),short=0;
  want.forEach(function(w,i){if(w>by[i].length){short+=w-by[i].length;want[i]=by[i].length}});
  [0,1,2].sort(function(a,b){return Math.abs(a-l)-Math.abs(b-l)}).forEach(function(j){var g=Math.min(by[j].length-want[j],short);want[j]+=g;short-=g});
  out=[];want.forEach(function(w,i){out=out.concat(by[i].slice(0,w))});
  out.forEach(function(x){used[x.id]=1})}
 var s=day+'|'+lv+'|o|';
 return out.sort(function(p,q){return dHash(s+p.id)-dHash(s+q.id)}).map(function(x){
  var ord=x.opts.map(function(_,k){return k}).sort(function(a,b){return dHash(s+x.id+a)-dHash(s+x.id+b)});
  return{id:x.id,ch:x.ch,chapter:x.chapter,d:x.d,q:x.q,opts:ord.map(function(k){return x.opts[k]}),ans:ord.indexOf(x.ans),exp:x.exp||'',tags:x.tags||[],pick:null,revs:0,ban:[]}})}
function dDoc(C,r){return C.M.fs.doc(C.fdb,DCOL,dKey(r))}
function dData(C,r){return{uid:r.uid,name:r.name,day:r.day,lv:r.lv,status:r.status,score:r.score,right:r.right,wrong:r.wrong,skipped:r.skipped,used:r.used,passed:r.passed,
 expireAt:C.M.fs.Timestamp.fromMillis(dEnd(r.day)+DCLOUD*DAY)}}
function dFlush(){var C=dCloud();if(!C)return Promise.resolve();
 return Promise.all(dMine().filter(function(r){return r.status==='done'&&!r.up}).map(function(r){
  return C.M.fs.setDoc(dDoc(C,r),dData(C,r)).then(function(){r.up=1;dPut(r)}).catch(function(e){if(e&&e.code==='permission-denied'){r.up=1;dPut(r)}})}))}
function dQuery(C,field,val){var F=C.M.fs;return F.getDocs(F.query(F.collection(C.fdb,DCOL),F.where(field,'==',val))).then(function(s){var a=[];s.forEach(function(d){a.push(d.data())});return a})}
function dProfName(){var P=window.ITQA_PROFILE;if(P&&P.examName)return P.examName();
 var n='';try{n=(localStorage.getItem(KDN)||'').trim().slice(0,30)}catch(e){}
 if(n.length>=2)return n;
 var em='';try{em=(JSON.parse(localStorage.getItem('itqa_auth_last'))||{}).email||''}catch(e){}
 n=em.split('@')[0].replace(/[._\-+]+/g,' ').replace(/[^A-Za-z\u0980-\u09FF ]/g,'').trim().slice(0,30);
 return n.length>=2?n:'পরীক্ষার্থী'}
function dStart(lv){
 var C=dCloud(),name=dProfName(),day=dToday();
 if(DS.busy){toast('⏳ পরীক্ষা চালু হচ্ছে… একটু অপেক্ষা করুন।');return}
 if(ACT){toast('আগের পরীক্ষাটা এখনো চলছে। সেটা শেষ করুন আগে।');return}
 if(!C){toast('দৈনিক পরীক্ষা শুরু করতে ইন্টারনেট ও লগইন লাগবে।');return}
 var items=dSet(day,lv);if(items.length<DQN){toast('পর্যাপ্ত MCQ নেই। প্রশ্ন লোড হওয়া পর্যন্ত অপেক্ষা করে আবার চেষ্টা করুন।');return}
 modal(LV[lv].name+' পরীক্ষা আজ একবারই দেওয়া যাবে। এখন শুরু করবেন?','শুরু করুন','এখন না',function(){
  if(dToday()!==day){render();return}
  var r={uid:C.uid,name:name,day:day,lv:lv,status:'started',score:0,right:0,wrong:0,skipped:DQN,used:0,passed:false};
  DS.busy=true;toast('⏳ পরীক্ষা চালু হচ্ছে…');
  var fail=function(e){DS.busy=false;
   toast(e&&e.code==='permission-denied'?'শুরু করা যায়নি (permission-denied)। Firebase rules-এ dailyScores-এর অনুমতি publish করা হয়নি।':'শুরু করা যায়নি ('+((e&&e.code)||'error')+')। ইন্টারনেট দেখে আবার চেষ্টা করুন।');
   dRefreshMine()};
  /* আগে দেখে নেওয়া: আজ এই স্তরে অংশ নেওয়া হয়ে থাকলে পরিষ্কার করে বলা,
     আর rules-এ অনুমতি না থাকলে সেটাও permission-denied হিসেবে ধরা পড়বে */
  C.M.fs.getDoc(dDoc(C,r)).then(function(snap){
   if(snap&&snap.exists&&snap.exists()){DS.busy=false;toast('আজ এই পরীক্ষায় আপনি অংশ নিয়েছেন। কাল আবার দেওয়া যাবে।');dRefreshMine();render();return}
   return C.M.fs.setDoc(dDoc(C,r),dData(C,r)).then(function(){
    DS.busy=false;dPut(r);var now=Date.now();
    ACT={id:'d'+day+'_'+lv,daily:{uid:r.uid,name:name,day:day},start:now,deadline:Math.min(now+DQN*LV[lv].sec*1000,dEnd(day)),lv:lv,n:DQN,sec:LV[lv].sec,chs:['দৈনিক পরীক্ষা'],items:items,cur:0};
    saveAct();V.view='exam';render();startTick();
   });
  }).catch(fail)})}
function dDone(A,R){var d=A.daily;dPut({uid:d.uid,name:d.name,day:d.day,lv:A.lv,status:'done',score:R.score,right:R.right,wrong:R.wrong,skipped:R.skipped,used:R.used,passed:R.passed,up:0});dFlush()}
function viewDay(){
 var today=dToday(),mine=dMine(),name=dProfName(),hasProf=!!(window.ITQA_PROFILE&&window.ITQA_PROFILE.name),photo=(window.ITQA_PROFILE&&window.ITQA_PROFILE.photo)||'';
 if(DS.day==null||DS.day>today||DS.day<today-DCLOUD+1)DS.day=today;
 DS.shown=today;
 var left=Math.max(0,dEnd(today)-Date.now()),opts='',i;
 for(i=0;i<DCLOUD;i++)opts+='<option value="'+(today-i)+'"'+(DS.day===today-i?' selected':'')+'>'+(i?dLabel(today-i):'আজ, '+dLabel(today))+'</option>';
 $('saBody').innerHTML='<div class="sa-card"><h3>🗓 আজকের পরীক্ষা, '+dLabel(today)+'</h3><div class="sa-hint" style="margin-top:0">প্রতিটি ২০ মার্কের। রাত ১১:৫৯:৫৯-এ বন্ধ হবে (বাকি '+nb(Math.floor(left/36e5))+' ঘণ্টা '+nb(Math.floor(left%36e5/6e4))+' মিনিট)।</div>'+
  '<div class="sa-who"><span class="pres-ava lg" title="এখনই অ্যাক্টিভ" aria-label="'+esc(name)+' — এখনই অ্যাক্টিভ">'+(photo?'<img alt="" src="'+esc(photo)+'">':esc(name.charAt(0).toUpperCase()))+'<span class="pres-dot" aria-hidden="true"></span></span><span>পরীক্ষার্থী: <b>'+esc(name)+'</b>'+(hasProf?'':'<span class="sa-hint" style="display:block;margin-top:0">নাম বদলাতে Account / Sync প্যানেল থেকে আপনার নাম বসান।</span>')+'</span></div>'+
  LV.map(function(L,l){var r=mine.find(function(x){return x.day===today&&x.lv===l});
   return'<div class="sa-li"><div class="m"><b style="color:'+L.c+'">'+L.name+'</b><div class="sa-hint">২০ প্রশ্ন · '+ft(DQN*L.sec)+' মিনিট · ভুলে −'+fn(L.pen)+' · পাস '+nb(L.pass)+'%</div></div>'+
   (r?'<span>'+(r.status==='done'?'✅ '+fn(r.score)+'/২০':'অংশ নিয়েছেন')+'</span>':'<button class="sa-b sm" data-sa="dstart" data-i="'+l+'">▶ শুরু</button>')+'</div>'}).join('')+'</div>'+
  '<div class="sa-card"><h3>📊 সবার পারফরম্যান্স</h3><div class="sa-row"><select id="saDDay">'+opts+'</select><button class="sa-b o sm" data-sa="dreload">↻ রিফ্রেশ</button></div>'+
  '<div class="sa-flt">'+LV.map(function(L,l){return'<button class="sa-tab'+(DS.lv===l?' on':'')+'" data-sa="dlv" data-i="'+l+'">'+L.name+'</button>'}).join('')+'</div><div id="saDash"></div></div>'+
  '<div class="sa-card"><h3>👤 আমার পারফরম্যান্স</h3><div id="saDMine"></div></div>';
 dDrawMine(mine);dDash();dRefreshMine()}
function dDrawMine(list){var el=$('saDMine');if(!el)return;
 el.innerHTML=list.length?'<div class="sa-tw"><table class="sa-tbl"><thead><tr><th>তারিখ</th><th>স্তর</th><th>মার্ক</th><th>সঠিক</th><th>ভুল</th><th>সময়</th></tr></thead><tbody>'+
  list.slice().sort(function(a,b){return b.day-a.day||a.lv-b.lv}).map(function(r){var done=r.status==='done';return'<tr><td>'+dLabel(+r.day)+'</td><td>'+LNAME[+r.lv]+'</td><td>'+(done?fn(+r.score):'অসম্পূর্ণ')+'</td><td>'+nb(+r.right)+'</td><td>'+nb(+r.wrong)+'</td><td>'+(done?ft(+r.used):'—')+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="sa-hint">এখনো কোনো ফলাফল নেই। উপরের যেকোনো পরীক্ষা দিন।</div>'}
/* ক্লাউডের ৩০ দিনের ইতিহাস; পুরনোগুলো মুছে দেয় */
function dRefreshMine(){var C=dCloud();if(!C)return;var min=dToday()-DCLOUD+1;
 dFlush().then(function(){return dQuery(C,'uid',C.uid)}).then(function(a){
  var keep={};a.forEach(function(r){if(r.day<min){C.M.fs.deleteDoc(dDoc(C,r)).catch(function(){});return}keep[dKey(r)]=r;
   if(r.day>dToday()-DLOC&&!dAll().some(function(x){return dKey(x)===dKey(r)&&x.status==='done'&&!x.up})){var c={};Object.keys(r).forEach(function(k){if(k!=='expireAt')c[k]=r[k]});c.up=1;dPut(c)}});
  dMine().forEach(function(r){if(!keep[dKey(r)])keep[dKey(r)]=r});
  dDrawMine(Object.keys(keep).map(function(k){return keep[k]}))}).catch(function(){})}
var dDashCache={};
function dDash(){var el=$('saDash'),C=dCloud(),day=DS.day,lv=DS.lv;if(!el)return;
 var ck=day+'_'+lv,cc=dDashCache[ck];
 if(cc&&Date.now()-cc.t<60000&&cc.html){el.innerHTML=cc.html;return}
 if(!C){el.innerHTML='<div class="sa-hint">ড্যাশবোর্ড দেখতে ইন্টারনেট ও লগইন লাগবে। সংযোগ হলে ↻ রিফ্রেশ চাপুন।</div>';return}
 el.innerHTML='<div class="sa-hint">⏳ লোড হচ্ছে…</div>';
 dQuery(C,'day',day).then(function(a){
  var uids=[];a.forEach(function(r){if(r.lv===lv&&r.status==='done'&&uids.indexOf(r.uid)<0)uids.push(r.uid)});
  var P=window.ITQA_PRESENCE;
  return (P?P.fetch(C,uids.slice(0,50)):Promise.resolve({})).then(function(pub){return{a:a,pub:pub||{}}});
 }).then(function(res){var a=res.a,pub=res.pub;if(day!==DS.day||lv!==DS.lv||$('saDash')!==el)return;
  var all=a.filter(function(r){return r.lv===lv}),done=all.filter(function(r){return r.status==='done'}).sort(function(x,y){return y.score-x.score||x.used-y.used});
  if(!all.length){el.innerHTML='<div class="sa-hint">এই পরীক্ষায় এখনো কেউ অংশ নেয়নি।</div>';return}
  var sum=done.reduce(function(s,r){return s+(+r.score)},0);
  el.innerHTML='<div class="sa-hint">অংশগ্রহণ '+nb(all.length)+' · জমা '+nb(done.length)+(done.length?' · গড় '+fn(sum/done.length)+' · সর্বোচ্চ '+fn(+done[0].score)+' · পাস '+nb(done.filter(function(r){return r.passed}).length):'')+'</div>'+
  '<div class="sa-tw"><table class="sa-tbl"><thead><tr><th>ক্রম</th><th>নাম</th><th>মার্ক</th><th>সঠিক</th><th>ভুল</th><th>সময়</th></tr></thead><tbody>'+
  done.map(function(r,i){var p=pub[r.uid]||{},nm=p.name||r.name,P=window.ITQA_PRESENCE;
   return'<tr'+(r.uid===C.uid?' style="font-weight:700;background:rgba(31,106,165,.15)"':'')+'><td>'+nb(i+1)+'</td><td><span class="sa-user">'+(P?P.avatarHTML(nm,p.photo,p.lastActive):'')+'<span>'+esc(nm)+'</span>'+(window.ITQA_BADGES?window.ITQA_BADGES.pillHTML(p.badges):'')+'</span></td><td>'+fn(+r.score)+'</td><td>'+nb(+r.right)+'</td><td>'+nb(+r.wrong)+'</td><td>'+ft(+r.used)+'</td></tr>'}).join('')+'</tbody></table></div>';
  dDashCache[day+'_'+lv]={t:Date.now(),html:el.innerHTML};
 }).catch(function(e){el.innerHTML='<div class="sa-hint">লোড করা যায়নি ('+esc((e&&e.code)||'error')+')। ↻ রিফ্রেশ চাপুন।</div>'})}
root.addEventListener('change',function(e){if(e.target.id==='saDDay'){DS.day=+e.target.value;dDash()}});
window.addEventListener('itqa-profile',function(){if(!root.hidden&&V.view==='day'&&!ACT)render()});
setInterval(function(){if(!root.hidden&&V.view==='day'&&DS.shown!==dToday()){DS.day=null;render()}},5000);

/* ---------- guide (অ্যাপ গাইড) integration ---------- */
var GUIDES=window.GUIDE_FEATURES=window.GUIDE_FEATURES||[];
window.addGuideFeature=function(f){if(f&&f.id&&!GUIDES.some(function(g){return g.id===f.id}))GUIDES.push(f)};
var SA_GUIDE={id:'selfassess',
bn:'<h3>🎯 Self Assessment (নতুন)</h3><p>নিজের প্রস্তুতি যাচাইয়ের জন্য টাইমড MCQ পরীক্ষা। সাইডবারের <b>🎯 Self Assessment</b> বাটন থেকে খুলুন। <button type="button" class="o" onclick="SelfAssessment.open()">🎯 এখনই খুলুন</button></p>'+
'<ol><li><b>প্রশ্ন সংখ্যা</b> — সর্বনিম্ন ২০, সর্বোচ্চ ৫০। অধ্যায় আপনি নিজে বেছে নেবেন; প্রশ্ন সেই অধ্যায়ের বিদ্যমান MCQ থেকে র‍্যান্ডমলি আসবে।</li>'+
'<li><b>লেভেল</b> — নির্বাচনের সময়ই সময় ও মার্কের হিসাব দেখানো হয়:<ul>'+
'<li><b>সহজ</b>: ৮০% সহজ, ১৫% মাঝারি, ৫% কঠিন · প্রতি প্রশ্নে ৩০ সেকেন্ড · ভুলে −০.২৫ · পাস ৫০%</li>'+
'<li><b>মাঝারি</b>: ৭০% মাঝারি, ২০% সহজ, ১০% কঠিন · ২৫ সেকেন্ড · ভুলে −০.৫ · পাস ৬০%</li>'+
'<li><b>কঠিন</b>: ৭০% কঠিন, ২০% মাঝারি, ১০% সহজ · ১৫ সেকেন্ড · ভুলে −০.৭৫ · পাস ৭০%</li></ul>সঠিক উত্তরে সবসময় +১; উত্তর না দিলে ০।</li>'+
'<li><b>⚠️ Weak questions</b> — অধ্যায় তালিকার উপরের এই অপশনে MCQ পোর্টালের <b>Next Read</b>-এর প্রশ্নগুলো থাকে (Next Read ট্র্যাকিং চালু থাকলে)। বেছে নিলে দুটি উপায়: <b>শুধু Weak questions</b> অথবা অন্য প্রশ্নের সাথে <b>১:১ মিক্স</b>। Weak প্রশ্ন কম পড়লে বাকিটা অন্য প্রশ্ন দিয়ে পূরণ হয়। বেছে না নিলে Weak প্রশ্নগুলো পরীক্ষায় আসে না।</li>'+
'<li><b>সময়</b> — মোট সময় = প্রশ্ন সংখ্যা × প্রতি প্রশ্নের সময়। সময় শেষ হলে পরীক্ষা নিজে থেকেই শেষ হয়ে যায়। পেজ রিফ্রেশ করলেও ঘড়ি চলতে থাকে এবং পরীক্ষা চালিয়ে যাওয়া যায়।</li>'+
'<li><b>উত্তর লক</b> — একবার দাগালে বদলানো যায় না।</li>'+
'<li><b>🛡 লাইফ টোকেন</b> — পরীক্ষায় পাস করলে ১টি পাবেন। ভুল দাগানোর পর টোকেন থাকলে "ভুল" সতর্কতা ও রিভার্স বাটন আসে। একটি টোকেনে সর্বোচ্চ ২টি ভুল রিভার্স ও সর্বোচ্চ ২টি পরীক্ষায় ব্যবহার করা যায়; মেয়াদ ১৫ দিন। টোকেন দেখা যাবে <b>লাইফ টোকেন</b> ট্যাবে।</li>'+
'<li><b>📄 রেজাল্ট শিট</b> — পরীক্ষা শেষে সাথে সাথে পাবেন: মার্ক ডিস্ট্রিবিউশন, লাগা সময়, সঠিক/ভুল, উত্তর দেওয়া/না-দেওয়া, সঠিক উত্তর ও ব্যাখ্যা। রেজাল্ট সামারি ছবি (PNG) বা PDF হিসেবে, আর ডিটেইল আনসার শিট শুধু PDF হিসেবে ডাউনলোড ও শেয়ার করা যায় (ব্যাকগ্রাউন্ডে "Turing IT Job Solution" ওয়াটারমার্ক)।</li>'+
'<li><b>📋 রিপোর্ট</b> — পুরোনো রিপোর্ট এই ডিভাইসে সর্বোচ্চ ৩০ দিন সংরক্ষিত থাকে; <b>রিপোর্ট</b> ট্যাব থেকে আবার দেখা ও ডাউনলোড করা যায়।</li></ol>',
en:'<h3>🎯 Self Assessment (new)</h3><p>A timed MCQ test to check your preparation. Open it from the <b>🎯 Self Assessment</b> button in the sidebar. <button type="button" class="o" onclick="SelfAssessment.open()">🎯 Open now</button></p>'+
'<ol><li><b>Questions</b> — min 20, max 50. You choose the chapters; questions are picked at random from existing MCQs in them.</li>'+
'<li><b>Level</b> — time and marks are shown before you pick:<ul>'+
'<li><b>Easy</b>: 80% easy / 15% medium / 5% hard · 30 s per question · −0.25 per wrong · pass 50%</li>'+
'<li><b>Medium</b>: 70% medium / 20% easy / 10% hard · 25 s · −0.5 · pass 60%</li>'+
'<li><b>Hard</b>: 70% hard / 20% medium / 10% easy · 15 s · −0.75 · pass 70%</li></ul>Correct = +1 always; unanswered = 0.</li>'+
'<li><b>⚠️ Weak questions</b> — this option above the chapter list holds the questions in the MCQ portal’s <b>Next Read</b> (while Next Read tracking is ON). Pick <b>Weak only</b> or a <b>1:1 mix</b> with other questions. If there are too few weak questions the rest is filled from other questions. If not selected, weak questions never appear in the exam.</li>'+
'<li><b>Time</b> — total = questions × seconds per question. The exam ends automatically when time runs out and can be resumed after a refresh.</li>'+
'<li><b>Locked answers</b> — an answer cannot be changed once chosen.</li>'+
'<li><b>🛡 Life Token</b> — earned by passing. With a token you can reverse a wrong answer: max 2 reversals and 2 exams per token, valid 15 days. See the <b>Life Token</b> tab.</li>'+
'<li><b>📄 Result sheet</b> — instant: mark distribution, time taken, correct/wrong, answered/unanswered, correct answers and explanations. Download or share the summary as PNG/PDF and the detailed answer sheet as PDF only, with a "Turing IT Job Solution" watermark.</li>'+
'<li><b>📋 Reports</b> — kept on this device for up to 30 days; reopen them from the <b>Reports</b> tab.</li></ol>'};
window.addGuideFeature({id:'cloudsync',
bn:'<h3>☁️ Cloud Sync</h3><ul><li>যাচাই করা ইমেইলে লগইন করলে পড়ার অগ্রগতি, স্টার, রিভিশন ও অ্যাপের সেটিংস সিঙ্ক হয়। অফলাইনের পরিবর্তন ইন্টারনেট এলে যায়; <b>⟳ সিঙ্ক</b> চেপেও পাঠানো যায়।</li><li>রিড, স্টার, রিভিশন, MCQ চিহ্ন: এই ডিভাইসে ৩০ দিন, ক্লাউডে ৭ দিন। Next Read: ক্লাউডেও ৩০ দিন।</li><li>রিপোর্ট ফাইল: সর্বোচ্চ ১০টি, প্রতিটি ৩ MB; এই ডিভাইসে ৩০ দিন, ক্লাউডে ৭ দিন।</li></ul><h4>ক্লাউডে যায়</h4><ul><li>রিড/স্টার/রিভিশন</li><li>পড়ার সময়</li><li>Reminisce</li><li>MCQ চিহ্ন</li><li>MCQ যোগ/সম্পাদনা</li><li>সিলেবাস ও টিক</li><li>ফ্ল্যাশকার্ড অগ্রগতি</li><li>Next Read</li><li>সেটিংস</li><li>রিপোর্ট ফাইল</li><li>প্রোফাইল তথ্য</li><li>লগইন/লগআউটের মতো কার্যকলাপ লগ</li></ul><h4>এই সিঙ্কে যায় না</h4><ul><li>লিখিত প্রশ্নভাণ্ডারের অ্যাডমিন সম্পাদনা</li><li>অ্যাডমিন পাসকোড লক</li><li>ডেইলি পরীক্ষার ডিভাইসে রাখা অবস্থা</li></ul><ul><li>দুই ডিভাইসে একই ডেটা বদলালে কোনটি রাখবেন তা জিজ্ঞেস করা হয় (সেটিংসে নতুনটি থাকে)।</li><li>Cloud Sync স্থায়ী ব্যাকআপ নয়।</li></ul>',
en:'<h3>☁️ Cloud Sync</h3><h4>Sent to the cloud</h4><ul><li>read/star/revision marks</li><li>study time</li><li>Reminisce</li><li>MCQ marks</li><li>MCQ additions/edits</li><li>syllabus and ticks</li><li>flashcard progress</li><li>Next Read</li><li>settings</li><li>report files</li><li>profile details</li><li>activity logs such as login/logout</li></ul><h4>Not part of this sync</h4><ul><li>admin edits to the written question bank</li><li>the admin passcode lock</li><li>the daily exam state kept on the device</li></ul><ul><li>If the same data changed on two devices, you are asked which to keep (for settings the newer one wins).</li><li>Signing in with a verified email syncs study progress, stars, revision marks and app settings. Offline changes upload once you are online; you can also press the sync button.</li><li>Read, star, revision and MCQ marks: 30 days on this device, 7 days in the cloud. Next Read: 30 days in the cloud too.</li><li>Report files: up to 10, 3 MB each; 30 days on this device, 7 in the cloud.</li><li>Admin question-bank edits and the admin passcode lock do not sync.</li><li>Cloud Sync is not a permanent backup.</li></ul>'});
window.addGuideFeature({id:'newfeatures',
bn:'<h3>🗓 দৈনিক পরীক্ষা (নতুন)</h3><ul><li>🎯 Self Assessment খুলে <b>🗓 দৈনিক পরীক্ষা</b> ট্যাবে যান। প্রতিদিন সহজ, মাঝারি ও কঠিন, এই তিনটি ২০ মার্কের পরীক্ষা নিজে থেকেই তৈরি হয়।</li><li>বাংলাদেশ সময় রাত ১২:০০ থেকে ১১:৫৯:৫৯ পর্যন্ত চালু। দিন শেষে আগের প্রশ্নপত্র আর থাকে না। রাত ১২টায় চলমান পরীক্ষা নিজে থেকে জমা হয়।</li><li>প্রতিটি পরীক্ষা দিনে একবার। শুরু করতে ইন্টারনেট ও লগইন লাগে। লাইফ টোকেন ব্যবহার বা অর্জন হয় না।</li><li>সময়, নেগেটিভ মার্ক ও পাস মার্ক: সহজ ১০ মিনিট, −০.২৫, ৫০% · মাঝারি ৮:২০, −০.৫, ৬০% · কঠিন ৫ মিনিট, −০.৭৫, ৭০%।</li><li><b>📊 সবার পারফরম্যান্স</b> ড্যাশবোর্ডে অংশগ্রহণকারীদের নাম, মার্ক, সঠিক/ভুল, সময় ও ক্রম দেখা যায় (৩০ দিন পর্যন্ত)।</li><li>আপনার ফলাফল এই ডিভাইসে ৭ দিন, ক্লাউডে ৩০ দিন থাকে। প্রশ্নপত্রের রিপোর্ট জমা থাকে না; লাগলে ফলাফলের পর্দা থেকেই ডাউনলোড করুন।</li></ul><h3>⚡ Skim through</h3><ul><li>অধ্যায় বেছে দ্রুত রিভিশন। লিখিত প্রশ্নে মূল পয়েন্ট ও পুরো উত্তর, MCQ-তে সঠিক উত্তর ও ব্যাখ্যা। <b>বুঝেছি</b> টিক দিলে অগ্রগতি গোনা হয়।</li></ul><h3>✍️ শূন্যস্থান পূরণ</h3><ul><li>সাইডবার মেনু বা রেলের ✍️ থেকে খুলুন। উত্তরের মূল শব্দ, টেবিলের ঘর ও MCQ-র ব্যাখ্যা থেকে নিজে থেকে ফাঁকা তৈরি হয়।</li><li><b>⌨️ টাইপ:</b> লিখে <b>✔ যাচাই</b> দিন — সঠিক সবুজ, ভুল লাল (ছোট বানান ভুল ধরা হয়)। <b>👁 উত্তর</b> দিয়ে উত্তর দেখুন, <b>↺ আবার</b> দিয়ে নতুন করে চেষ্টা করুন। <b>👆 ট্যাপ:</b> ফাঁকায় চাপলে উত্তর দেখায়।</li><li>উৎস বাছুন: লিখিত উত্তর, MCQ ব্যাখ্যা, অথবা <b>❌ ভুল MCQ রিভিশন</b> — Next Read-এ জমা ভুল প্রশ্নগুলো (MCQ মোডে Next Read ট্র্যাকিং চালু থাকলে)। সেখানে <b>🗑</b> দিয়ে প্রশ্ন তালিকা থেকে সরানো যায়।</li><li>সব ফাঁকা ঠিক হলে বা <b>মনে আছে</b> টিক দিলে অগ্রগতি গোনা হয়।</li></ul><h3>⚖️ কম্পেয়ার কার্ড</h3><ul><li>“পার্থক্য লিখুন” ধরনের প্রশ্নের তুলনা-টেবিল থেকে তৈরি। দুই থেকে চারটি বিষয় পাশাপাশি দেখুন; সার্চে TCP, Stack ইত্যাদি খুঁজে কনফিউজিং জোড়া মেলান।</li><li><b>🙈 রিকল:</b> ঘরগুলো ঝাপসা হয়, চাপলে খোলে; কলামের নামে চাপলে পুরো কলাম লুকায় বা দেখায়।</li><li><b>🎯 প্র্যাকটিস:</b> একটি বৈশিষ্ট্য দেখে বলুন সেটি কোন বিষয়ের; স্কোর ও স্ট্রিক দেখা যায়। <b>বুঝেছি</b> টিক দিয়ে অগ্রগতি রাখুন।</li></ul><h3>📥 ডাউনলোডস</h3><ul><li>তৈরি করা PDF ও ছবি রিপোর্ট এক জায়গায় থাকে। দেখা, সেভ, একটি বা সব মোছা যায়।</li></ul><h3>♻️ রিসাইকেল বিন</h3><ul><li>মোছা Reminisce লগ ও পড়ার সময় পরের দিন রাত ১১:৫৯ পর্যন্ত ফিরিয়ে আনা যায়, তারপর স্থায়ীভাবে মুছে যায়।</li></ul><h3>📦 ডাটা মাইগ্রেশন</h3><ul><li>অন্য ডিভাইসে থাকা ৭ দিনের বেশি পুরনো ডেটা এই ডিভাইসে আনা যায়। ওই ডিভাইসে অ্যাপ খোলা ও লগইন থাকতে হবে।</li></ul>',
en:'<h3>🗓 Daily exam (new)</h3><ul><li>Open 🎯 Self Assessment, then the <b>🗓 দৈনিক পরীক্ষা</b> tab. Three 20-mark exams (easy, medium, hard) are generated every day.</li><li>Open 12:00 AM to 11:59:59 PM Bangladesh time. The old papers disappear when the day ends, and a running exam is submitted at midnight.</li><li>One attempt per level per day. Starting needs internet and login. Life Tokens are not used or earned.</li><li>Time, negative marking, pass mark: easy 10 min, −0.25, 50% · medium 8:20, −0.5, 60% · hard 5 min, −0.75, 70%.</li><li>The dashboard shows every participant’s name, marks, correct/wrong, time and rank for the last 30 days.</li><li>Your results stay 7 days on this device and 30 days in the cloud. Question reports are not saved; download from the result screen if needed.</li></ul><h3>⚡ Skim through</h3><ul><li>Fast chapter revision: key points and full answers for written questions, answer and explanation for MCQs. Tick <b>Got it</b> to track progress.</li></ul><h3>✍️ Fill in the blanks</h3><ul><li>Open it from the sidebar menu or the ✍️ rail icon. Blanks are made automatically from key terms in answers, table cells and MCQ explanations.</li><li><b>⌨️ Type:</b> fill in and press <b>✔ Check</b> — correct turns green, wrong red (small typos are accepted). <b>👁 Answers</b> shows them, <b>↺ Retry</b> starts over. <b>👆 Tap:</b> tap a blank to reveal it.</li><li>Pick a source: written answers, MCQ explanations, or <b>❌ Wrong-MCQ revision</b> — the questions saved in Next Read (when Next Read tracking is on in MCQ mode). Use <b>🗑</b> there to remove a question from the list.</li><li>Progress counts when every blank is right or you tick <b>Got it</b>.</li></ul><h3>⚖️ Compare cards</h3><ul><li>Built from the comparison tables of “differentiate” questions. See two to four topics side by side; search for TCP, Stack and similar confusing pairs.</li><li><b>🙈 Recall:</b> cells are blurred until you tap them; tap a column title to hide or show the whole column.</li><li><b>🎯 Practice:</b> read a feature and pick which topic it belongs to; score and streak are shown. Tick <b>Got it</b> to keep progress.</li></ul><h3>📥 Downloads</h3><ul><li>All generated PDF and image reports in one place; view, save or delete them.</li></ul><h3>♻️ Recycle Bin</h3><ul><li>Deleted Reminisce logs and reading times can be restored until 11:59 PM the next day.</li></ul><h3>📦 Data migration</h3><ul><li>Bring data older than 7 days from your other device; that device must have the app open and logged in.</li></ul>'});
window.addGuideFeature(SA_GUIDE);
function guideHTML(f){var en=false;try{en=(typeof LANG!=='undefined'&&LANG==='en')}catch(e){}return en?(f.en||f.bn):f.bn}
if(typeof showHelp==='function'){var origHelp=showHelp;window.showHelp=function(on){origHelp(on);if(!on)return;var b=$('helpBody');if(!b)return;var d=document.createElement('div');d.id='guideExtra';d.innerHTML='<hr>'+GUIDES.map(guideHTML).join('<hr>');b.appendChild(d)}}
function guideModal(){var m=document.createElement('div');m.className='sa-md';m.innerHTML='<div class="g"><div class="help-body">'+guideHTML(SA_GUIDE).replace(/<button[^>]*SelfAssessment\.open[^>]*>.*?<\/button>/,'')+'</div><div class="sa-row" style="justify-content:flex-end;margin-top:10px"><button class="sa-b" data-m="1">ঠিক আছে</button></div></div>';
 m.onclick=function(e){if(e.target===m||e.target.closest('[data-m]'))m.remove()};root.appendChild(m)}

/* ---------- init ---------- */
function init(){
 purge();buildShell();ready=true;
 var btn=$('mcqBtn'),nb2=document.createElement('button');nb2.id='saBtn';nb2.className=btn?btn.className:'o';nb2.style.cssText='width:100%;margin-top:6px';nb2.textContent='🎯 Self Assessment';
 if(btn&&btn.parentNode)btn.parentNode.insertBefore(nb2,btn.nextSibling);else{nb2.style.cssText='position:fixed;right:12px;bottom:12px;z-index:40';document.body.appendChild(nb2)}
 nb2.onclick=open;
 if(ACT&&Date.now()>=ACT.deadline)finish(true);
 setInterval(function(){if(ACT&&Date.now()>=ACT.deadline)finish(true)},5000);
 window.SelfAssessment={open:open,close:close,_t:{split:split,calc:calc,pickSet:pickSet,poolBy:poolBy,startExam:startExam,finish:finish,cfg:function(){return cfg},act:function(){return ACT},makePdf:makePdf,makePng:makePng,V:V}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
