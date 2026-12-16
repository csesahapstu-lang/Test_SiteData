/* Greeting quote card: device-time period, once per period per day, 5s.
   Quotes: fetched ONCE per day (4 quotes) from free DummyJSON API (no key),
   cached in localStorage for that day only. Offline same day -> cache.
   No cache / API fail / next day offline -> bundled Bengali fallback.
   No Firebase reads/writes. */
(function(){
'use strict';
var PERIODS=[
 {id:'morning',from:5,to:12,icon:'🌅',bn:'শুভ সকাল',en:'Good morning',theme:'আজ সারাদিনের জন্য অনুপ্রেরণা',quotes:[
  'আজকের ছোট্ট শুরুই আগামীকালের বড় সাফল্য।',
  'প্রতিদিন একটু এগিয়ে যাও, থেমে যেও না।',
  'সকালের মন সবচেয়ে পরিষ্কার — কঠিনটা এখনই ধরো।',
  'স্বপ্ন দেখা সহজ, আজ এক ধাপ এগিয়ে যাওয়াই আসল।']},
 {id:'noon',from:12,to:16,icon:'☀️',bn:'শুভ দুপুর',en:'Good noon',theme:'দিনের মাঝখানে এগিয়ে যাওয়ার শক্তি',quotes:[
  'অর্ধেক দিন গেছে, বাকি অর্ধেক তোমার হাতে।',
  'ক্লান্ত লাগলে বিরতি নাও, কিন্তু হাল ছেড়ো না।',
  'একটা একটা করে শেষ করো, পাহাড়ও ছোট লাগবে।',
  'আজকের পরিশ্রমই পরীক্ষার হলে আত্মবিশ্বাস।']},
 {id:'afternoon',from:16,to:19,icon:'🌇',bn:'শুভ বিকেল',en:'Good afternoon',theme:'দিন শেষের আগে ধরে রাখার ধৈর্য',quotes:[
  'দিন শেষ হওয়ার আগেই আজকের লক্ষ্যটা শেষ করো।',
  'ভুলগুলোই শেখার সবচেয়ে ভালো শিক্ষক।',
  'আরেকটু ধৈর্য, সাফল্য কাছেই আছে।',
  'Revision দিলে পড়া মনে গেঁথে যায়।']},
 {id:'night',from:19,to:29,icon:'🌙',bn:'শুভ রাত্রি',en:'Good night',theme:'সারাদিনের কাজের উপর শান্ত অনুপ্রেরণা',quotes:[
  'আজ যা শিখলে, ঘুমের মধ্যে তা গেঁথে যাবে।',
  'শান্ত মনেই সবচেয়ে ভালো পড়া হয়।',
  'কাল আবার নতুন সুযোগ, আজ বিশ্রামও জরুরি।',
  'সাফল্য তাদেরই, যারা প্রতিদিন ফিরে আসে।']}
];
/* Special days (Bangladesh): fixed dates every year + Eid dates per year.
   Eid dates are estimates from BD holiday lists; moon sighting can shift
   by a day, so update this table each year. Shown once that day, 5s,
   replacing that period's greeting so cards never stack. */
var SPECIAL_FIXED={
 '1-1':{id:'new-year',icon:'🎉',title:'নববর্ষের শুভেচ্ছা',msg:'নতুন বছর, নতুন লক্ষ্য — আজ থেকেই এক ধাপ এগিয়ে যাও।'},
 '2-21':{id:'shaheed',icon:'🕯️',title:'শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস',msg:'ভাষার জন্য প্রাণ দেওয়া শহীদদের প্রতি গভীর শ্রদ্ধা।',solemn:1},
 '3-26':{id:'independence',icon:'🇧🇩',title:'স্বাধীনতা দিবসের শুভেচ্ছা',msg:'স্বাধীনতা মানে নিজের ভবিষ্যৎ নিজে গড়ার সুযোগ — আজ পড়ায় মন দাও।'},
 '4-14':{id:'pohela-boishakh',icon:'🌼',title:'শুভ নববর্ষ — পহেলা বৈশাখ',msg:'নতুন বাংলা বছর শুরু হোক নতুন উদ্যমে, প্রতিদিন একটু করে এগিয়ে।'},
 '5-1':{id:'may-day',icon:'🛠️',title:'মে দিবসের শুভেচ্ছা',msg:'পরিশ্রমের মর্যাদা সবার উপরে — তোমার পড়ার পরিশ্রমও একদিন ফল দেবে।'},
 '8-15':{id:'mourning',icon:'🕯️',title:'জাতীয় শোক দিবস',msg:'গভীর শ্রদ্ধায় স্মরণ করি।',solemn:1},
 '12-16':{id:'victory',icon:'🇧🇩',title:'বিজয় দিবসের শুভেচ্ছা',msg:'বিজয় মানে শুধু পতাকা নয়, প্রতিদিন নিজের লক্ষ্যের দিকে এক ধাপ এগিয়ে যাওয়া।'},
 '12-25':{id:'christmas',icon:'🎄',title:'বড়দিনের শুভেচ্ছা',msg:'শান্তি আর আনন্দে ভরে উঠুক তোমার দিন।'}
};
var SPECIAL_EID={
 '2026-3-21':{id:'eid-fitr',icon:'🌙',title:'ঈদুল ফিতরের শুভেচ্ছা',msg:'ঈদ মোবারক! আনন্দ ভাগ করে নাও, তারপর নতুন উদ্যমে পড়ায় ফিরো।'},
 '2026-5-28':{id:'eid-adha',icon:'🌙',title:'ঈদুল আজহার শুভেচ্ছা',msg:'ঈদ মোবারক! ত্যাগের শিক্ষা জীবনের প্রতিটা কাজে লাগুক।'},
 '2027-3-10':{id:'eid-fitr',icon:'🌙',title:'ঈদুল ফিতরের শুভেচ্ছা',msg:'ঈদ মোবারক! আনন্দ ভাগ করে নাও, তারপর নতুন উদ্যমে পড়ায় ফিরো।'},
 '2027-5-17':{id:'eid-adha',icon:'🌙',title:'ঈদুল আজহার শুভেচ্ছা',msg:'ঈদ মোবারক! ত্যাগের শিক্ষা জীবনের প্রতিটা কাজে লাগুক।'},
 '2028-2-27':{id:'eid-fitr',icon:'🌙',title:'ঈদুল ফিতরের শুভেচ্ছা',msg:'ঈদ মোবারক! আনন্দ ভাগ করে নাও, তারপর নতুন উদ্যমে পড়ায় ফিরো।'},
 '2028-5-6':{id:'eid-adha',icon:'🌙',title:'ঈদুল আজহার শুভেচ্ছা',msg:'ঈদ মোবারক! ত্যাগের শিক্ষা জীবনের প্রতিটা কাজে লাগুক।'},
 '2029-2-15':{id:'eid-fitr',icon:'🌙',title:'ঈদুল ফিতরের শুভেচ্ছা',msg:'ঈদ মোবারক! আনন্দ ভাগ করে নাও, তারপর নতুন উদ্যমে পড়ায় ফিরো।'},
 '2029-4-25':{id:'eid-adha',icon:'🌙',title:'ঈদুল আজহার শুভেচ্ছা',msg:'ঈদ মোবারক! ত্যাগের শিক্ষা জীবনের প্রতিটা কাজে লাগুক।'}
};
function specialFor(d){
 var md=(d.getMonth()+1)+'-'+d.getDate();
 return SPECIAL_EID[d.getFullYear()+'-'+md]||SPECIAL_FIXED[md]||null;
}
var CACHE_KEY='turingGreetQuotes_v1';
function periodFor(h){for(var i=0;i<PERIODS.length;i++){var p=PERIODS[i];var hh=h<5?h+24:h;if(hh>=p.from&&hh<p.to)return p}return PERIODS[3]}
function dayKey(d){return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function esc(s){return String(s||'').replace(/[<>&"]/g,'')}
function name(){try{var p=JSON.parse(localStorage.getItem('turingProfile_v1')||'{}');return p.name||''}catch(e){return ''}}
function readCache(today){
 try{var c=JSON.parse(localStorage.getItem(CACHE_KEY)||'null');
  if(c&&c.date===today&&c.quotes&&c.quotes.length===4)return c;
  if(c&&c.date!==today)localStorage.removeItem(CACHE_KEY); /* only one day kept */
 }catch(e){}
 return null;
}
function fetchDaily(today,now){
 var doy=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5);
 var skip=(doy*4)%1400;
 var ctrl=('AbortController' in window)?new AbortController():null;
 var timer=ctrl?setTimeout(function(){ctrl.abort()},3500):null;
 return fetch('https://dummyjson.com/quotes?limit=4&skip='+skip+'&select=quote,author',
   ctrl?{signal:ctrl.signal}:undefined)
  .then(function(r){if(timer)clearTimeout(timer);if(!r.ok)throw 0;return r.json()})
  .then(function(d){
   var qs=(d&&d.quotes||[]).filter(function(x){return x&&x.quote})
     .map(function(x){return {q:String(x.quote).slice(0,220),a:String(x.author||'').slice(0,60)}});
   if(qs.length<4)throw 0;
   var c={date:today,source:'dummyjson',quotes:qs.slice(0,4)};
   try{localStorage.setItem(CACHE_KEY,JSON.stringify(c))}catch(e){}
   return c;
  });
}
function render(p,quote,author){
 var n=name();
 var el=document.createElement('div');
 el.setAttribute('role','status');
 el.style.cssText='position:fixed;left:50%;top:18px;transform:translateX(-50%) translateY(-16px);z-index:9998;max-width:min(92vw,420px);background:var(--card,#1c2333);color:var(--fg,#f2f4f8);border:1px solid rgba(212,175,55,.55);border-radius:18px;padding:16px 20px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.45);opacity:0;transition:opacity .45s,transform .45s;cursor:pointer;font-family:inherit';
 el.innerHTML='<div style="font-size:26px">'+p.icon+'</div>'
  +'<div style="font-size:19px;font-weight:700;margin:4px 0">'+p.bn+(n?', '+esc(n):'')+'!</div>'
  +'<div style="font-size:12px;opacity:.7;margin-bottom:6px">'+p.theme+'</div>'
  +'<div style="font-size:14px;opacity:.92;line-height:1.55">“'+esc(quote)+'”</div>'
  +(author?'<div style="font-size:12px;opacity:.65;margin-top:4px">— '+esc(author)+'</div>':'');
 document.body.appendChild(el);
 requestAnimationFrame(function(){el.style.opacity='1';el.style.transform='translateX(-50%) translateY(0)'});
 var gone=false;
 function hide(){if(gone)return;gone=true;el.style.opacity='0';el.style.transform='translateX(-50%) translateY(-16px)';setTimeout(function(){el.remove()},500)}
 el.addEventListener('click',hide);
 setTimeout(hide,10000);
}
function renderSpecial(sp,quote,author){
 var n=name();
 var el=document.createElement('div');
 el.setAttribute('role','status');
 var bg=sp.solemn?'#f4f4f2':'#f7f3e8',fg=sp.solemn?'#2b2b2b':'#14532d',line=sp.solemn?'#9a9a94':'#c9a227';
 el.style.cssText='position:fixed;left:50%;top:18px;transform:translateX(-50%) translateY(-16px);z-index:9998;max-width:min(92vw,420px);background:'+bg+';color:'+fg+';border:1px solid '+line+';border-radius:18px;padding:20px 24px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.45);opacity:0;transition:opacity .45s,transform .45s;cursor:pointer;font-family:Georgia,"Noto Serif Bengali",serif';
 el.innerHTML='<div style="font-size:28px">'+sp.icon+'</div>'
  +'<div style="font-size:20px;font-weight:700;margin:6px 0 2px">'+esc(sp.title)+(n?', '+esc(n):'')+'</div>'
  +'<div style="width:56px;height:1px;background:'+line+';margin:8px auto"></div>'
  +'<div style="font-size:14.5px;line-height:1.6">'+esc(sp.msg)+'</div>'
  +(quote?'<div style="font-size:12.5px;opacity:.75;line-height:1.5;margin-top:8px">“'+esc(quote)+'”'+(author?' — '+esc(author):'')+'</div>':'')
  +'<div style="font-size:10px;letter-spacing:3px;opacity:.6;margin-top:12px">TURING · IT JOB SOLUTION</div>';
 document.body.appendChild(el);
 requestAnimationFrame(function(){el.style.opacity='1';el.style.transform='translateX(-50%) translateY(0)'});
 var gone=false;
 function hide(){if(gone)return;gone=true;el.style.opacity='0';el.style.transform='translateX(-50%) translateY(-16px)';setTimeout(function(){el.remove()},500)}
 el.addEventListener('click',hide);
 setTimeout(hide,10000);
}
function show(){
 var now=new Date(),p=periodFor(now.getHours()),today=dayKey(now);
 var sp=specialFor(now);
 if(sp){
  var skey='turingSpecial_'+today+'_'+sp.id;
  var seen=false;
  try{seen=!!localStorage.getItem(skey);if(!seen)localStorage.setItem(skey,'1')}catch(e){}
  if(!seen){
   /* special card replaces this period's greeting: no stacking */
   try{localStorage.setItem('turingGreet_'+today+'_'+p.id,'1')}catch(e){}
   var sidx=PERIODS.indexOf(p),scache=readCache(today);
   if(scache){renderSpecial(sp,scache.quotes[sidx].q,scache.quotes[sidx].a);return}
   if(!window.fetch||(navigator&&navigator.onLine===false)){renderSpecial(sp,'','');return}
   fetchDaily(today,now).then(function(c){renderSpecial(sp,c.quotes[sidx].q,c.quotes[sidx].a)},
     function(){renderSpecial(sp,'','')});
   return;
  }
 }
 var key='turingGreet_'+today+'_'+p.id;
 try{if(localStorage.getItem(key))return;localStorage.setItem(key,'1')}catch(e){}
 var idx=PERIODS.indexOf(p);
 var cache=readCache(today);
 if(cache){render(p,cache.quotes[idx].q,cache.quotes[idx].a);return}
 var doy=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5);
 var fallback=function(){render(p,p.quotes[(doy+idx)%p.quotes.length],'')};
 if(!window.fetch||(navigator&&navigator.onLine===false)){fallback();return}
 fetchDaily(today,now).then(function(c){render(p,c.quotes[idx].q,c.quotes[idx].a)},fallback);
}
function init(){setTimeout(show,1400)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.GreetingQuote={periodFor:periodFor,show:show,PERIODS:PERIODS,readCache:readCache,CACHE_KEY:CACHE_KEY,specialFor:specialFor,SPECIAL_FIXED:SPECIAL_FIXED,SPECIAL_EID:SPECIAL_EID};
})();
