(function(){
 'use strict';
 var nav=document.getElementById('glossyNav');
 var rail=document.getElementById('appRail');
 var peek=document.getElementById('railPeek');
 var body=document.body;
 if(!nav||!rail)return;
 var brand=rail.querySelector('.rail-brand');
 var header=document.querySelector('header');

 var RAIL_KEY='itqa_rail_on';
 /* নেভিগেশন সবসময় সবার ওপরে: কিছু মডিউলের z-index রেল/ড্রয়ারের চেয়ে বেশি ছিল,
    তাই মডিউলে ঢুকলে শুধু hide হ্যান্ডেল দেখাত, সাইডবার ঢাকা পড়ত। */
 (function(){var st=document.createElement('style');st.id='navForegroundCss';
  st.textContent='header#studyDrawer,header{z-index:2147482900!important}'
   +'#scrim{z-index:2147482850!important}'
   +'#appRail{z-index:2147482950!important}'
   +'#railPeek,#sideHandle{z-index:2147482960!important}';
  document.head.appendChild(st);})();
 function placePeek(on){
  if(!peek)return;
  if(on){
   peek.style.removeProperty('width');
   /* মোবাইল/ট্যাবে কোনো CSS যেন হ্যান্ডেলকে scale(0) করে লুকাতে না পারে */
   if(window.matchMedia('(max-width:1099px)').matches)peek.style.setProperty('transform','translateY(-50%)','important');
   else peek.style.removeProperty('transform');
   /* রেল খোলা থাকলেও পিক বাটন দেখা যাবে, রেলের ঠিক পাশে */
   var rr=rail.getBoundingClientRect();
   var w=(rr&&rr.right)?rr.right:70;
   peek.style.setProperty('display','flex','important');
   peek.style.setProperty('visibility','visible','important');
   peek.style.setProperty('opacity','1','important');
   peek.style.setProperty('pointer-events','auto','important');
   peek.style.setProperty('left',(w+2)+'px','important');
   peek.style.setProperty('right','auto','important');
   peek.style.setProperty('z-index','2147482900','important');
  }else{
   /* রেল লুকানো থাকলে বাঁ কিনারায় হ্যান্ডেল সবসময় থাকবে, যাতে ফিরিয়ে আনা যায় */
   [['display','flex'],['visibility','visible'],['opacity','1'],['pointer-events','auto'],['left','0px'],['right','auto'],['width','18px'],['transform','translateY(-50%)'],['z-index','2147482900']].forEach(function(p){peek.style.setProperty(p[0],p[1],'important')});
  }
 }
 function setRail(on,remember){
  on=!!on;
  body.classList.toggle('rail-on',on);
  if(peek){
   peek.setAttribute('aria-expanded',on?'true':'false');
   peek.setAttribute('aria-label',on?'মেনু আইকন লুকান':'মেনু আইকন দেখান');
   peek.title=on?'মেনু লুকান':'মেনু';
  }
  if(on){rail.removeAttribute('hidden');rail.setAttribute('aria-hidden','false')}
  else{rail.setAttribute('hidden','');rail.setAttribute('aria-hidden','true')}
  if(on)rail.style.removeProperty('display');else rail.style.setProperty('display','none','important');
  placePeek(on);
  dockModule();
  if(remember){try{localStorage.setItem(RAIL_KEY,on?'1':'0')}catch(e){}}
 }
 function isDesktop(){return window.matchMedia('(min-width:1100px)').matches}
 function sidebarVisible(){
  return isDesktop()?!body.classList.contains('side-off'):body.classList.contains('menu');
 }
 function syncBrand(){
  if(!brand)return;
  var open=sidebarVisible();
  brand.textContent=open?'×':'T';
  brand.setAttribute('aria-label',open?'সাইডবার লুকান':'সাইডবার দেখান');
  brand.setAttribute('aria-expanded',open?'true':'false');
  brand.title=open?'সাইডবার লুকান':'সাইডবার দেখান';
 }
 function setDrawer(open){
  open=!!open;
  body.classList.toggle('menu',open);
  if(open)body.classList.remove('side-off');
  syncBrand();
 }
 function closeDrawer(){setDrawer(false)}
 function openDrawer(){setDrawer(true)}
 /* উপরের T আইকন: ডেস্কটপে সাইডবার pinned থাকে, তাই side-off টগল করতে হয়;
    ছোট স্ক্রিনে drawer (menu) টগল হয়। দুই ক্ষেত্রেই T রেলেই থাকে, আবার চাপা যায়। */
 function toggleSidebar(){
  if(isDesktop()){
   var off=body.classList.toggle('side-off');
   body.classList.toggle('menu',!off);
   if(!off)showPanel('nav');
  }else if(body.classList.contains('menu')){
   closeDrawer();
  }else{
   openDrawer();showPanel('nav');
  }
  syncBrand();dockModule();
 }
 function click(id){var e=document.getElementById(id);if(e)e.click();return e}
 function scrollToTarget(target){
  if(!target)return;
  try{target.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){try{target.scrollIntoView()}catch(e2){}}
 }
 function callSetPart(p){try{if(typeof window.setPart==='function')window.setPart(p)}catch(e){}}

 function isMcqMode(){
  var p=document.getElementById('mcqPanel');
  return !!(p && !p.hidden);
 }

 /* Next Read (wrong): শুধু MCQ মোডে সক্রিয়; অন্য সময় ফ্রিজ + ক্লিকে টোস্ট */
 var wrongToast=null,wrongToastT=null;
 function toastMsg(m){
  try{
   if(!wrongToast){wrongToast=document.createElement('div');wrongToast.setAttribute('role','status');
    wrongToast.style.cssText='position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(20,20,25,.92);color:#fff;padding:10px 16px;border-radius:999px;font-size:14px;z-index:2147483000;max-width:88vw;text-align:center;pointer-events:none;transition:opacity .25s';
    document.body.appendChild(wrongToast)}
   wrongToast.textContent=m;wrongToast.style.opacity='1';clearTimeout(wrongToastT);
   wrongToastT=setTimeout(function(){wrongToast.style.opacity='0'},2400);
  }catch(e){}
 }
 function syncWrongState(){
  var on=isMcqMode();
  document.querySelectorAll('[data-go="wrong"]').forEach(function(b){
   b.classList.toggle('is-frozen',!on);
   b.setAttribute('aria-disabled',on?'false':'true');
  });
 }
 (function(){
  var st=document.createElement('style');
  st.textContent='[data-go="wrong"].is-frozen{opacity:.4;filter:grayscale(.8);cursor:not-allowed}';
  document.head.appendChild(st);
  var p=document.getElementById('mcqPanel');
  if(p&&window.MutationObserver)new MutationObserver(syncWrongState).observe(p,{attributes:true,attributeFilter:['hidden','class','style']});
  document.addEventListener('click',function(){setTimeout(syncWrongState,60)},true);
  syncWrongState();
  window.addEventListener('load',syncWrongState);
 })();

 /* Show only Written OR MCQ filter/progress buckets */
 function syncModeBuckets(){
  var mcq=isMcqMode();
  var fw=document.getElementById('sideFiltersWritten');
  var fm=document.getElementById('sideFiltersMcq');
  var pw=document.getElementById('sideProgressWritten');
  var pm=document.getElementById('sideProgressMcq');
  if(fw){fw.hidden=!mcq?false:true; fw.style.display=mcq?'none':'flex'}
  if(fm){fm.hidden=mcq?false:true; fm.style.display=mcq?'flex':'none'}
  if(pw){pw.hidden=!mcq?false:true; pw.style.display=mcq?'none':'flex'}
  if(pm){pm.hidden=mcq?false:true; pm.style.display=mcq?'flex':'none'}
  var hint=document.getElementById('sideFilterHint');
  if(hint)hint.textContent=mcq?'এখন MCQ ফিল্টার দেখানো হচ্ছে':'এখন Written ফিল্টার দেখানো হচ্ছে';
 }

 function showPanel(name){
  var panels=header?header.querySelectorAll('.sp'):[];
  panels.forEach(function(p){
   var on=p.getAttribute('data-sp')===name;
   p.classList.toggle('on',on);
   if(on)p.removeAttribute('hidden'); else p.setAttribute('hidden','');
  });
  rail.querySelectorAll('[data-go]').forEach(function(x){
   x.classList.toggle('active', x.getAttribute('data-go')===name);
  });
  if(name==='search'||name==='filters'||name==='progress'||name==='wrong')syncModeBuckets();
  if(header)header.scrollTop=0;
 }

 function markNavActive(key,btn){
  nav.querySelectorAll('.gn-item,.gn-child').forEach(function(x){
   x.classList.toggle('active',btn?x===btn:x.getAttribute('data-go')===key);
  });
 }

 function go(key,btn){
  if(!MODULES.hasOwnProperty(key))closeAllModules(null);
  markNavActive(key,btn);
  if(key==='home'){
   closeDrawer();window.scrollTo({top:0,behavior:'smooth'});return;
  }
  if(key==='written'||key==='written-py'||key==='written-cm'){
   closeDrawer();
   click('swBook');
   if(key==='written-py')setTimeout(function(){callSetPart('py')},30);
   else if(key==='written-cm')setTimeout(function(){callSetPart('cm')},30);
   setTimeout(function(){scrollToTarget(document.getElementById('list')||document.getElementById('modeSw'))},50);
   return;
  }
  if(key==='mcq'||key==='mcq-py'||key==='mcq-cm'||key==='mcq-website'){
   closeDrawer();
   click('swMcq');
   if(key!=='mcq'){
    var part=key==='mcq-py'?'py':key==='mcq-cm'?'cm':'website';
    setTimeout(function(){callSetPart(part)},80);
   }
   setTimeout(function(){scrollToTarget(document.getElementById('mcqPanel')||document.getElementById('mcqList')||document.getElementById('modeSw'))},50);
   return;
  }
  if(key==='help'){
   closeDrawer();click('helpBtn');
   scrollToTarget(document.getElementById('helpPanel'));
   return;
  }
  if(key==='self'){
   closeDrawer();
   try{
    if(window.SelfAssessment&&typeof window.SelfAssessment.open==='function')window.SelfAssessment.open();
    else click('saBtn');
   }catch(e){click('saBtn')}
   return;
  }
  if(key==='syllabus'){
   closeDrawer();
   try{
    if(window.SylAPI&&typeof window.SylAPI.open==='function')window.SylAPI.open();
    else click('sylBtn');
   }catch(e){click('sylBtn')}
   return;
  }
  if(key==='search'){
   setRail(true);openDrawer();showPanel('search');
   var s=document.getElementById('s');
   if(s){try{s.focus({preventScroll:true})}catch(e){try{s.focus()}catch(e2){}}}
   return;
  }
  if(key==='filters'||key==='progress'){
   markNavActive('search',null);setRail(true);openDrawer();showPanel('search');return;
  }
  if(key==='logic'){
   closeDrawer();
   try{
    if(window.LogicPuzzle&&typeof window.LogicPuzzle.open==='function')window.LogicPuzzle.open();
    else toastMsg('লজিক পাজল লোড হয়নি। পেজ রিফ্রেশ করো।');
   }catch(e){toastMsg('লজিক পাজল খুলতে সমস্যা হয়েছে। পেজ রিফ্রেশ করো।')}
   return;
  }
  if(key==='skim'){
   closeDrawer();
   try{if(window.SkimThrough&&typeof window.SkimThrough.open==='function')window.SkimThrough.open()}catch(e){}
   return;
  }
  if(key==='cloze'){
   closeDrawer();
   try{if(window.ClozeMode&&typeof window.ClozeMode.open==='function')window.ClozeMode.open()}catch(e){}
   return;
  }
  if(key==='compare'){
   closeDrawer();
   try{if(window.CompareCards&&typeof window.CompareCards.open==='function')window.CompareCards.open()}catch(e){}
   return;
  }
  if(key==='visual'){
   closeDrawer();
   try{if(window.VisualizationLab&&typeof window.VisualizationLab.open==='function')window.VisualizationLab.open()}catch(e){}
   return;
  }
  if(key==='explorer'){
   closeDrawer();
   if(window.SylExplorer)window.SylExplorer.open();
   else toastMsg('সিলেবাস এক্সপ্লোরার লোড হয়নি। পেজ রিফ্রেশ করো।');
   return;
  }
  if(key==='flashcards'){
   closeDrawer();
   try{
    if(window.Flashcards&&typeof window.Flashcards.open==='function')window.Flashcards.open();
    else click('fcBtn');
   }catch(e){click('fcBtn')}
   return;
  }
  if(key==='wrong'){
   if(!isMcqMode()){
    syncWrongState();
    toastMsg(LANG==='en'?'Next Read works only in MCQ mode. Switch to MCQ on the homepage.':'Next Read শুধু MCQ মোডে কাজ করে। হোমপেজে MCQ চালু করুন।');
    return;
   }
   setRail(true);openDrawer();showPanel('wrong');
   setTimeout(function(){scrollToTarget(document.getElementById('nrBar')||document.getElementById('sideWrong'))},80);
   return;
  }
  if(key==='reminisce'){setRail(true);openDrawer();showPanel('reminisce');return}
  if(key==='daily'){setRail(true);openDrawer();showPanel('daily');return}
  if(key==='missions'){
   closeDrawer();
   try{if(window.Missions&&typeof window.Missions.open==='function')window.Missions.open();else toastMsg('মিশন ও যাত্রা লোড হয়নি। পেজ রিফ্রেশ করো।')}catch(e){toastMsg('মিশন ও যাত্রা খুলতে সমস্যা হয়েছে। পেজ রিফ্রেশ করো।')}
   return;
  }
  if(key==='interactive'){
   closeDrawer();
   try{if(window.Interactive&&typeof window.Interactive.open==='function')window.Interactive.open();else toastMsg('ইন্টার‌্যাক্টিভ লোড হয়নি। পেজ রিফ্রেশ করো।')}catch(e){toastMsg('ইন্টার‌্যাক্টিভ খুলতে সমস্যা হয়েছে। পেজ রিফ্রেশ করো।')}
   return;
  }
  if(key==='plan'){
   closeDrawer();
   try{if(window.StudyPlan&&typeof window.StudyPlan.open==='function')window.StudyPlan.open();else toastMsg('স্টাডি প্ল্যান লোড হয়নি। পেজ রিফ্রেশ করো।')}catch(e){toastMsg('স্টাডি প্ল্যান খুলতে সমস্যা হয়েছে। পেজ রিফ্রেশ করো।')}
   return;
  }
  if(key==='blog'){
   closeDrawer();
   try{if(window.Blog&&typeof window.Blog.open==='function')window.Blog.open();else toastMsg('ব্লগ লোড হয়নি। পেজ রিফ্রেশ করো।')}catch(e){toastMsg('ব্লগ খুলতে সমস্যা হয়েছে। পেজ রিফ্রেশ করো।')}
   return;
  }
  if(key==='circulars'){
   closeDrawer();
   try{if(window.Circulars&&typeof window.Circulars.open==='function')window.Circulars.open()}catch(e){}
   return;
  }
  if(key==='settings'){setRail(true);openDrawer();showPanel('settings');return}
  if(key==='admin'){
   if(!(window.ITQA_ADMIN_OK&&window.ITQA_ADMIN_OK())){closeDrawer();return}
   setRail(true);openDrawer();showPanel('admin');
   var lg=document.getElementById('lg');if(lg&&!(typeof admin!=='undefined'&&admin))lg.hidden=false;
   return;
  }
  if(key==='account'){
   setRail(true);openDrawer();showPanel('account');
   var ar=document.getElementById('acctRow');if(ar)ar.hidden=false;
   return;
  }
  setRail(true);openDrawer();showPanel('nav');
 }

 /* ===== মডিউল: আইকনে অন/অফ, রেল সবসময় দৃশ্যমান ===== */
 var MODULES={missions:'Missions',interactive:'Interactive',plan:'StudyPlan',blog:'Blog',circulars:'Circulars',syllabus:'SylAPI',flashcards:'Flashcards',self:'SelfAssessment',skim:'SkimThrough',cloze:'ClozeMode',compare:'CompareCards',visual:'VisualizationLab',logic:'LogicPuzzle',explorer:'SylExplorer',yt:'YtTutorials',help:null};
 var current=null; /* {key, el, style} */

 function shown(el){
  if(!el||!el.isConnected||!el.getClientRects().length)return false;
  var c=getComputedStyle(el);
  return c.display!=='none'&&c.visibility!=='hidden'&&c.opacity!=='0';
 }
 function candidates(){
  return Array.prototype.filter.call(document.querySelectorAll('body *'),function(el){
   if(el===rail||el===peek||el===header||el.id==='scrim'||rail.contains(el)||(header&&header.contains(el)))return false;
   if(!shown(el))return false;
   var r=el.getBoundingClientRect();
   if(r.width<innerWidth*0.5||r.height<120)return false;
   return getComputedStyle(el).position==='fixed'||el.tagName==='DIALOG'||/panel|overlay|modal|lab|view|mode/i.test(el.id+' '+el.className);
  });
 }
 function undock(){
  if(!current||!current.el||current.style===null)return;
  current.el.style.cssText=current.style;current.style=null;
 }
 /* ফুল-স্ক্রিন মডিউলকে রেলের ডান পাশে বসানো, যাতে রেল ঢাকা না পড়ে */
 function dockModule(){
  if(!current||!current.el)return;
  undock();
  var el=current.el;
  if(!body.classList.contains('rail-on')||getComputedStyle(el).position!=='fixed')return;
  var w=Math.ceil(rail.getBoundingClientRect().right);
  /* sidebar unhide (desktop pinned) থাকলে মডিউল তার পাশে বসবে, নিচে ঢাকা পড়বে না */
  if(isDesktop()&&sidebarVisible()&&header){
   var hr=header.getBoundingClientRect();
   if(hr&&hr.right>w)w=Math.ceil(hr.right)+8;
  }
  current.style=el.style.cssText;
  el.style.setProperty('left',w+'px','important');
  el.style.setProperty('right','0','important');
  el.style.setProperty('width','auto','important');
  el.style.setProperty('max-width','none','important');
  /* গাইডের CSS-এ রেলের জন্য আলাদা padding আছে; ডক করলে সেটা দ্বিগুণ ফাঁকা হয় */
  if(el.id==='guideRoot')el.style.setProperty('padding-left','0px','important');
 }
 function closeModule(){
  var m=current;if(!m)return;
  var el=m.el&&shown(m.el)?m.el:moduleEl(m.key);
  undock();current=null;
  var api=window[MODULES[m.key]];
  if(m.key==='help'){
   var gx=el&&el.querySelector('[data-g="x"],#helpClose');
   if(gx)gx.click(); else if(el){el.hidden=true;body.style.overflow=''}
  }
  else if(api&&typeof api.close==='function'){try{api.close()}catch(e){}}
  else if(el&&typeof el.close==='function'&&el.tagName!=='DIALOG'){try{el.close()}catch(e){}}
  if(el&&shown(el)){
   var x=Array.prototype.filter.call(el.querySelectorAll('button,[role="button"]'),function(b){
    var t=(b.textContent||'').trim();
    var a=(b.id+' '+b.className+' '+(b.getAttribute('aria-label')||'')+' '+(b.title||''));
    return /^[×✕✖⨯]/.test(t)||/^(বন্ধ|Close)/i.test(t)||/close|বন্ধ/i.test(a)||b.hasAttribute('data-close');
   })[0];
   if(x)x.click();
   if(el.isConnected&&el.classList&&(el.classList.contains('smx')||el.classList.contains('skim-md'))){el.remove();body.style.overflow=''}
  }
  if(el&&shown(el))document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  if(el&&shown(el)){
   if(el.tagName==='DIALOG'&&el.open)el.close();
   else if(el.classList&&(el.classList.contains('smx')||el.classList.contains('skim-md')))el.remove();
   else{el.hidden=true;el.style.display='none';m.forced=true;hiddenByUs.push(el)}
   document.documentElement.style.overflow='';body.style.overflow='';
  }
  rail.querySelectorAll('[data-go="'+m.key+'"]').forEach(function(b){b.classList.remove('active')});
  nav.querySelectorAll('[data-go="'+m.key+'"]').forEach(function(b){b.classList.remove('active')});
 }
 var hiddenByUs=[];
 var KNOWN={missions:'#misRoot',interactive:'#intRoot',plan:'#planRoot',blog:'#blogRoot',circulars:'#circRoot',flashcards:'#fcRoot',syllabus:'#sylRoot',self:'#saRoot',skim:'.skim-md',cloze:'.smx',compare:'.smx',visual:'.vis-md',logic:'#lpRoot',explorer:'#sxRoot',yt:'#ytRoot',help:'#guideRoot,#helpPanel'};
 function moduleEl(key){
  if(current&&current.key===key&&current.el&&shown(current.el))return current.el;
  var sel=KNOWN[key];if(!sel)return null;
  var list=Array.prototype.filter.call(document.querySelectorAll(sel),shown);
  return list[0]||null;
 }
 function moduleOpen(key){return !!moduleEl(key)}
 /* যেকোনো আইকন/অপশনে যাওয়ার আগে খোলা সব মডিউল বন্ধ — ভেতরের tab/card থেকে
    খোলা মডিউল (explorer/tutorial) current-এ না থাকলেও যেন background-এ না থাকে। */
 function closeAllModules(exceptKey){
  Object.keys(MODULES).forEach(function(k){
   if(k===exceptKey)return;
   var el=moduleEl(k);if(!el)return;
   var keep=current;
   current={key:k,el:el,style:(keep&&keep.key===k)?keep.style:null};
   closeModule();
   if(keep&&keep.key!==k&&moduleOpen(keep.key))current=keep;
  });
  /* cloze/compare-এর ভাগ করা .smx ও skim আলাদা করে নিশ্চিত বন্ধ */
  if(exceptKey!=='cloze'&&exceptKey!=='compare')
   document.querySelectorAll('.smx').forEach(function(el){if(shown(el)){el.remove();body.style.overflow=''}});
  if(exceptKey!=='skim')
   document.querySelectorAll('.skim-md').forEach(function(el){if(shown(el)){el.remove();body.style.overflow=''}});
  if(!exceptKey||!moduleOpen(exceptKey))current=null;
 }
 function watchOpen(key,before){
  var mine=current={key:key,el:null,style:null};
  [60,250,700,1500,3000,6000].forEach(function(ms){
   setTimeout(function(){
    if(current!==mine||mine.el)return;
    var known=KNOWN[key];
    var list=known?Array.prototype.filter.call(document.querySelectorAll(known),shown):candidates();
    var fresh=list.filter(function(el){return before.indexOf(el)<0});
    if(!fresh.length)return;
    mine.el=fresh[0];dockModule();
    rail.querySelectorAll('[data-go]').forEach(function(b){b.classList.toggle('active',b.getAttribute('data-go')===key)});
   },ms);
  });
 }
 /* capture ফেজ: মডিউলের নিজের হ্যান্ডলারের আগেই চলে।
    সব আইকন toggle: একই আইকনে আবার চাপলে ওই মডিউল/প্যানেল বন্ধ, অন্য আইকনে আগেরটা বন্ধ হয়ে নতুনটা খোলে। */
 var PANELS={search:'search',settings:'settings',account:'account',reminisce:'reminisce',daily:'daily',wrong:'wrong',admin:'admin',filters:'search',progress:'search'};
 var lastMode=null;
 document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('#appRail [data-go], #glossyNav [data-go]');
  if(!b)return;
  var key=b.getAttribute('data-go');
  if(MODULES.hasOwnProperty(key)){
   lastMode=null;
   var openEl=moduleEl(key);
   /* cloze/compare একই .smx শেয়ার করে: অন্য মোড খোলা থাকলে সেটা বন্ধ করে নতুনটা খুলবে */
   var sameOpen=openEl&&(!current||current.key===key||(key!=='cloze'&&key!=='compare'));
   if(sameOpen){
    e.preventDefault();e.stopImmediatePropagation();
    current={key:key,el:openEl,style:current&&current.key===key?current.style:null};
    closeModule();closeDrawer();return;
   }
   closeAllModules(key);
   hiddenByUs.splice(0).forEach(function(el){el.hidden=false;el.style.display=''});
   rail.querySelectorAll('[data-go]').forEach(function(x){x.classList.toggle('active',x.getAttribute('data-go')===key)});
   watchOpen(key,candidates());
   return;
  }
  closeAllModules(null);
  if(PANELS.hasOwnProperty(key)){
   lastMode=null;
   var sp=header&&header.querySelector('.sp.on');
   var panelOpen=sidebarVisible()&&sp&&sp.getAttribute('data-sp')===PANELS[key];
   if(panelOpen){
    e.preventDefault();e.stopImmediatePropagation();
    showPanel('nav');
    if(isDesktop()){body.classList.add('side-off');body.classList.remove('menu');syncBrand()}
    else closeDrawer();
    rail.querySelectorAll('[data-go]').forEach(function(x){x.classList.toggle('active',x.getAttribute('data-go')==='home')});
    markNavActive('home',null);
   }
   return;
  }
  /* home / written / mcq (+ sub-part): একইটা আবার চাপলে হোমে ফিরে যাবে */
  if(key!=='home'&&lastMode===key){
   e.preventDefault();e.stopImmediatePropagation();lastMode=null;
   markNavActive('home',null);
   rail.querySelectorAll('[data-go]').forEach(function(x){x.classList.toggle('active',x.getAttribute('data-go')==='home')});
   if(isDesktop()){body.classList.add('side-off');body.classList.remove('menu');syncBrand()}else closeDrawer();
   window.scrollTo({top:0,behavior:'smooth'});
   return;
  }
  if(key==='home'&&isDesktop()&&sidebarVisible()&&lastMode==='home'){
   e.preventDefault();e.stopImmediatePropagation();lastMode=null;
   body.classList.add('side-off');body.classList.remove('menu');syncBrand();
   window.scrollTo({top:0,behavior:'smooth'});
   return;
  }
  lastMode=key;
 },true);
 window.addEventListener('resize',dockModule);

 if(peek)peek.addEventListener('click',function(e){
  e.preventDefault();e.stopPropagation();
  if(body.classList.contains('rail-on')){closeDrawer();setRail(false,true)}
  else setRail(true,true);
 });
 var hideBtn=document.getElementById('railHide');
 if(hideBtn)hideBtn.addEventListener('click',function(e){
  e.preventDefault();e.stopPropagation();closeDrawer();setRail(false,true);
 });

 rail.addEventListener('click',function(e){
  var b=e.target.closest('[data-open-menu]');
  if(b){toggleSidebar();return}
  b=e.target.closest('[data-go]');
  if(b)go(b.getAttribute('data-go'),null);
 });
 nav.addEventListener('click',function(e){
  var b=e.target.closest('[data-go]');
  if(!b)return;e.preventDefault();go(b.getAttribute('data-go'),b);
 });

 var compact=document.getElementById('gnCompact');
 if(compact)compact.addEventListener('click',function(){
  nav.classList.toggle('compact');
  compact.textContent=nav.classList.contains('compact')?'⇥':'⇤';
 });
 function hideSidebar(){
  if(isDesktop()){body.classList.add('side-off');body.classList.remove('menu');syncBrand()}
  else closeDrawer();
 }
 var scrim=document.getElementById('scrim');
 if(scrim)scrim.addEventListener('click',hideSidebar);
 var close=document.getElementById('closeMenu');
 if(close)close.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();hideSidebar()});
 var oldTab=document.getElementById('tab');
 if(oldTab)oldTab.onclick=function(){setRail(true);openDrawer();showPanel('nav')};
 document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){
   if(body.classList.contains('menu')||isDesktop())hideSidebar();
  }
 });

 /* When user switches Written/MCQ in main UI, refresh open panel if needed */
 document.addEventListener('click',function(e){
  if(!e.target.closest('#swBook,#swMcq,#subPy,#subCm,#subWebsite'))return;
  setTimeout(function(){
   if(!body.classList.contains('menu'))return;
   var open=header&&header.querySelector('.sp.on');
   if(open&&(open.getAttribute('data-sp')==='search'||open.getAttribute('data-sp')==='filters'||open.getAttribute('data-sp')==='progress'))
     syncModeBuckets();
  },100);
 },true);

 function ensureTitle(id, label){
  var p=document.getElementById(id);if(!p||p.querySelector('.sp-title'))return;
  var h=document.createElement('div');h.className='sp-title';h.textContent=label;
  p.insertBefore(h,p.firstChild);
 }
 ensureTitle('sp-search','🔍 সার্চ ও ট্যাগ');
 ensureTitle('sp-settings','⚙️ থিম, ভাষা ও ফন্ট');
 ensureTitle('sp-account','👤 Account / Sync');
 ensureTitle('sp-reminisce','⏳ Reminisce');
 ensureTitle('sp-daily','📅 Day to day');
 ensureTitle('sp-admin','👑 অ্যাডমিন');

 /* হেডারের 'অ্যাডমিন লগইন' বাটনই এখন একমাত্র অ্যাডমিন প্রবেশপথ */
 var admBtn=document.getElementById('adminBtn');
 if(admBtn)admBtn.addEventListener('click',function(){
  setTimeout(function(){
   var lg=document.getElementById('lg');
   var on=(lg&&!lg.hidden)||(typeof admin!=='undefined'&&admin);
   showPanel(on?'admin':'nav');markNavActive(on?'admin':'',null);
   if(on&&lg&&!lg.hidden){var lp=document.getElementById('lgp');if(lp)try{lp.focus({preventScroll:true})}catch(e){}}
  },0);
 });

 /* drawer-এর ভেতরের T (gn-mark) চাপলেও একই toggle */
 var gnMark=nav.querySelector('.gn-mark');
 if(gnMark){gnMark.style.cursor='pointer';gnMark.title='সাইডবার লুকান';gnMark.addEventListener('click',toggleSidebar)}

 /* অ্যাপের নামের নিচে সময় অনুযায়ী শুভেচ্ছা + ইউজারের নাম */
 function greetingText(){
  var h=new Date().getHours();
  var g=h>=5&&h<12?'শুভ সকাল':h>=12&&h<16?'শুভ দুপুর':h>=16&&h<18?'শুভ বিকেল':h>=18&&h<21?'শুভ সন্ধ্যা':'শুভ রাত্রি';
  var n='';
  try{if(window.ITQA_PROFILE&&window.ITQA_PROFILE.examName)n=window.ITQA_PROFILE.examName()||''}catch(e){}
  if(!n||n==='পরীক্ষার্থী')return g;
  return g+', '+n;
 }
 var greet=document.getElementById('gnGreeting');
 if(!greet){
  var appName=document.getElementById('appName');
  if(appName&&appName.parentNode){
   greet=document.createElement('span');greet.id='gnGreeting';
   greet.style.cssText='display:block;font-size:.82rem;font-weight:600;opacity:.85;margin-top:2px;-webkit-text-fill-color:currentColor';
   appName.parentNode.insertBefore(greet,appName.nextSibling);
  }
 }
 function refreshGreeting(){if(greet)greet.textContent=greetingText()}
 refreshGreeting();
 window.addEventListener('itqa-profile',refreshGreeting);
 window.addEventListener('itqa-auth',function(){setTimeout(refreshGreeting,600)});
 setInterval(refreshGreeting,60000);
 document.addEventListener('visibilitychange',function(){if(!document.hidden)refreshGreeting()});

 showPanel('nav');
 setDrawer(false);
 rail.style.zIndex='2147482950';
 var saved=null;try{saved=localStorage.getItem(RAIL_KEY)}catch(e){}
 setRail(saved!=='0');
 syncBrand();
 window.addEventListener('resize',function(){if(body.classList.contains('rail-on'))placePeek(true);syncBrand()});

 /* ===== হ্যান্ডেল ও রেল সব মডিউলের ওপরে রাখা =====
    modal <dialog> বা fullscreen মডিউল z-index মানে না, তাই এদের ভেতরে সরিয়ে নিতে হয়। বন্ধ হলে body-তে ফেরে। */
 function topHost(){
  var f=document.fullscreenElement;
  if(f&&f!==document.documentElement&&!/^(IFRAME|VIDEO|CANVAS|IMG)$/.test(f.tagName))return f;
  var d=[];
  try{d=document.querySelectorAll('dialog:modal')}catch(e){}
  for(var i=d.length-1;i>=0;i--){if(d[i].getBoundingClientRect().width>=innerWidth*0.5)return d[i]}
  return body;
 }
 var keepQueued=false;
 function keepHandle(){
  if(keepQueued)return;keepQueued=true;
  requestAnimationFrame(function(){
   keepQueued=false;
   var host=topHost();
   [rail,peek,header].forEach(function(el){if(el&&(el.parentNode!==host||!el.isConnected))host.appendChild(el)});
  });
 }
 if(window.MutationObserver)new MutationObserver(keepHandle).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 document.addEventListener('fullscreenchange',keepHandle);
 keepHandle();

 /* ===== Merge: সিলেবাস+এক্সপ্লোরার একটায়, Reminisce+Day to day একটায় ===== */
 document.querySelectorAll('[data-go="explorer"],[data-go="daily"]').forEach(function(b){b.style.display='none'});
 function tabBar(id,items,active,onPick){
  var bar=document.createElement('div');bar.id=id;
  bar.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px';
  items.forEach(function(it){
   var b=document.createElement('button');b.type='button';b.textContent=it[1];
   b.setAttribute('aria-pressed',it[0]===active?'true':'false');
   b.style.cssText='border:1.5px solid var(--border,#ccc);border-radius:999px;padding:7px 16px;font-weight:800;cursor:pointer;background:'+(it[0]===active?'var(--accent,#2563eb)':'var(--card,transparent)')+';color:'+(it[0]===active?'#fff':'var(--fg,inherit)');
   b.onclick=function(){onPick(it[0])};bar.appendChild(b);
  });
  return bar;
 }
 function injectSylTabs(){
  var syl=document.getElementById('sylRoot');
  if(syl&&!syl.hidden&&!syl.querySelector('#sylTabs')){
   syl.insertBefore(tabBar('sylTabs',[['syl','📚 সিলেবাস'],['exp','🧭 এক্সপ্লোরার'],['yt','📺 টিউটোরিয়াল']],'syl',function(k){
    if(k==='exp'){try{window.SylAPI&&window.SylAPI.close()}catch(e){} if(window.SylExplorer)window.SylExplorer.open();watchOpen('explorer',[]);}
    if(k==='yt'){try{window.SylAPI&&window.SylAPI.close()}catch(e){} if(window.YtTutorials)window.YtTutorials.open();watchOpen('yt',[]);}
   }),syl.firstChild);
  }
  var sx=document.getElementById('sxRoot');
  if(sx&&!sx.hidden&&!sx.querySelector('#sylTabs')){
   var host=sx.querySelector('.sx-in')||sx;
   host.insertBefore(tabBar('sylTabs',[['syl','📚 সিলেবাস'],['exp','🧭 এক্সপ্লোরার'],['yt','📺 টিউটোরিয়াল']],'exp',function(k){
    if(k==='syl'){try{window.SylExplorer&&window.SylExplorer.close&&window.SylExplorer.close()}catch(e){sx.hidden=true} try{window.SylAPI&&window.SylAPI.open()}catch(e){} watchOpen('syllabus',[]);}
    if(k==='yt'){try{window.SylExplorer&&window.SylExplorer.close&&window.SylExplorer.close()}catch(e){sx.hidden=true} if(window.YtTutorials)window.YtTutorials.open();watchOpen('yt',[]);}
   }),host.firstChild);
  }
 }
 /* Reminisce panel-এর ভিতরে Day to day tab */
 (function(){
  var rem=document.getElementById('sp-reminisce'),daily=document.getElementById('sp-daily');
  if(!rem||!daily||rem.querySelector('#remTabs'))return;
  var dtd=document.getElementById('dtd');
  var remSec=document.getElementById('reminisce');
  if(dtd){dtd.hidden=true;rem.appendChild(dtd)}
  var title=daily.querySelector('.sp-title');if(title)title.remove();
  function pick(k){
   if(remSec)remSec.hidden=(k!=='rem');
   if(dtd)dtd.hidden=(k!=='daily');
   rem.querySelectorAll('#remTabs button').forEach(function(b,i){
    var on=(i===0&&k==='rem')||(i===1&&k==='daily');
    b.setAttribute('aria-pressed',on?'true':'false');
    b.style.background=on?'var(--accent,#2563eb)':'var(--card,transparent)';
    b.style.color=on?'#fff':'var(--fg,inherit)';
   });
  }
  var bar=tabBar('remTabs',[['rem','⏳ Reminisce'],['daily','📅 Day to day progress']],'rem',pick);
  var t=rem.querySelector('.sp-title');
  if(t&&t.nextSibling)rem.insertBefore(bar,t.nextSibling);else rem.insertBefore(bar,rem.firstChild);
  window.__remPick=pick;
 })();
 setInterval(injectSylTabs,1200);setTimeout(injectSylTabs,700);
})();
