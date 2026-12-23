/* Voice conceptual search (z144+z147 self-learning, test): mic চেপে concept বললেই
   matching topic/feature সাজেশন। আগে free alias/fuzzy, দুর্বল হলে
   Groq semantic fallback (omega /api/viva mode:'vsearch')।
   Login-এর পর s.js থেকে load হয় — signed-out-এ feature নাম নেই। */
(function(){
'use strict';
if(window.__ITQA_VSEARCH)return;window.__ITQA_VSEARCH=1;
var GKEY='itqa_vsearch_guide_seen_v4';
var OMEGA='https://csesahapstu-lang-testsitedata-test-omega.vercel.app/api/viva';
function esc(s){return String(s).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function bn(n){return String(n).replace(/\d/g,function(d){return'০১২৩৪৫৬৭৮৯'[+d]})}

/* catalog: roadmap-এর আসল নাম + concept alias (bn/en) */
var CAT=[
{id:"home",t:"হোম",n:"মূল পাতা",api:null,go:"home",a:"home homepage মূল পাতা শুরু"},
{id:"syllabus",t:"সিলেবাস",n:"কোন কোন টপিক কভার হবে",api:"SylExplorer",go:"syllabus",a:"syllabus সিলেবাস topic list অধ্যায় টপিক কি কি পড়ব chapter"},
{id:"sylexp",t:"সিলেবাস এক্সপ্লোরার",n:"অধ্যায় ধরে পুরো সিলেবাস",api:"SylExplorer",go:"syllabus",a:"explorer এক্সপ্লোরার অধ্যায় ধরে সিলেবাস খোঁজা"},
{id:"syljourney",t:"সিলেবাস যাত্রা",n:"chapter ধরে ধাপে ধাপে পথ",api:null,go:"missions",act:"missions:journey",a:"journey যাত্রা ধাপে ধাপে পথ chapter path"},
{id:"tutorial",t:"Topic-wise YouTube Tutorial",n:"ছোট টপিকে ছোট ভিডিও",api:"YtTutorials",go:"syllabus",a:"video tutorial ভিডিও দেখে শেখা youtube টিউটোরিয়াল ক্লাস"},
{id:"targetlock",t:"টার্গেট লক",n:"লক্ষ্য ঠিক করে এগোনো",api:null,go:"syllabus",act:"prep:lock",a:"target lock টার্গেট লক্ষ্য goal"},
{id:"written",t:"Written পড়া",n:"মূল ধারণা ও লিখিত উত্তর",api:null,go:"written",a:"written লিখিত উত্তর রচনামূলক বড় প্রশ্ন"},
{id:"prevyear",t:"Previous Year",n:"Exam Wise / Chapter Wise আগের প্রশ্ন",api:null,go:"written-py",a:"previous year আগের বছরের প্রশ্ন exam wise chapter wise পুরনো প্রশ্ন বিগত"},
{id:"custommade",t:"Custom Made",n:"নিজের মতো সাজানো প্রশ্ন",api:null,go:"written-cm",a:"custom made নিজের মতো সাজানো বানানো প্রশ্ন"},
{id:"skim",t:"Skim through",n:"দ্রুত চোখ বুলিয়ে revision",api:"SkimThrough",go:"written",a:"skim revision দ্রুত পড়া চোখ বুলানো ঝালাই"},
{id:"doubt",t:"Doubt জিজ্ঞেস",n:"Written card-এর নিচে doubt বাক্স খুলবে",api:null,go:"written",act:"doubtbtn",a:"doubt সন্দেহ বুঝতে পারছি না প্রশ্ন জিজ্ঞাসা concept বোঝা ডাউট"},
{id:"mcq",t:"MCQ অনুশীলন",n:"অধ্যায়ভিত্তিক ও টাইমড প্র্যাকটিস",api:null,go:"mcq",a:"mcq practice অনুশীলন objective প্রশ্ন উত্তর বাছাই এমসিকিউ"},
{id:"wrong",t:"Wrong Tracking / Next Read",n:"ভুল প্রশ্ন আবার সামনে আসে",api:null,go:"wrong",a:"wrong ভুল প্রশ্ন আবার next read mistake ভুলগুলো"},
{id:"vulkhata",t:"ভুলের খাতা",n:"১, ৩, ৭ দিনে ভুল revision",api:null,go:"interactive",act:"interactive:book",a:"ভুলের খাতা revision ভুল মনে রাখা খাতা"},
{id:"speed",t:"স্পিড রান",n:"৬০ সেকেন্ডে দ্রুত শেষ করা",api:null,go:"mcq",act:"prep:speed",a:"speed run দ্রুত speed timer গতি স্পিড"},
{id:"revenge",t:"প্রতিশোধ পরীক্ষা",n:"ভুলের বদলা পরীক্ষা দিয়ে",api:null,go:"mcq",act:"daily:revenge",a:"প্রতিশোধ revenge বদলা ভুলের পরীক্ষা"},
{id:"aiweakq",t:"দুর্বল topic থেকে AI প্রশ্ন",n:"স্টাডি প্ল্যানের AI প্রশ্ন card-এ যাবেন",api:null,go:"plan",act:"scroll:#aiWeakQCard",a:"ai প্রশ্ন নতুন প্রশ্ন weak দুর্বল topic থেকে বানানো"},
{id:"flash",t:"ফ্ল্যাশকার্ড",n:"ঝটপট মনে রাখা",api:"Flashcards",go:"flashcards",a:"flashcard মনে রাখা মুখস্থ card ফ্ল্যাশ"},
{id:"cloze",t:"শূন্যস্থান পূরণ",n:"ফাঁকা জায়গা পূরণ অনুশীলন",api:"ClozeMode",go:"cloze",a:"শূন্যস্থান fill blank ফাঁকা পূরণ"},
{id:"compare",t:"কম্পেয়ার কার্ড",n:"পাশাপাশি তুলনা করে শেখা",api:"CompareCards",go:"compare",a:"compare তুলনা পার্থক্য difference পাশাপাশি কম্পেয়ার"},
{id:"radar",t:"দুর্বলতা রাডার",n:"Self Assessment-এর নতুন feature অংশে",api:null,go:"self",act:"sasection:new:দুর্বলতা রাডার",a:"weak দুর্বল কোন জায়গা খারাপ radar রাডার weakness"},
{id:"prepmeter",t:"প্রস্তুতির মিটার",n:"হোমের প্রস্তুতির মিটার card-এ যাবেন",api:null,go:"home",act:"scroll:#pfHomeCard",a:"প্রস্তুতি meter মিটার কতটা তৈরি readiness"},
{id:"plan",t:"স্টাডি প্ল্যান",n:"১–৭ দিনের পড়ার ছক",api:"StudyPlan",go:"plan",a:"study plan পড়ার ছক routine কিভাবে পড়ব সাজানো প্ল্যান"},
{id:"moodplan",t:"মুড অনুযায়ী স্টাডি প্ল্যান",n:"স্টাডি প্ল্যানের ‘আজ মন কেমন?’ card-এ",api:null,go:"plan",act:"scrolltext:আজ মন কেমন",a:"mood মুড মন অনুযায়ী পড়া"},
{id:"mission",t:"আজকের মিশন",n:"আজকের ছোট লক্ষ্য",api:null,go:"missions",act:"missions:mission",a:"mission আজকের লক্ষ্য daily আজ কি পড়ব মিশন"},
{id:"streak",t:"স্ট্রিক",n:"রোজ পড়ার ধারাবাহিকতা",api:null,go:"interactive",act:"interactive:streak",a:"streak স্ট্রিক রোজ ধারাবাহিকতা daily"},
{id:"daily",t:"দৈনিক পরীক্ষা",n:"রোজ ছোট পরীক্ষা",api:null,go:"daily",a:"daily exam দৈনিক পরীক্ষা রোজ ছোট"},
{id:"self",t:"Self Assessment",n:"তিনটা section-এ নিজেকে যাচাই",api:"SelfAssessment",go:"self",a:"self assessment নিজেকে যাচাই পরীক্ষা mock মূল্যায়ন"},
{id:"recent",t:"সাম্প্রতিক পরীক্ষার প্রশ্ন",n:"সদ্য হওয়া পরীক্ষার প্রশ্ন",api:"RecentExam",go:"recent",a:"recent সাম্প্রতিক সদ্য পরীক্ষার প্রশ্ন নতুন recent exam"},
{id:"circular",t:"সাম্প্রতিক সার্কুলার ও পরীক্ষা",n:"চাকরির খবর এক জায়গায়",api:"Circulars",go:"circulars",a:"circular সার্কুলার চাকরির খবর নিয়োগ বিজ্ঞপ্তি deadline আবেদন"},
{id:"circplan",t:"সার্কুলার ও countdown",n:"সার্কুলার পাতায় তারিখ ও countdown",api:null,go:"circulars",a:"countdown plan সার্কুলার প্ল্যান সময় বাকি"},
{id:"nonit",t:"Non-IT পরীক্ষা",n:"ব্যাংক/BCS ধরনের পরীক্ষা অংশে",api:null,go:"nonit",act:"nonit:exam",a:"non it ব্যাংক bcs psc বাংলা গণিত সাধারণ জ্ঞান নন আইটি"},
{id:"nonitstudy",t:"Non-IT পড়াশোনা",n:"subject ধরে Non-IT পড়া অংশে",api:null,go:"nonit",act:"nonit:study",a:"nonit পড়াশোনা ব্যাংক পড়া bcs পড়া"},
{id:"viva",t:"ভাইভা Practice",n:"একা একা মৌখিক অনুশীলন",api:"VivaPortal",go:"viva",a:"viva ভাইভা মৌখিক board interview মুখে উত্তর প্র্যাকটিস"},
{id:"board",t:"Board room",n:"আসল বোর্ডের মতো পরিবেশে session শুরু",api:null,go:"viva",act:"viva:full",a:"board room বোর্ড আসল ভাইভা পরিবেশ"},
{id:"vulviva",t:"ভুলের viva",n:"ভাইভা পোর্টালে ভুলের viva card থেকে শুরু",api:"VivaPortal",go:"viva",a:"ভুলের viva ভুল থেকে আবার"},
{id:"lab",t:"অ্যালগরিদম ল্যাব",n:"ভিজুয়ালাইজেশন দেখে শেখা",api:"VisualizationLab",go:"visual",a:"algorithm lab অ্যালগরিদম এলগরিদম আলগরিদম sorting সাজানো data structure visualization দেখে শেখা অ্যানিমেশন"},
{id:"roadmap",t:"রোডম্যাপ",n:"কোথা থেকে শুরু করবেন",api:"PreparationRoadmap",go:"roadmap",a:"roadmap কোথা থেকে শুরু পথ কিভাবে এগোব রোডম্যাপ"},
{id:"game",t:"Game Section",n:"বাস্তব ঘটনা দিয়ে খেলে শেখা",api:"GameSection",go:"game",a:"game গেম game section খেলা scenario journey সিনারিও যাত্রা সিদ্ধান্ত networking journey database journey debug hunt output prediction terminal challenge sql builder memory match action game অ্যাকশন গেম startup tycoon স্টার্টআপ টাইকুন company কোম্পানি cyber defender সাইবার ডিফেন্ডার ব্যাংক security turing academy একাডেমি গোয়েন্দা রহস্য insider ইনসাইডার hacker হ্যাকার campaign ক্যাম্পেইন energy এনার্জি life লাইফ"},
{id:"voicesearch",t:"ভয়েস সার্চ",n:"concept বললেই সাজেশন",api:"VoiceSearch",go:"voicesearch",a:"voice search ভয়েস সার্চ মুখে বলা খোঁজা concept"},
{id:"guide",t:"Guide",n:"সব feature-এর নির্দেশিকা",api:null,go:"help",a:"guide গাইড নির্দেশিকা সাহায্য help কিভাবে ব্যবহার"},
{id:"account",t:"Account / Sync",n:"অ্যাকাউন্ট ও sync",api:null,go:"account",a:"account sync অ্যাকাউন্ট প্রোফাইল profile সিঙ্ক"},
{id:"blog",t:"Blog",n:"লেখালেখি",api:null,go:"blog",a:"blog ব্লগ লেখা পোস্ট"},
{id:"badge",t:"ব্যাজ গ্যালারি",n:"Account-এর ব্যাজ গ্যালারিতে যাবেন",api:null,go:"account",act:"scroll:#bdgGallery",a:"badge ব্যাজ অর্জন achievement"},
{id:"logic",t:"Logic Puzzle",n:"যুক্তির ধাঁধা",api:null,go:"daily",act:"daily:puzzle",a:"logic puzzle ধাঁধা যুক্তি পাজল"},
{id:"exam",t:"পরীক্ষা",n:"মডেল টেস্ট দিয়ে যাচাই",api:null,go:"self",a:"exam পরীক্ষা মডেল টেস্ট test"},
{id:"prog",t:"Programming",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:Programming",a:"programming প্রোগ্রামিং code কোডিং c java python"},
{id:"oop",t:"OOP",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:OOP",a:"oop object oriented class inheritance polymorphism encapsulation অবজেক্ট"},
{id:"ds",t:"Data Structure",n:"ডেটা সাজানো ও রাখার নিয়ম",api:"VisualizationLab",go:"visual",a:"data structure ডেটা স্ট্রাকচার array linked list stack queue tree graph heap সাজানো রাখা"},
{id:"algo",t:"Algorithm",n:"অ্যালগরিদম ও complexity",api:"VisualizationLab",go:"visual",a:"algorithm অ্যালগরিদম এলগরিদম sorting searching সাজানো খোঁজা complexity big o"},
{id:"dbms",t:"DBMS / SQL",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:DBMS / SQL",a:"dbms database sql query ডেটাবেস ডাটাবেস ডেটাবেজ টেবিল normalization join"},
{id:"os",t:"Operating System",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:Operating System",a:"operating system os process thread scheduling memory অপারেটিং সিস্টেম"},
{id:"net",t:"Networking",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:Networking",a:"networking network tcp ip osi protocol নেটওয়ার্ক ইন্টারনেট"},
{id:"web",t:"Web Development",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:Web Development",a:"web html css javascript ওয়েব ওয়েবসাইট frontend backend"},
{id:"se",t:"Software Engineering",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:Software Engineering",a:"software engineering sdlc testing agile সফটওয়্যার ইঞ্জিনিয়ারিং"},
{id:"compiler",t:"Compiler",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:Compiler",a:"compiler কম্পাইলার parsing lexical syntax"},
{id:"discrete",t:"Discrete Mathematics",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:Discrete Mathematics",a:"discrete mathematics গণিত logic set graph theory probability"},
{id:"digital",t:"Digital Logic",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:Digital Logic",a:"digital logic gate boolean ডিজিটাল লজিক গেট"},
{id:"micro",t:"Microprocessor",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:Microprocessor",a:"microprocessor architecture cpu মাইক্রোপ্রসেসর কম্পিউটার গঠন"},
{id:"ai",t:"AI / Machine Learning",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:AI / Machine Learning",a:"ai machine learning ml কৃত্রিম বুদ্ধিমত্তা neural"},
{id:"security",t:"Cyber Security",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:Cyber Security",a:"cyber security cryptography encryption নিরাপত্তা সাইবার হ্যাকিং"},
{id:"cloud",t:"Cloud Computing",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:Cloud Computing",a:"cloud computing ক্লাউড aws azure virtualization"},
{id:"ict",t:"ICT",n:"সিলেবাসে এই অধ্যায় খুলবে",api:"SylExplorer",go:"syllabus",act:"topic:ICT",a:"ict তথ্য প্রযুক্তি কম্পিউটার বেসিক"},
{id:"bankit",t:"Bank IT",n:"ব্যাংকের IT প্রশ্ন",api:null,go:"written",a:"bank ব্যাংক assistant programmer senior officer it অফিসার"}
];

function norm(s){return String(s||'').toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim()}
var STOP={};('আমি আমার আমাকে তুমি তুমার আপনি আপনার সে তারা আমরা আমাদের এটা ওটা সেটা এই ওই সেই '
 +'কি কী কেন কিভাবে কীভাবে কোথায় কোন কখন কে কার জন্য থেকে দিয়ে করে করা করি করবো করব চাই চাইছি '
 +'আসলে মানে ধরো ধরুন একটু অনেক অনেকদিন ধরে কিন্তু তবে আর ও এবং বা না নয় হ্যাঁ আছে ছিল হবে হয় '
 +'যায় যাবো যাব গেলে পাব পাই দেখতে দেখা শুনতে বলতে পারছি পারি বুঝতে জানি জানতে ঠিক মতো '
 +'the a an and or of to in on for with i me my you your please want need show tell how what where '
 +'when which is are was were do does can could would should go get give find').split(' ')
 .forEach(function(w){STOP[w]=1});
function toks(s){return norm(s).split(' ').filter(function(w){return w.length>1&&!STOP[w]})}
function allToks(s){return norm(s).split(' ').filter(function(w){return w.length>1})}
var INDEX=null;
function buildIndex(){
 INDEX={};
 CAT.forEach(function(c,ci){
  var seen={};c._txt=' '+norm(c.t+' '+c.n+' '+c.a)+' ';
  toks(c.t+' '+c.n+' '+c.a).forEach(function(w){
   if(seen[w])return;seen[w]=1;
   (INDEX[w]=INDEX[w]||[]).push(ci);
  });
 });
}
function harvestDom(){
 /* sidebar/guide থেকে আসল নাম auto-cover: ভবিষ্যৎ feature-ও ঢুকবে */
 try{
  document.querySelectorAll('#glossyNav [data-go],#appRail [data-go]').forEach(function(el){
   var go=el.getAttribute('data-go'),label=(el.textContent||'').trim().replace(/\s+/g,' ');
   if(!go||!label||CAT.some(function(c){return c.go===go&&c.t===label}))return;
   CAT.push({id:'dom-'+go+'-'+CAT.length,t:label,n:'sidebar থেকে খুলুন',api:null,go:go,a:label+' '+go});
  });
  /* central registry: নতুন module নিজে থেকেই voice catalog-এ (adminOnly বাদ) */
  if(window.ITQA_MODULES)window.ITQA_MODULES.list().forEach(function(e){
   if(e.adminOnly||CAT.some(function(c){return c.t===e.title||(e.go&&c.go===e.go)}))return;
   CAT.push({id:'reg-'+e.id,t:e.title,n:e.desc||e.category,api:null,go:e.go||'help',a:e.aliases});
  });
  document.querySelectorAll('h3').forEach(function(h){
   var label=(h.textContent||'').trim().replace(/\s+/g,' ').slice(0,60);
   if(label.length<3||CAT.some(function(c){return c.t===label}))return;
   if(/guide|গাইড/i.test(label))return;
   CAT.push({id:'guide-'+CAT.length,t:label,n:'Guide-এ বিস্তারিত',api:null,go:'help',a:label});
  });
 }catch(e){}
 buildIndex();
}

/* ===== z147 self-learning alias =====
   AI সাজেশনে user tap করলে phrase->target candidate জমে
   (voiceAliasPending, শুধু phrase+target, voice/পরিচয় নয়)।
   Admin approve করলেই adminConfig/voiceAliases-এ যায়, তখন
   fuzzy index-এ মিশে পরের বার free মিলবে — AI token কমবে।
   Auto-live নয়: ভুল শেখা আটকাতে admin approve-ই একমাত্র পথ। */
var BASE_IDS={};CAT.forEach(function(c){BASE_IDS[c.id]=1});
var learnedLoaded=false;
function cloud(){var c=window.ITQA_CLOUD;return(c&&c.ready&&c.M&&c.M.fs&&c.fdb)?c:null}
function isAdmVs(){var c=window.ITQA_CLOUD,adm=(window.ITQA_ADMINS||[]).map(function(x){return String(x).toLowerCase()});
 return !!(c&&c.ready&&c.email&&adm.indexOf(String(c.email).toLowerCase())>=0)}
function applyLearned(items){
 var added=0;
 (items||[]).slice(0,500).forEach(function(it){
  if(!it||!BASE_IDS[it.t])return;
  var phrase=norm(String(it.p||'')).slice(0,120);if(phrase.length<3)return;
  var c=CAT.filter(function(x){return x.id===it.t})[0];if(!c)return;
  if((' '+c.a+' ').indexOf(' '+phrase+' ')<0){c.a+=' '+phrase;added++}
 });
 if(added&&INDEX)buildIndex();
 return added;
}
function loadLearned(tries){
 if(learnedLoaded)return;
 try{var lc=JSON.parse(localStorage.getItem('itqa_vsearch_learned_v1')||'null');
  if(lc&&Date.now()-lc.at<3600000){applyLearned(lc.items);learnedLoaded=true;return}}catch(e){}
 var c=cloud();
 if(!c){if((tries||0)<15)setTimeout(function(){loadLearned((tries||0)+1)},2000);return}
 var fs=c.M.fs;
 fs.getDoc(fs.doc(c.fdb,'adminConfig','voiceAliases')).then(function(snap){
  var items=snap.exists()?((snap.data()||{}).items||[]):[];
  applyLearned(items);learnedLoaded=true;
  try{localStorage.setItem('itqa_vsearch_learned_v1',JSON.stringify({at:Date.now(),items:items}))}catch(e){}
 }).catch(function(){/* rules/সংযোগ না থাকলে fuzzy আগের মতোই চলবে */});
}
var learnQueue=[];try{learnQueue=JSON.parse(localStorage.getItem('itqa_vsearch_learn_queue_v1')||'[]')}catch(e){}
function saveQueue(){try{localStorage.setItem('itqa_vsearch_learn_queue_v1',JSON.stringify(learnQueue.slice(-20)))}catch(e){}}
function flushLearnQueue(){
 var c=cloud();if(!c||!learnQueue.length)return;
 var fs=c.M.fs,item=learnQueue[0];
 fs.addDoc(fs.collection(c.fdb,'voiceAliasPending'),
  {phrase:item.p,target:item.t,status:'pending',createdAt:Date.now()})
 .then(function(){learnQueue.shift();saveQueue();flushLearnQueue()})
 .catch(function(){/* rules publish না হলে queue-তে থাকে, পরে আবার */});
}
function queueLearned(phrase,targetId){
 phrase=norm(phrase).slice(0,120);
 if(phrase.length<3||!BASE_IDS[targetId])return;
 if(learnQueue.some(function(x){return x.p===phrase&&x.t===targetId}))return;
 learnQueue.push({p:phrase,t:targetId,at:Date.now()});
 learnQueue=learnQueue.filter(function(x){return Date.now()-x.at<30*86400000}).slice(-20);
 saveQueue();flushLearnQueue();
}
setTimeout(function(){loadLearned(0);flushLearnQueue()},1500);

function fuzzy(q){
 /* পুরো line: সব content word, শুধু প্রথম কয়েকটা নয় */
 var qt=toks(q);if(!qt.length)qt=allToks(q);
 if(!qt.length)return[];
 if(!INDEX)harvestDom();
 var uniq=[];qt.forEach(function(w){if(uniq.indexOf(w)<0)uniq.push(w)});
 var scores={},hit={};
 uniq.forEach(function(w){
  (INDEX[w]||[]).forEach(function(ci){
   scores[ci]=(scores[ci]||0)+(w.length>=4?3:2);
   (hit[ci]=hit[ci]||{})[w]=1;
  });
  if(w.length>3){
   var pre=w.slice(0,4);
   Object.keys(INDEX).forEach(function(k){
    if(k!==w&&k.indexOf(pre)===0)INDEX[k].forEach(function(ci){
     scores[ci]=(scores[ci]||0)+1;(hit[ci]=hit[ci]||{})[w]=1;});
   });
  }
 });
 /* phrase/ngram: পাশাপাশি ২-৩ শব্দ alias-এ থাকলে বড় bonus */
 var grams=[];
 for(var n=3;n>=2;n--)for(var i=0;i+n<=uniq.length;i++)grams.push(uniq.slice(i,i+n).join(' '));
 grams.forEach(function(g){
  CAT.forEach(function(c,ci){
   if(c._txt&&c._txt.indexOf(' '+g+' ')>=0)scores[ci]=(scores[ci]||0)+(g.split(' ').length*4);
  });
 });
 return Object.keys(scores).map(function(ci){
   var cov=Object.keys(hit[ci]||{}).length/uniq.length;
   return{c:CAT[+ci],score:scores[ci]+cov*10,cov:cov};
  })
  .filter(function(x){return x.score>0})
  .sort(function(a,b){return b.score-a.score}).slice(0,5);
}
/* AI fallback cache + per-device rate guard */
var cache={};try{cache=JSON.parse(localStorage.getItem('itqa_vsearch_cache_v1')||'{}')}catch(e){}
var lastAi=0;
function aiSuggest(q){
 var key=norm(q);
 if(cache[key])return Promise.resolve(cache[key]);
 if(Date.now()-lastAi<10000)return Promise.reject(new Error('একটু অপেক্ষা করুন'));
 lastAi=Date.now();
 var payload=JSON.stringify({mode:'vsearch',query:q.slice(0,300),
   catalog:CAT.map(function(c){return{id:c.id,t:c.t,n:c.n}})});
 function once(kind){
  var ctl=('AbortController' in window)?new AbortController():null;
  var timer=ctl?setTimeout(function(){ctl.abort()},20000):null;
  var req;
  if(kind==='get'){
   /* শেষ fallback: preflight-ছাড়া GET, catalog server-এই আছে (z166) */
   req=fetch(OMEGA+'?mode=vsearch&q='+encodeURIComponent(q.slice(0,300)),
    {method:'GET',signal:ctl?ctl.signal:undefined});
  }else{
   /* z166: text/plain = simple request, CORS preflight লাগে না।
      কিছু phone/network-এ preflight আটকে গিয়ে Failed to fetch হচ্ছিল,
      অথচ server ঠিক ছিল। Body আগের মতোই JSON string। */
   req=fetch(OMEGA,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
    body:payload,signal:ctl?ctl.signal:undefined});
  }
  return req.then(function(r){if(timer)clearTimeout(timer);
   return r.text().then(function(tx){var j=null;try{j=JSON.parse(tx)}catch(e){}
    if(!j)throw new Error('AI ব্যর্থ ('+r.status+')');
    if(!r.ok)throw new Error(j.error||'AI ব্যর্থ');return j})},
   function(e){if(timer)clearTimeout(timer);throw e});
 }
 return once('post').catch(function(e){
  if(e&&/ব্যর্থ|Groq|Gemini|catalog|অপেক্ষা|সীমা|gap/.test(e.message||''))throw e;
  return new Promise(function(res){setTimeout(res,800)}).then(function(){return once('get')})
   .catch(function(e2){
    if(e2&&/ব্যর্থ|Groq|Gemini|সীমা|gap/.test(e2.message||''))throw e2;
    throw new Error('নেটওয়ার্কে আটকে গেছে — আবার AI দিয়ে try করুন')});
 })
 .then(function(j){
  var out=(j.suggestions||[]).map(function(s){
   var c=CAT.filter(function(x){return x.id===s.id})[0];
   return c?{c:c,why:String(s.why||'')}:null;
  }).filter(Boolean).slice(0,5);
  cache[key]=out;try{localStorage.setItem('itqa_vsearch_cache_v1',JSON.stringify(cache))}catch(e){}
  return out;
 });
}
function clickGo(go){
 var b=go&&document.querySelector('#glossyNav [data-go="'+go+'"],#appRail [data-go="'+go+'"]');
 if(b){b.click();return true}
 return false;
}
function scrollToEl(el){
 if(!el)return false;
 try{el.scrollIntoView({behavior:'smooth',block:'center'})}catch(e){el.scrollIntoView()}
 el.style.outline='2px solid #e8c476';setTimeout(function(){el.style.outline=''},2200);
 return true;
}
function laterScroll(sel,text,tries){
 var el=sel?document.querySelector(sel):null;
 if(!el&&text){
  var all=document.querySelectorAll('h1,h2,h3,h4,summary,.card,section');
  for(var i=0;i<all.length;i++){if((all[i].textContent||'').indexOf(text)>=0){el=all[i];break}}
 }
 if(scrollToEl(el))return;
 if((tries||0)<12)setTimeout(function(){laterScroll(sel,text,(tries||0)+1)},350);
}
function goItem(c){close();document.body.classList.remove('menu'); /* sidebar-এ search, result module main body-তে; mobile drawer বন্ধ, rail/sidebar থাকে */
 setTimeout(function(){
  var act=c.act||'';
  try{
   if(act.indexOf('missions:')===0&&window.Missions){window.Missions.open(act.slice(9));return}
   if(act.indexOf('interactive:')===0&&window.Interactive){window.Interactive.open(act.slice(12));return}
   if(act==='prep:speed'&&window.PrepFeatures){window.PrepFeatures.openSpeed();return}
   if(act==='prep:lock'&&window.PrepFeatures){window.PrepFeatures.openLock();return}
   if(act==='daily:revenge'&&window.DailyFeatures){window.DailyFeatures.openRevenge();return}
   if(act==='daily:puzzle'&&window.DailyFeatures){window.DailyFeatures.openPuzzle();return}
   if(act==='viva:full'&&window.VivaPortal){window.VivaPortal.open('full');return}
   if(act.indexOf('topic:')===0){
    if(window.SylExplorer)window.SylExplorer.open();
    var word=act.slice(6).split(/[ /]/)[0];
    setTimeout(function(){
     var sums=document.querySelectorAll('#sxRoot summary,#sxRoot details');
     for(var i=0;i<sums.length;i++){
      if((sums[i].textContent||'').toLowerCase().indexOf(word.toLowerCase())>=0){
       var d=sums[i].closest('details');if(d)d.open=true;
       scrollToEl(sums[i]);return;
      }
     }
    },600);
    return;
   }
   var o=c.api&&window[c.api];
   if(o&&typeof o.open==='function'){o.open();return}
   if(o&&typeof o.show==='function'){o.show();return}
  }catch(e){}
  if(clickGo(c.go)){
   if(act==='doubtbtn')laterScroll('.aiDoubtBtn',null,0),
    setTimeout(function(){var d=document.querySelector('.aiDoubtBtn');if(d)d.click()},1400);
   else if(act.indexOf('scroll:')===0)laterScroll(act.slice(7),null,0);
   else if(act.indexOf('scrolltext:')===0)laterScroll(null,act.slice(11),0);
   else if(act.indexOf('sasection:')===0){
    var p=act.split(':');
    setTimeout(function(){try{window.SASections&&window.SASections.show(p[1])}catch(e){}
     laterScroll(null,p.slice(2).join(':'),0)},500);
   }
   else if(act.indexOf('nonit:')===0){
    setTimeout(function(){
     var m=document.querySelector('[data-mod="'+act.slice(6)+'"]');
     if(m)m.click();
    },700);
   }
   return;
  }
  toast('এই অংশটা এখন খোলা যাচ্ছে না — sidebar থেকে খুলুন।');
 },60);
}
function toast(m){var t=document.createElement('div');t.textContent=m;
 t.style.cssText='position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(20,20,25,.94);color:#fff;padding:10px 16px;border-radius:999px;font-size:14px;z-index:2147483000;max-width:88vw;text-align:center';
 document.body.appendChild(t);setTimeout(function(){t.remove()},2800);}

var CSS='#glossyNav.vs-takeover>*:not(#vsRoot){display:none!important}'
+'#glossyNav.vs-takeover{overflow-y:auto}'
+'#vsRoot{position:static;width:100%;max-width:100%;box-sizing:border-box;margin:0;background:transparent;min-height:100%;display:none;font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif}'
+'#vsRoot .vs-sheet{width:100%;box-sizing:border-box;min-height:calc(100dvh - 24px);max-height:none;overflow:visible;box-shadow:none;background:radial-gradient(120% 90% at 50% 0%,#12204a,#0a1230 60%);color:#f3ead2;border:1px solid rgba(232,196,118,.4);border-radius:18px;padding:14px 14px calc(16px + env(safe-area-inset-bottom,0px))}'
+'#vsRoot h3{margin:0;color:#fff;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#vsRoot h3 b{color:#e8c476}'
+'#vsRoot .vs-sub{color:#b9c4e8;font-size:12.5px;line-height:1.5;margin:5px 0 10px}'
+'#vsRoot .vs-row{display:flex;gap:8px}'
+'#vsRoot input{flex:1;min-width:0;width:0;box-sizing:border-box;border:1px solid rgba(232,196,118,.45);background:rgba(255,255,255,.06);color:#fff;border-radius:999px;padding:10px 13px;font:inherit;font-size:14px}'
+'#vsRoot button.vs-mic{flex:none;border:0;border-radius:999px;padding:10px 13px;font:inherit;font-weight:800;font-size:13px;max-width:46%;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(145deg,#e8c476,#b98f3e);color:#231a05;cursor:pointer;white-space:nowrap}'
+'#vsRoot button.vs-reset{flex:none;width:40px;border:1px solid rgba(232,196,118,.55);border-radius:999px;background:rgba(255,255,255,.06);color:#f3ead2;font-size:17px;cursor:pointer;padding:0}'
+'#vsRoot button.vs-mic.rec{background:linear-gradient(145deg,#ff8a7a,#d94f3d);color:#fff}'
+'#vsRoot .vs-heard{min-height:22px;color:#e8c476;font-size:14.5px;margin:10px 2px 0}'
+'#vsRoot .vs-list{display:grid;gap:8px;margin-top:10px}'
+'#vsRoot button.vs-item{text-align:left;border:1px solid rgba(185,196,232,.3);background:rgba(10,18,48,.65);color:#f3ead2;border-radius:14px;padding:11px 13px;font:inherit;cursor:pointer}'
+'#vsRoot .vs-item b{display:block;color:#fff;font-size:15.5px}'
+'#vsRoot .vs-item span{display:block;color:#b9c4e8;font-size:13px;margin-top:2px}'
+'#vsRoot .vs-x{float:right;width:36px;height:36px;border-radius:50%;border:1px solid rgba(232,196,118,.5);background:rgba(255,255,255,.05);color:#f3ead2;font-size:16px;cursor:pointer}'
+'@media (max-width:480px){#vsRoot .vs-sheet{padding:12px;border-radius:14px}#vsRoot h3{font-size:15px}#vsRoot button.vs-mic{padding:10px 10px;font-size:12.5px}#vsRoot input{font-size:13.5px;padding:10px 11px}#vsRoot .vs-item b{font-size:14.5px}}'+'@media (min-width:1024px){#vsRoot .vs-sheet{padding:16px}#vsRoot .vs-list{gap:9px}}'+'.vs-newbadge{display:inline-block;background:#e8c476;color:#231a05;border-radius:999px;font-size:10px;font-weight:800;padding:1px 7px;margin-left:6px;vertical-align:middle}';

var root=null,rec=null,recTimer=null,recStart=0,finalText='';
var vsOpenedAt=0,vsActiveAtOpen='';
function vsActiveKey(){var a=[];document.querySelectorAll('[data-go].active').forEach(function(el){var g=el.getAttribute('data-go');if(g&&g!=='voicesearch'&&a.indexOf(g)<0)a.push(g)});return a.sort().join(',')}
function stopRec(){
 if(recTimer){clearInterval(recTimer);recTimer=null}
 if(rec){try{rec.stop()}catch(e){}rec=null}
 var b=root&&root.querySelector('.vs-mic');
 if(b){b.classList.remove('rec');b.textContent='🎤 বলুন'}
}
function renderResults(list,note,source,query){
 var el=root.querySelector('.vs-list');
 el.innerHTML=(note?'<div style="color:#b9c4e8;font-size:13px">'+esc(note)+'</div>':'')
  +list.map(function(x,i){
   return '<button class="vs-item" data-vs-i="'+i+'"><b>'+esc(x.c.t)+'</b><span>'
    +esc(x.why||x.c.n)+'</span></button>'}).join('');
 el.querySelectorAll('[data-vs-i]').forEach(function(b){
  b.onclick=function(){var x=list[+b.getAttribute('data-vs-i')];
   if((source==='ai'||x.ai)&&query)queueLearned(query,x.c.id);
   goItem(x.c)};});
}
var searchSeq=0;
var AI_DAILY_LIMIT=5;
function aiUsedToday(){
 try{var o=JSON.parse(localStorage.getItem('itqa_vsearch_ai_day_v1')||'null');
  var today=new Date().toDateString();
  return (o&&o.day===today)?(o.n||0):0}catch(e){return 0}
}
function aiMarkUsed(){
 try{localStorage.setItem('itqa_vsearch_ai_day_v1',
  JSON.stringify({day:new Date().toDateString(),n:aiUsedToday()+1}))}catch(e){}
}
function renderAiOptions(q,f,seq){
 var el=root.querySelector('.vs-list');
 var used=aiUsedToday(),left=Math.max(0,AI_DAILY_LIMIT-used),adm=isAdmVs();
 var aiLabel=adm?'🤖 AI দিয়ে try করুন (admin, limit নেই)'
  :(left>0?'🤖 AI দিয়ে try করুন (আজ আর '+bn(left)+'টা বাকি)'
        :'🤖 আজকের AI try শেষ ('+bn(AI_DAILY_LIMIT)+'/'+bn(AI_DAILY_LIMIT)+')');
 var div=document.createElement('div');
 div.style.cssText='display:grid;gap:8px;margin-top:4px';
 div.innerHTML='<div style="color:#b9c4e8;font-size:13px">'
  +(f.length?'ঠিক মিলটা এখানে না থাকলে:':'পাওয়া যায়নি —')+'</div>'
  +'<button type="button" class="vs-item" data-vs-retry="1"><b>🔁 পাওয়া যায়নি, আবার try করুন</b>'
  +'<span>অন্যভাবে বলে বা লিখে আবার খুঁজুন</span></button>'
  +'<button type="button" class="vs-item" data-vs-ai="1"'+((!adm&&left<=0)?' disabled style="opacity:.55"':'')
  +'><b>'+esc(aiLabel)+'</b><span>AI concept বুঝে সাজেশন দেবে, শুধু চাপলেই চলবে</span></button>';
 el.appendChild(div);
 div.querySelector('[data-vs-retry]').onclick=function(){startRec()};
 var aiBtn=div.querySelector('[data-vs-ai]');
 aiBtn.onclick=function(){
  if(!adm&&aiUsedToday()>=AI_DAILY_LIMIT)return;
  aiBtn.disabled=true;aiBtn.querySelector('b').textContent='🤖 AI ভাবছে…';
  var key=norm(q),wasCached=!!cache[key];
  aiSuggest(q).then(function(out){
   if(!wasCached&&!adm)aiMarkUsed();
   if(seq!==searchSeq||!root||root.style.display==='none')return;
   var seen={},merged=f.map(function(x){seen[x.c.id]=1;return{c:x.c}});
   out.forEach(function(x){if(!seen[x.c.id]){seen[x.c.id]=1;merged.push({c:x.c,why:x.why,ai:1})}});
   if(merged.length)renderResults(merged.slice(0,6),'এগুলোতে গিয়ে দেখুন:','mixed',q);
   else renderResults([],'AI-ও মিল পেল না — অন্যভাবে বলে দেখুন, বা Doubt জিজ্ঞেস করুন।');
  }).catch(function(e){
   if(seq!==searchSeq)return;
   renderResults(f.map(function(x){return{c:x.c}}),
    'AI চলল না। '+(e.message||''),'fuzzy',q);
   renderAiOptions(q,f,seq);
  });
 };
}
function search(q){
 q=String(q||'').trim();if(!q)return;
 var seq=++searchSeq;
 root.querySelector('.vs-heard').textContent='“'+q+'”';
 var f=fuzzy(q);
 var strong=f.length&&(f[0].cov>=0.5||(toks(q).length<=2&&f[0].score>=3));
 if(strong){renderResults(f.map(function(x){return{c:x.c}}),'এগুলোতে গিয়ে দেখুন:','fuzzy',q);return}
 /* AI নিজে থেকে চলবে না: নিচে option, user tap করলেই AI */
 renderResults(f.map(function(x){return{c:x.c}}),
  f.length?'কাছাকাছি এগুলো পেলাম:':'','fuzzy',q);
 renderAiOptions(q,f,seq);
}
function startRec(){
 var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 var heard=root.querySelector('.vs-heard');
 if(!SR){heard.textContent='এই browser-এ voice শোনা যাচ্ছে না — লিখে খুঁজুন।';return}
 if(rec){stopRec();return}
 finalText='';
 rec=new SR();rec.lang='bn-BD';rec.interimResults=true;rec.continuous=true;
 var b=root.querySelector('.vs-mic');
 rec.onresult=function(e){
  var interim='';
  for(var i=e.resultIndex;i<e.results.length;i++){
   if(e.results[i].isFinal)finalText+=e.results[i][0].transcript+' ';
   else interim+=e.results[i][0].transcript;
  }
  heard.textContent='শুনছি: '+(finalText+interim);
  var live=(finalText+interim).trim(),now=Date.now();
  if(live.length>=3&&now-(startRec._last||0)>120){
   startRec._last=now;
   var lf=fuzzy(live);
   if(lf.length)renderResults(lf.map(function(x){return{c:x.c}}),
    'শুনতে শুনতেই মিলিয়ে দিচ্ছি…','fuzzy',live);
  }
 };
 rec.onerror=function(e){
  heard.textContent=(e.error==='not-allowed')?'Mic permission লাগবে — browser-এ allow করুন।':'শোনা যায়নি, আবার বলুন।';
  stopRec();
 };
 rec.onend=function(){
  var q=finalText.trim();stopRec();
  if(q){root.querySelector('input').value=q;search(q)}
 };
 try{rec.start()}catch(e){heard.textContent='Mic চালু হয়নি, আবার চেষ্টা করুন।';return}
 b.classList.add('rec');recStart=Date.now();
 var tick=function(){
  var s=Math.floor((Date.now()-recStart)/1000);
  b.textContent='⏹ '+bn(Math.floor(s/60))+':'+bn(('0'+(s%60)).slice(-2))+'/১:০০';
  if(s>=60)stopRec();
 };
 tick();recTimer=setInterval(tick,500);
}
function open(prefill){
 if(!root){
  var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  root=document.createElement('div');root.id='vsRoot';root.setAttribute('role','dialog');
  root.setAttribute('aria-label','Voice Search');
  root.innerHTML='<div class="vs-sheet"><button class="vs-x" aria-label="বন্ধ করুন">✕</button><button class="vs-back" aria-label="Sidebar-এ ফিরে যান" style="border:1px solid rgba(232,196,118,.5);background:rgba(255,255,255,.05);color:#f3ead2;border-radius:999px;padding:7px 13px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;margin-bottom:12px">← Sidebar</button>'
   +'<h3>🎤 <b>Voice</b> Search</h3>'
   +'<p class="vs-sub">Topic-এর নাম না জানলেও চলবে — concept-টা বলুন, যেমন “data সাজানোর নিয়মটা” বা “ভুল প্রশ্ন আবার দেখতে চাই”। কোথায় যাবেন সাজিয়ে দিচ্ছি।</p>'
   +'<div class="vs-row"><input type="text" placeholder="বলুন বা লিখুন…" aria-label="খুঁজুন">'
   +'<button class="vs-mic">🎤 বলুন</button><button class="vs-reset" title="মুছে আবার" aria-label="মুছে আবার search">↺</button></div>'
   +'<div class="vs-heard"></div><div class="vs-list"></div></div>';
  var nav=document.getElementById('glossyNav');
  var anchor=nav&&nav.querySelector('[data-go="voicesearch"]');
  if(nav&&anchor&&anchor.parentNode===nav)nav.insertBefore(root,anchor.nextSibling);
  else if(nav)nav.appendChild(root);
  else document.body.appendChild(root);
  root.querySelector('.vs-x').onclick=close;root.querySelector('.vs-back').onclick=close;
  root.addEventListener('click',function(e){if(e.target===root)close()});
  root.querySelector('.vs-mic').onclick=startRec;
  root.querySelector('.vs-reset').onclick=function(){
   stopRec();searchSeq++;finalText='';
   root.querySelector('input').value='';
   root.querySelector('.vs-heard').textContent='';
   root.querySelector('.vs-list').innerHTML='';
   root.querySelector('.vs-mic').focus();
  };
  var inp=root.querySelector('input');
  inp.addEventListener('keydown',function(e){if(e.key==='Enter')search(inp.value)});
  var deb=null;
  inp.addEventListener('input',function(){clearTimeout(deb);deb=setTimeout(function(){search(inp.value)},180)});
 }
 injectNav();
 /* z206: vsRoot glossyNav-এর ভেতরে, glossyNav থাকে nav panel-এ।
    Search/settings panel খোলা থাকা অবস্থায় rail থেকে voice icon
    চাপলে panel nav-এ না ফিরলে voice panel hidden থেকে normal
    search-ই দেখা যেত — তাই খোলার সময় nav panel-এ switch। */
 document.querySelectorAll('header .sp').forEach(function(p){
  var on=p.getAttribute('data-sp')==='nav';
  p.classList.toggle('on',on);
  if(on)p.removeAttribute('hidden');else p.setAttribute('hidden','');
 });
 document.body.classList.add('menu');document.body.classList.remove('side-off');
 var nav2=document.getElementById('glossyNav');
 var anchor2=nav2&&nav2.querySelector('[data-go="voicesearch"]');
 if(nav2&&root.parentNode!==nav2){if(anchor2)nav2.insertBefore(root,anchor2.nextSibling);else nav2.appendChild(root)}
 if(nav2)nav2.classList.add('vs-takeover');root.style.display='block';vsOpenedAt=Date.now();vsActiveAtOpen=vsActiveKey();
 document.querySelectorAll('[data-go="voicesearch"]').forEach(function(el){el.classList.add('active')});
 if(prefill){root.querySelector('input').value=prefill;search(prefill)}
}
function vsVisiblyOpen(){
 /* sidebar hide করা থাকলে panel state খোলা থাকলেও চোখে দেখা যায় না —
    তখন icon tap মানে আবার খোলা, বন্ধ করা নয় (অন্য icon-এর মতোই) */
 return !!(root&&root.isConnected&&root.style.display!=='none'
  &&document.body.classList.contains('menu')
  &&root.offsetParent!==null);
}
function close(){vsOpenedAt=0;stopRec();if(root)root.style.display='none';var n=document.getElementById('glossyNav');if(n)n.classList.remove('vs-takeover');
 document.querySelectorAll('[data-go="voicesearch"]').forEach(function(el){el.classList.remove('active')})}
window.VoiceSearch={open:open,close:close,search:function(q){open(q)},fuzzy:fuzzy};


/* ===== Admin: শেখা alias approve/reject (শুধু admin) ===== */
function openAdminAlias(){
 if(!isAdmVs()){toast('এটা শুধু admin-এর জন্য।');return}
 var c=cloud();if(!c){toast('সংযোগ তৈরি হয়নি, একটু পরে আবার।');return}
 var fs=c.M.fs;
 var ov=document.createElement('div');
 ov.style.cssText='position:fixed;inset:0;z-index:2147482600;background:var(--bg,#0a1230);color:var(--fg,#f3ead2);overflow:auto;padding:16px;font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif';
 document.body.appendChild(ov);
 function titleOf(id){var x=CAT.filter(function(y){return y.id===id})[0];return x?x.t:id}
 function draw(msg){
  ov.innerHTML='<h3 style="margin:0 0 8px">🎤 Voice search শেখা alias</h3>'
   +'<p style="opacity:.8;font-size:13.5px">AI সাজেশনে user tap করলে phrase→target এখানে জমে। '
   +'Approve করলেই পরের বার ওইভাবে বললে free fuzzy-তেই মিলবে, AI token লাগবে না। '
   +'শুধু phrase+target জমে — voice বা user-এর পরিচয় নয়। Pending ৯০ দিনের বেশি হলে সরিয়ে দেওয়া হয়।</p>'
   +(msg?'<p><b>'+esc(msg)+'</b></p>':'')
   +'<div style="border:1px solid rgba(232,196,118,.5);border-radius:14px;padding:12px;margin:10px 0">'
   +'<h4 style="margin:0 0 6px">✍️ নিজে Fuzzy train করুন (manual)</h4>'
   +'<p style="opacity:.8;font-size:13px;margin:0 0 8px">Phrase/keyword লিখে target বাছুন — save করলেই সঙ্গে সঙ্গে চালু, approve লাগবে না। '
   +'User-দের automatic শেখা আগের মতোই pending-এ আসবে, আপনার approve ছাড়া চালু হবে না।</p>'
   +'<input id="vaPhrase" type="text" placeholder="Phrase, যেমন: জিনিস গুছিয়ে রাখা" '
   +'style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;margin:0 0 8px;font:inherit">'
   +'<select id="vaTarget" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;margin:0 0 8px;font:inherit">'
   +CAT.filter(function(x){return BASE_IDS[x.id]}).map(function(x){
     return '<option value="'+esc(x.id)+'">'+esc(x.t)+'</option>'}).join('')
   +'</select>'
   +'<button id="vaAdd" style="padding:10px 18px;border-radius:10px;font:inherit;font-weight:700">➕ Train করুন (সঙ্গে সঙ্গে চালু)</button>'
   +'<h5 style="margin:14px 0 6px">Bulk paste (এক লাইনে একটা)</h5>'
   +'<p style="opacity:.8;font-size:13px;margin:0 0 8px">প্রতি লাইন: <b>phrase -&gt; target-এর নাম বা id</b>। '
   +'যেমন: জিনিস গুছিয়ে রাখা -&gt; Data Structure</p>'
   +'<textarea id="vaBulk" rows="5" placeholder="phrase -> Data Structure" '
   +'style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;font:inherit"></textarea>'
   +'<button id="vaBulkAdd" style="padding:10px 18px;border-radius:10px;font:inherit;font-weight:700;margin-top:8px">➕ Bulk train করুন</button>'
   +'</div><div id="vaBody">আনা হচ্ছে…</div>'
   +'<p><button id="vaClose" style="padding:9px 16px;border-radius:10px">✕ বন্ধ করুন</button></p>';
  ov.querySelector('#vaClose').onclick=function(){ov.remove()};
  Promise.all([
   fs.getDocs(fs.collection(c.fdb,'voiceAliasPending')),
   fs.getDoc(fs.doc(c.fdb,'adminConfig','voiceAliases'))
  ]).then(function(r){
   var now=Date.now(),groups={},order=[];
   r[0].forEach(function(d){var x=d.data()||{};
    if(x.createdAt&&now-x.createdAt>90*86400000){fs.deleteDoc(d.ref).catch(function(){});return}
    var k=x.phrase+'|'+x.target;
    if(!groups[k]){groups[k]={p:x.phrase,t:x.target,n:0,refs:[]};order.push(k)}
    groups[k].n++;groups[k].refs.push(d.ref)});
   var approved=r[1].exists()?((r[1].data()||{}).items||[]):[];
   var body=ov.querySelector('#vaBody');if(!body)return;
   var html='<h4>⏳ Pending ('+order.length+')</h4>';
   html+=order.length?order.map(function(k,i){var g=groups[k];
    return '<div style="border:1px solid rgba(150,150,180,.4);border-radius:12px;padding:10px;margin:8px 0">'
     +'“'+esc(g.p)+'” → <b>'+esc(titleOf(g.t))+'</b> <span style="opacity:.7">('+bn(g.n)+' বার)</span>'
     +'<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">'
     +'<button data-va-ok="'+i+'" style="padding:8px 14px;border-radius:9px">✅ Approve</button>'
     +'<button data-va-no="'+i+'" style="padding:8px 14px;border-radius:9px">✖ Reject</button></div></div>'}).join('')
    :'<p>কোনো pending alias নেই। (Firestore rules-এ voiceAliasPending publish না হলে user-দের candidate এখানে আসবে না — queue তাদের device-এ থাকবে।)</p>';
   html+='<h4>✅ চালু alias ('+approved.length+')</h4>';
   html+=approved.length?approved.map(function(it,i){
    return '<div style="padding:6px 0;border-bottom:1px solid rgba(150,150,180,.25)">“'+esc(it.p)+'” → <b>'
     +esc(titleOf(it.t))+'</b> <button data-va-edit="'+i+'" style="margin-left:8px;padding:4px 10px;border-radius:8px">✏️ বদলান</button>'
     +' <button data-va-del="'+i+'" style="margin-left:4px;padding:4px 10px;border-radius:8px">সরান</button></div>'}).join('')
    :'<p>এখনো কোনো alias চালু হয়নি।</p>';
   body.innerHTML=html;
   function saveApproved(items){return fs.setDoc(fs.doc(c.fdb,'adminConfig','voiceAliases'),
    {items:items.slice(0,500),updatedAt:Date.now()})}
   function commitApproved(items,msg){
    return saveApproved(items).then(function(){
     try{localStorage.removeItem('itqa_vsearch_learned_v1')}catch(e){}
     applyLearned(items);draw(msg);
    }).catch(function(e){draw('Save হয়নি: '+((e&&e.message)||e))});
   }
   function addManual(pairs){
    var items=approved.slice(),added=0,skipped=0;
    pairs.forEach(function(pr){
     var phrase=norm(pr.p).slice(0,120);
     if(phrase.length<3||!BASE_IDS[pr.t]){skipped++;return}
     if(items.some(function(it){return it.p===phrase&&it.t===pr.t})){skipped++;return}
     items.push({p:phrase,t:pr.t});added++;
    });
    if(!added){draw('নতুন কিছু যোগ হয়নি'+(skipped?' ('+bn(skipped)+'টা বাদ — আগেই আছে বা target মেলেনি)':''));return}
    commitApproved(items,'✅ '+bn(added)+'টা alias train হয়েছে — সঙ্গে সঙ্গে চালু।'
     +(skipped?' '+bn(skipped)+'টা বাদ গেছে।':''));
   }
   var addBtn=ov.querySelector('#vaAdd');
   if(addBtn)addBtn.onclick=function(){
    addManual([{p:ov.querySelector('#vaPhrase').value,t:ov.querySelector('#vaTarget').value}]);
   };
   var bulkBtn=ov.querySelector('#vaBulkAdd');
   if(bulkBtn)bulkBtn.onclick=function(){
    var pairs=[];
    ov.querySelector('#vaBulk').value.split(/\n+/).forEach(function(line){
     var m=line.split(/->|→|=>/);if(m.length<2)return;
     var want=norm(m.slice(1).join(' '));
     var hit=CAT.filter(function(x){return BASE_IDS[x.id]&&(x.id===want||norm(x.t)===want)})[0];
     pairs.push({p:m[0],t:hit?hit.id:''});
    });
    if(!pairs.length){draw('Bulk লাইন পেলাম না — প্রতি লাইনে phrase -> target লিখুন।');return}
    addManual(pairs);
   };
   body.querySelectorAll('[data-va-edit]').forEach(function(b){b.onclick=function(){
    var i=+b.getAttribute('data-va-edit'),it=approved[i];
    var np=window.prompt('Phrase বদলান:',it.p);if(np===null)return;
    np=norm(np).slice(0,120);
    if(np.length<3){draw('Phrase খুব ছোট — বদল হয়নি।');return}
    var items=approved.map(function(x,j){return j===i?{p:np,t:x.t}:x});
    commitApproved(items,'✏️ Alias বদলানো হয়েছে — সঙ্গে সঙ্গে চালু।');
   }});
   body.querySelectorAll('[data-va-ok]').forEach(function(b){b.onclick=function(){
    var g=groups[order[+b.getAttribute('data-va-ok')]];b.disabled=true;
    var items=approved.filter(function(it){return !(it.p===g.p&&it.t===g.t)});
    items.push({p:g.p,t:g.t});
    saveApproved(items).then(function(){
     try{localStorage.removeItem('itqa_vsearch_learned_v1')}catch(e){}
     applyLearned(items);
     return Promise.all(g.refs.map(function(ref){return fs.deleteDoc(ref)}));
    }).then(function(){
     if(window.ITQA_ADMIN_LOG)window.ITQA_ADMIN_LOG('voice-alias-approve',g.p+' -> '+g.t);
     draw('✅ Approve হয়েছে — এখন থেকে free fuzzy-তেই মিলবে।');
    }).catch(function(e){draw('Approve হয়নি: '+((e&&e.message)||e))});
   }});
   body.querySelectorAll('[data-va-no]').forEach(function(b){b.onclick=function(){
    var g=groups[order[+b.getAttribute('data-va-no')]];b.disabled=true;
    Promise.all(g.refs.map(function(ref){return fs.deleteDoc(ref)}))
     .then(function(){draw('✖ Reject করা হয়েছে।')})
     .catch(function(e){draw('Reject হয়নি: '+((e&&e.message)||e))});
   }});
   body.querySelectorAll('[data-va-del]').forEach(function(b){b.onclick=function(){
    var i=+b.getAttribute('data-va-del');b.disabled=true;
    saveApproved(approved.filter(function(_,j){return j!==i}))
     .then(function(){try{localStorage.removeItem('itqa_vsearch_learned_v1')}catch(e){}
      draw('Alias সরানো হয়েছে।')})
     .catch(function(e){draw('সরানো হয়নি: '+((e&&e.message)||e))});
   }});
  }).catch(function(e){
   var body=ov.querySelector('#vaBody');
   if(body)body.innerHTML='<p>আনা যায়নি: '+esc((e&&e.message)||e)
    +'<br>Firestore rules-এ voiceAliasPending publish করা আছে কিনা দেখুন।</p>';
  });
 }
 draw('');
}
window.VoiceSearch.openAdminAlias=openAdminAlias;

/* sidebar entry (z150): glossyNav বড় তালিকা + appRail ছোট rail।
   Search বাক্সে আর mic নেই, তাই বাক্স বড়/shift হবে না। data-go
   থাকায় sidebar reorder/minus ব্যবস্থা নিজে থেকে তুলে নেয়। */
function vsSetIcon(el){
 var old=el.querySelector('svg,img,[class*="icon"],[class*="ico"]');
 var holder=document.createElement('span');holder.textContent='🎤';
 holder.style.cssText='display:inline-flex;flex:none;font-size:19px;line-height:1';
 if(old&&old.parentNode)old.parentNode.replaceChild(holder,old);
 else el.insertBefore(holder,el.firstChild);
}
function injectNav(){
 var nav=document.getElementById('glossyNav');
 if(nav&&!nav.querySelector('[data-go="voicesearch"]')){
  var sample=nav.querySelector('.gn-item[data-go]');
  if(sample){
   var item=sample.cloneNode(true);
   item.setAttribute('data-go','voicesearch');
   item.removeAttribute('data-sb-hidden');item.style.display='';
   item.classList.remove('active');
   var walker=document.createTreeWalker(item,NodeFilter.SHOW_TEXT),nodes=[];
   while(walker.nextNode())nodes.push(walker.currentNode);
   nodes.forEach(function(n,i){n.textContent=i===nodes.length-1?'ভয়েস সার্চ':''});
   if(!nodes.length)item.textContent='🎤 ভয়েস সার্চ';
   item.title='Voice Search — concept বলুন';vsSetIcon(item);
   var anchor=nav.querySelector('.gn-item[data-go="roadmap"]')||nav.querySelector('.gn-item[data-go="account"]');
   if(anchor&&anchor.parentNode===nav)nav.insertBefore(item,anchor.nextSibling);
   else nav.appendChild(item);
  }
 }
 var rail=document.getElementById('appRail');
 if(rail&&!rail.querySelector('[data-go="voicesearch"]')){
  var rs=rail.querySelector('[data-go="roadmap"],[data-go="home"],[data-go]');
  if(rs){
   var rb=rs.cloneNode(true);
   rb.setAttribute('data-go','voicesearch');
   rb.removeAttribute('data-sb-hidden');rb.style.display='';
   rb.classList.remove('active');
   rb.title='ভয়েস সার্চ';rb.setAttribute('aria-label','ভয়েস সার্চ');
   var rw=document.createTreeWalker(rb,NodeFilter.SHOW_TEXT),rn=[];
   while(rw.nextNode())rn.push(rw.currentNode);
   rn.forEach(function(n){n.textContent=''});
   vsSetIcon(rb);
   var spacer=rail.querySelector('.rail-spacer');
   if(spacer)rail.insertBefore(rb,spacer);else rail.appendChild(rb);
  }
 }
}
/* z177: voice panel শুধু voice icon click-এই আসবে; panel-এর বাইরে
   যেকোনো click (Home/menu/module/hide/main body) মানেই panel বন্ধ,
   normal menu ফিরবে — নির্দিষ্ট button-এর তালিকার উপর নির্ভর নয় */
document.addEventListener('click',function(e){
 if(!root||root.style.display==='none')return;
 var t=e.target;
 if(t.closest&&t.closest('#vsRoot'))return;
 if(t.closest&&t.closest('[data-go="voicesearch"]'))return;
 var nb=t.closest&&t.closest('.ri-menu,.gn-mark,#menuBtn,.menu-btn,.hamburger,#hamburger,.nav-toggle,#navToggle');
 var nav=document.getElementById('glossyNav');
 var wasTakeover=!!(nav&&nav.classList.contains('vs-takeover'));
 close();
 if(wasTakeover&&nb){
  /* menu click মানে normal sidebar দেখাও — bundle-এর toggleSidebar
     drawer বন্ধ করে দেবে বলে এখানেই থামাও */
  e.preventDefault();e.stopImmediatePropagation();
  document.body.classList.add('menu');document.body.classList.remove('side-off');
  var hdr=document.querySelector('header');
  if(hdr)hdr.querySelectorAll('.sp').forEach(function(p){
   var on=p.getAttribute('data-sp')==='nav';
   p.classList.toggle('on',on);
   if(on)p.removeAttribute('hidden');else p.setAttribute('hidden','');
  });
 }
},true);
/* click ছাড়া navigation (back/programmatic go) হলেও panel থাকবে না:
   খোলার সময়ের active module বদলে গেলেই বন্ধ */
if(window.MutationObserver){
 var vsMoTimer=null;
 var vsMo=new MutationObserver(function(){
  if(!root||root.style.display==='none'||!vsOpenedAt)return;
  clearTimeout(vsMoTimer);
  vsMoTimer=setTimeout(function(){
   if(!root||root.style.display==='none'||!vsOpenedAt)return;
   if(Date.now()-vsOpenedAt<400)return;
   var now=vsActiveKey();
   if(!now)return;
   if(!vsActiveAtOpen){vsActiveAtOpen=now;return}
   if(now!==vsActiveAtOpen)close();
  },60);
 });
 vsMo.observe(document.body,{attributes:true,attributeFilter:['class'],subtree:true});
}
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('[data-go="voicesearch"]');
 if(!b)return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 if(vsVisiblyOpen())close();else open('');
},true);
var st0=document.createElement('style');st0.textContent=CSS;document.head.appendChild(st0);
close();injectNav();
if(window.MutationObserver){
 var mo=new MutationObserver(function(){injectNav()});
 mo.observe(document.body,{childList:true,subtree:false});
 /* observer থাকে — nav rebuild হলেও icon ফিরে আসে; injectNav আছে কিনা দেখেই থামে, খরচ নেই */
}

/* Guide bn+en + NEW badge */
try{
 if(typeof window.addGuideFeature==='function'){
  window.addGuideFeature({id:'voice-search-guide',
  bn:'<h3>🎤 Voice Search (নতুন)</h3>'
  +'<p>Topic-এর নাম ঠিকমতো না জানলেও concept বললেই হবে — কোথায় যাবেন সাজিয়ে দেবে।</p><ol>'
  +'<li>Sidebar-এর <b>🎤 ভয়েস সার্চ</b> চাপুন — পুরো sidebar জুড়ে আলাদা panel খুলবে, ← Sidebar চাপলে আগের তালিকা ফিরবে।</li>'
  +'<li>বলুন, যেমন “data সাজানোর নিয়মটা” বা “ভুল প্রশ্ন আবার দেখতে চাই”। সর্বোচ্চ ১ মিনিট, button-এ time দেখাবে।</li>'
  +'<li>সাজেশনে চাপলেই সরাসরি ওই topic/feature-এ যাবেন। লিখেও খোঁজা যায়।</li>'
  +'<li>বলতে বলতেই সাজেশন আসবে, অপেক্ষা করতে হবে না। মিল না পেলে নিচে দুটো option আসবে: আবার try করুন, অথবা AI দিয়ে try করুন। AI শুধু আপনি চাপলেই চলবে, দিনে সর্বোচ্চ ৫টা। যত ব্যবহার করবেন, search তত আপনার বলার ধরন শিখে আরও দ্রুত মিলিয়ে দেবে।</li>'
  +'<li>Mic permission শুধু 🎤 চাপলেই চাইবে।</li></ol>',
  en:'<h3>🎤 Voice Search (new)</h3>'
  +'<p>Just say the concept, even if you do not know the topic name — it suggests where to go.</p><ol>'
  +'<li>Tap <b>🎤 ভয়েস সার্চ</b> (Voice Search) in the sidebar — a separate panel opens across the whole sidebar; tap ← Sidebar to return.</li>'
  +'<li>Speak, e.g. “the data sorting rules” or “show my wrong questions again”. Up to 1 minute, timer inside the button.</li>'
  +'<li>Tap a suggestion to go straight to that topic/feature. Typing works too.</li>'
  +'<li>Suggestions appear while you speak, with no waiting. If nothing matches, two options appear below: try again, or try with AI. AI runs only when you tap it, at most 5 times a day. The more you use it, the better it learns how you phrase things and matches faster.</li>'
  +'<li>Microphone permission is asked only when you tap 🎤.</li></ol>'});
 }
 var seen=false;try{seen=localStorage.getItem(GKEY)==='1'}catch(e){}
 if(!seen){
  document.querySelectorAll('[data-go="help"],#helpBtn').forEach(function(b){
   if(!b.querySelector('.vs-newbadge')){
    var s=document.createElement('span');s.className='vs-newbadge';s.textContent='NEW';b.appendChild(s);}
   b.addEventListener('click',function(){
    try{localStorage.setItem(GKEY,'1')}catch(e){}
    document.querySelectorAll('.vs-newbadge').forEach(function(x){x.remove()});
   },{once:true});
  });
 }
}catch(e){}
})();
