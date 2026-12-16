/* গাইডে নতুন ফিচারের বিবরণ — নতুন ফিচার যোগ হলেই এখানে সুন্দর করে লিখতে হবে,
   যাতে নতুন ইউজার পড়ে বুঝতে পারে। (SUBRATA-র স্থায়ী নিয়ম, 2026-12-15) */
(function(){
'use strict';
var GUIDES=window.GUIDE_FEATURES=window.GUIDE_FEATURES||[];
if(typeof window.addGuideFeature!=='function'){
 window.addGuideFeature=function(f){if(f&&f.id&&!GUIDES.some(function(g){return g.id===f.id}))GUIDES.push(f)}}

/* ---------- ১. খোলার সময় লোগো ও লোডিং ---------- */
window.addGuideFeature({id:'splash-loading',
bn:'<h3>✨ অ্যাপ খোলার সময়: লোগো ও লোডিং (নতুন)</h3>'+
'<p>ওয়েবসাইট বা অ্যাপ খুললেই প্রথমে <b>TURING</b> লোগোর অ্যানিমেশন দেখা যাবে, তারপর <b>১% থেকে ১০০%</b> পর্যন্ত লোডিং বার।</p><ul>'+
'<li>শতাংশ আসল লোড অনুযায়ী বাড়ে — লগইন যাচাই আর প্রশ্ন লোড শেষ হলেই ১০০% হয়ে নিজে থেকে ভেতরে ঢুকে যাবে।</li>'+
'<li>কোনো ফাইলের নাম দেখানো হয় না, শুধু “প্রশ্ন লোড হচ্ছে… ৪৫%” ধরনের লেখা ও বার থাকে।</li>'+
'<li>আগে থেকে ডেটা ডিভাইসে থাকলে পুরোটা প্রায় দেড় সেকেন্ডেই শেষ হয়। ইন্টারনেট ধীর হলে একটু বেশি সময় লাগতে পারে — আটকে গেলে নিজে থেকে ছেড়ে দেবে, ভয় নেই।</li>'+
'<li>লোড ব্যর্থ হলে বাংলায় কারণ ও <b>আবার চেষ্টা</b> বাটন আসবে।</li></ul>',
en:'<h3>✨ Opening: logo &amp; loading (new)</h3>'+
'<p>When the website or app opens, first the <b>TURING</b> logo animation plays, then a loading bar from <b>1% to 100%</b>.</p><ul>'+
'<li>The percentage follows real loading — it reaches 100% only when login check and question loading finish, then opens by itself.</li>'+
'<li>No file names are shown, only text like “Loading questions… 45%” with the bar.</li>'+
'<li>With data already on the device the whole thing takes about a second and a half. Slow internet may take a little longer — it releases by itself if stuck.</li>'+
'<li>If loading fails, a Bengali message with a <b>retry</b> button appears.</li></ul>'});

/* ---------- ২. T বাটন ও লজিক পাজল ---------- */
window.addGuideFeature({id:'sidebar-t-logic',
bn:'<h3>🧩 সাইডবারের T বাটন ও লজিক পাজল (নতুন)</h3><ul>'+
'<li>সাইডবারের একদম উপরের <b>T</b> আইকনে চাপ দিলে পুরো সাইডবার <b>বন্ধ</b> হবে, আবার চাপ দিলে <b>খুলবে</b>। বড় স্ক্রিন আর মোবাইল দুটোতেই কাজ করে। সাইডবার খোলা থাকলে T-এর জায়গায় <b>✕</b> দেখায়।</li>'+
'<li>সাইডবারের উপরে ডানদিকের <b>✕</b> চাপলেও সাইডবার বন্ধ হবে — বড় স্ক্রিন আর মোবাইল দুটোতেই। অ্যাপের নামের নিচে আপনার ডিভাইসের সময় অনুযায়ী <b>শুভ সকাল / শুভ দুপুর / শুভ বিকেল / শুভ সন্ধ্যা / শুভ রাত্রি</b> লিখে আপনার নামসহ শুভেচ্ছা দেখাবে (নাম বদলাতে Account / Sync প্যানেল থেকে বদলান)।</li>'+
'<li>পড়ার জায়গা বড় করে দেখতে চাইলে সাইডবার বন্ধ করে নিন, দরকার হলে T চেপে আবার খুলুন।</li>'+
'<li>সাইডবারের <b>লজিক পাজল</b> চাপলে পাজল মডিউল খুলবে, আবার চাপলে বন্ধ হবে। উত্তর বেছে নিন, তারপর <b>পরের পাজল</b> চেপে নতুন পাজলে যান।</li></ul>',
en:'<h3>🧩 Sidebar T button &amp; logic puzzle (new)</h3><ul>'+
'<li>Tap the <b>T</b> icon at the very top of the sidebar to <b>close</b> the whole sidebar, tap again to <b>open</b> it. Works on big screens and mobile. While open it shows <b>✕</b> instead of T.</li>'+
'<li>The <b>✕</b> at the top-right of the sidebar also closes it, on big screens and mobile. Under the app name you will see a greeting by your device time — <b>good morning / midday / afternoon / evening / night</b> in Bengali — with your name (change it in Account / Sync).</li>'+
'<li>Close the sidebar for a bigger reading area; tap T again when you need it.</li>'+
'<li>Tap <b>Logic Puzzle</b> in the sidebar to open the puzzle module, tap again to close. Pick an answer, then tap <b>next puzzle</b> for a new one.</li></ul>'});

/* ---------- ৩. সাম্প্রতিক সার্কুলার ও পরীক্ষা ---------- */
window.addGuideFeature({id:'circulars-guide',
bn:'<h3>📢 সাম্প্রতিক সার্কুলার ও পরীক্ষা (নতুন)</h3>'+
'<p>সরকারি চাকরির সার্কুলার আর ব্যাংকের পরীক্ষার খবর এখন অ্যাপের ভেতরেই পাবেন — নিজে থেকে প্রতিদিন দুইবার হালনাগাদ হয়।</p><ol>'+
'<li>সাইডবারের <b>সাম্প্রতিক সার্কুলার ও পরীক্ষা</b> খুলুন।</li>'+
'<li>উপরে <b>সব / সার্কুলার / পরীক্ষা</b> চিপ দিয়ে ভাগ করে দেখুন। প্রতিটা কার্ডে ধরন লেখা থাকে: সার্কুলার, পরীক্ষা, অ্যাডমিট কার্ড, ফলাফল বা ভাইভা। IT-সংশ্লিষ্ট হলে আলাদা ব্যাজও দেখায়।</li>'+
'<li>আবেদনের শেষ তারিখ থাকলে “আর ৫ দিন বাকি” এভাবে দিন গুনে দেখায়।</li>'+
'<li>কার্ডে চাপ দিলে <b>অফিসিয়াল নোটিশ</b> খুলবে। আবেদনের আগে অবশ্যই অফিসিয়াল নোটিশ নিজে যাচাই করে নিন — এই তালিকা Teletalk Alljobs ও Bangladesh Bank-এর তথ্য থেকে নিজে থেকে তৈরি হয়, মাঝে মাঝে দেরি হতে পারে।</li>'+
'<li>উপরে “শেষ update”-এর সময় দেখা যায়, কতটা তাজা তথ্য বুঝতে ওটা দেখুন।</li></ol>',
en:'<h3>📢 Recent circulars &amp; exams (new)</h3>'+
'<p>Government job circulars and bank exam news are now inside the app — updated automatically twice a day.</p><ol>'+
'<li>Open <b>সাম্প্রতিক সার্কুলার ও পরীক্ষা</b> (Recent circulars &amp; exams) in the sidebar.</li>'+
'<li>Use the <b>All / Circulars / Exams</b> chips to filter. Each card shows its type: circular, exam, admit card, result or viva, with a badge for IT-related posts.</li>'+
'<li>Where there is an application deadline, it counts down in Bengali, e.g. “5 days left”.</li>'+
'<li>Tapping a card opens the <b>official notice</b>. Always verify the official notice yourself before applying — this list is built automatically from Teletalk Alljobs and Bangladesh Bank information and can occasionally lag.</li>'+
'<li>The “last update” time at the top shows how fresh the list is.</li></ol>'});

/* ---------- ৪. ইউজার প্যানেল, প্রাইভেসি ও সবুজ ডট ---------- */
window.addGuideFeature({id:'user-panel-privacy',
bn:'<h3>👤 ইউজার প্যানেল, নাম-ছবি ও সবুজ ডট (নতুন)</h3><ol>'+
'<li>সাইডবারের <b>Account / Sync</b> খুলুন — উপরে আপনার <b>ইউজার প্যানেল</b>: ছবি (না থাকলে নামের প্রথম অক্ষর), নাম ও ইমেইল।</li>'+
'<li>নাম লিখে <b>নাম সেভ</b> করুন (২–৩০ অক্ষর)। <b>ছবি যোগ / বদলান</b> চেপে নিজের ছবি দিন, চাইলে মুছেও ফেলতে পারবেন।</li>'+
'<li><b>দৈনিক পরীক্ষায়</b> আর আলাদা করে নাম চাওয়া হয় না — প্যানেলের নামটাই “পরীক্ষার্থী: …” হিসেবে দেখায় ও ড্যাশবোর্ডে ওঠে।</li>'+
'<li><b>প্রাইভেসি:</b> অন্য ইউজাররা শুধু আপনার <b>ইউজারনেম ও ছবি</b> দেখতে পাবেন — আপনার <b>Gmail অন্য কারো কাছে দেখা যাবে না</b>। নিজের ইমেইল শুধু নিজের প্যানেলেই দেখায়।</li>'+
'<li>নামের পাশে <b>সবুজ ডট</b> জ্বললে বুঝবেন ওই ইউজার এখনই অ্যাক্টিভ আছেন। ডট না থাকলে “কতক্ষণ আগে অ্যাক্টিভ ছিল” লেখা থাকে।</li></ol>',
en:'<h3>👤 User panel, name &amp; photo, green dot (new)</h3><ol>'+
'<li>Open <b>Account / Sync</b> in the sidebar — your <b>user panel</b> is at the top: photo (or initials), name and email.</li>'+
'<li>Type your name and tap <b>Save name</b> (2–30 characters). Tap <b>Add / change photo</b> to set your picture; you can also remove it.</li>'+
'<li>The <b>daily exam</b> no longer asks for a name separately — your panel name shows as the examinee and appears on the dashboard.</li>'+
'<li><b>Privacy:</b> other users see only your <b>username and photo</b> — your <b>Gmail is never shown to anyone else</b>. Your email appears only in your own panel.</li>'+
'<li>A <b>green dot</b> beside a name means that user is active right now. Without the dot, it shows how long ago they were active.</li></ol>'});

/* ---------- ৫. অ্যালগরিদম ল্যাব ভিডিও সেভ ---------- */
window.addGuideFeature({id:'lab-video-save',
bn:'<h3>🎬 অ্যালগরিদম ল্যাব: অ্যানিমেশন ভিডিও সেভ (নতুন)</h3>'+
'<p>অ্যালগরিদম ল্যাবের পুরো অ্যানিমেশন ভিডিও বানিয়ে ডিভাইসে সেভ রাখতে পারবেন, পরে বারবার স্লো মোশনে দেখার জন্য। ভিডিও হবে <b>720p (1280×720), ১৬:৯, 24fps</b> — এক ফ্রেমে তিনটা অংশ: বামে <b>Graph</b>, ডানে উপরে <b>সিউডোকোড ও স্ট্যাটস</b> (চলমান লাইন হাইলাইটসহ), ডানে নিচে <b>Complexity</b>। সেভের আগে <b>👁 প্রিভিউ দেখো</b> চাপলে ভিডিওতে যেই frame যাবে (সব ডাটা/bar মানসহ) ঠিক সেটাই দেখা যাবে; রেকর্ডের সময়ও একই preview চলবে।</p><ol>'+
'<li>সাইডবার থেকে <b>অ্যালগরিদম ল্যাব</b> খুলে একটা টপিক বাছুন। Graph-এর নিচে <b>🎬 ভিডিও সেভ করো</b> অংশ পাবেন।</li>'+
'<li><b>ডিউরেশন</b> স্লাইডারে <b>১০ থেকে ৩০ সেকেন্ড</b> বেছে নিন। পুরো অ্যানিমেশন শুরু থেকে শেষ ওই সময়ের মধ্যে সাজিয়ে ভিডিও হবে — ছোট হলে ধীরে, বড় হলে দ্রুত।</li>'+
'<li><b>ভিডিও সেভ করো</b> চাপুন, progress দেখাবে, চাইলে বাতিলও করা যায়। ফরম্যাট প্রথমে <b>MP4</b>; ডিভাইসে MP4 বানানো না গেলে যেই ফরম্যাট সাপোর্ট করে (MKV/WebM) সেটাই হবে, আসল ফরম্যাট জানিয়ে দেবে।</li>'+
'<li>ভিডিওর নাম হবে <b>টপিকের নাম + তারিখ-সময়</b>, যেমন <b>Bubble_2026-12-15_22-48-55.mp4</b>।</li>'+
'<li>সেভ করা ভিডিও তালিকা থেকে চালান, <b>স্লো মোশন ০.২৫x / ০.৫x / ০.৭৫x / ১x</b> বেছে নিন, loop-ও চালু করা যায়।</li>'+
'<li><b>মেয়াদ:</b> অ্যাপের ভেতরের কপি <b>মাত্র ৩ দিন</b> থাকে (“আর ২ দিন থাকবে” দেখায়), তারপর নিজে মুছে যায়। আগেই মুছতে চাইলে <b>🗑 ডিলিট</b> বাটন আছে।</li>'+
'<li>চিরদিন রাখতে সেভ করা ভিডিওর নিচে <b>💻 কম্পিউটারে সেভ করো</b> (কম্পিউটারের ব্রাউজারে) বা <b>📁 ফাইল ম্যানেজারে সেভ করো</b> (অ্যাপ/মোবাইলে) চাপুন — ওই কপির কোনো মেয়াদ নেই। কম্পিউটারে চাপলে কোন ফোল্ডারে রাখবেন তা বেছে নেওয়ার উইন্ডো খুলবে (না খুললে Downloads ফোল্ডারে ডাউনলোড হবে); অ্যাপে চাপলে ভিডিও সরাসরি ফোনের <b>Downloads</b> ফোল্ডারে যাবে, ফাইল ম্যানেজার থেকে চালাতে পারবেন।</li>'+
'<li><b>ভিডিওর কিছুই ক্লাউডে যায় না</b> — সব আপনার ডিভাইসেই থাকে, ইন্টারনেট ছাড়াই চলবে।</li>'+
'<li>কখনো ভিডিও বানানো না গেলে error-এর পাশে ছোট কোড দেখাবে (যেমন <b>R-EMPTY-WebM</b>) — ওটা জানালে ঠিক কোন ধাপে সমস্যা বোঝা যাবে।</li></ol>',
en:'<h3>🎬 Algorithm Lab: save animation as video (new)</h3>'+
'<p>Save the whole Algorithm Lab animation as a video on your device, to watch again and again in slow motion. Videos are <b>720p (1280×720), 16:9, 24fps</b> with three portions in one frame: <b>graph</b> on the left, <b>pseudocode &amp; stats</b> top-right (running line highlighted), <b>complexity</b> bottom-right. Tap <b>👁 Preview</b> before saving to see the exact frame that will be recorded; the same preview shows while recording.</p><ol>'+
'<li>Open <b>Algorithm Lab</b> from the sidebar and pick a topic. The <b>🎬 Save video</b> card sits under the graph.</li>'+
'<li>Choose a <b>duration of 10 to 30 seconds</b> on the slider. The whole animation, start to finish, is fitted into that time — slowed down if short, sped up if long.</li>'+
'<li>Tap <b>Save video</b>; progress is shown and you can cancel. Format is <b>MP4</b> first; if your device cannot make MP4, it uses a supported format (MKV/WebM) and tells you which.</li>'+
'<li>The file name is <b>topic + date-time</b>, e.g. <b>Bubble_2026-12-15_22-48-55.mp4</b>.</li>'+
'<li>Play saved videos from the list with <b>slow motion 0.25x / 0.5x / 0.75x / 1x</b>, and loop if you like.</li>'+
'<li><b>Expiry:</b> the in-app copy lasts <b>only 3 days</b> (it shows how many days remain), then deletes itself. Use the <b>🗑 delete</b> button to remove it sooner.</li>'+
'<li>To keep it forever, tap <b>💻 Save to computer</b> (desktop browser) or <b>📁 Save to file manager</b> (app/mobile) under the saved video — that copy never expires. On a computer a folder-picker opens (otherwise it downloads to Downloads); in the app the video goes straight to the phone <b>Downloads</b> folder.</li>'+
'<li><b>Nothing about the video goes to the cloud</b> — it stays on your device and plays offline.</li>'+
'<li>If a video ever fails, a small code appears beside the error (e.g. <b>R-EMPTY-WebM</b>) — sharing that code shows exactly which step failed.</li></ol>'});

/* ---------- ৬. ভিজুয়ালাইজেশন / অ্যালগরিদম ল্যাব ---------- */
window.addGuideFeature({id:'visualization-lab',
bn:'<h3>📊 ভিজুয়ালাইজেশন — অ্যালগরিদম ল্যাব</h3>'+
'<p>অ্যালগরিদম মুখস্থ না করে <b>চোখে দেখে</b> শেখার জায়গা। প্রতিটা ধাপে বার/নোড নড়ে, নিচে বাংলায় ব্যাখ্যা আসে, পাশে সিউডোকোডের চলমান লাইন হাইলাইট হয়।</p><ol>'+
'<li>সাইডবারের <b>ভিজুয়ালাইজেশন</b> খুলুন। উপরে ধরন বাছুন: <b>সর্টিং, সার্চিং, ডেটা স্ট্রাকচার, ট্রি ও হিপ, গ্রাফ অ্যালগরিদম, Expression Conversion, Database, নেটওয়ার্ক, অপ্টিমাইজেশন</b>।</li>'+
'<li>তার নিচের ট্যাব থেকে টপিক বাছুন — যেমন বাবল/মার্জ/কুইক সর্ট, লিনিয়ার/বাইনারি সার্চ, স্ট্যাক, কিউ, লিঙ্কড লিস্ট, বাইনারি সার্চ ট্রি, মিন-হিপ, হ্যাশ টেবিল, BFS/DFS, ডাইকস্ট্রা, ক্রুসকাল, প্রিম, Infix/Prefix/Postfix রূপান্তর, ACID, OSI ও TCP/IP, ন্যাপস্যাক, ট্রাভেলিং সেলসম্যান।</li>'+
'<li>নিজের সংখ্যা দিয়ে দেখতে চাইলে উপরের ঘরে কমা দিয়ে সংখ্যা লিখুন (যেমন 5, 3, 8, 1, 4), সার্চিংয়ে খোঁজার সংখ্যাও দিন, তারপর <b>শুরু করো</b> চাপুন। <b>এলোমেলো</b> চাপলে নতুন এলোমেলো সংখ্যা আসবে।</li>'+
'<li><b>চালাও</b> চাপলে অ্যানিমেশন চলবে, আবার চাপলে থামবে। <b>◀ ▶</b> দিয়ে এক ধাপ করে আগান/পেছান, <b>⏮</b> দিয়ে শুরুতে ফিরুন, মাঝের স্লাইডার টেনে যেকোনো ধাপে যান। <b>গতি</b> স্লাইডারে ধীর/দ্রুত করুন। কীবোর্ডে Space = চালাও/থামাও, ← → = ধাপ, Home = শুরু।</li>'+
'<li>প্রতিটা ধাপে নিচের নোট পড়ুন — কেন তুলনা/অদলবদল হচ্ছে তা বাংলায় লেখা থাকে। মাঝে মাঝে <b>হ্যাঁ/না</b> অনুমান প্রশ্ন আসে; আগে নিজে ভাবুন, তারপর উত্তর দিন — এতে মনে থাকে বেশি।</li>'+
'<li>পাশের <b>সিউডোকোড</b> কার্ডে এখন কোন লাইন চলছে তা হাইলাইট হয়। <b>Complexity</b> কার্ডে Time ও Space Complexity, Best/Average/Worst কেস আর এই উদাহরণে কত তুলনা লাগল তা দেখায় — পরীক্ষার জন্য এই অংশটা খুব কাজের।</li>'+
'<li>সর্টিংয়ে <b>🏁 রেস মোড</b>: একই ইনপুটে দুটি সর্ট পাশাপাশি চালিয়ে দেখুন কোনটা কম ধাপে শেষ করে।</li>'+
'<li><b>📝 কুইজ</b> থাকলে টপিক শেষে নিজেকে যাচাই করুন, স্কোর দেখাবে।</li>'+
'<li>পুরো অ্যানিমেশন ভিডিও করে রাখতে Graph-এর নিচের <b>🎬 ভিডিও সেভ করো</b> দেখুন (আলাদা section-এ বিস্তারিত আছে)।</li></ol>'+
'<p><b>শেখার টিপস:</b> প্রথমে ধীর গতিতে ধাপে ধাপে দেখুন, তারপর নিজের সংখ্যা দিয়ে চালান, শেষে Complexity কার্ড পড়ে মুখে বলুন কেন এই জটিলতা।</p>',
en:'<h3>📊 Visualization — Algorithm Lab</h3>'+
'<p>Learn algorithms by <b>watching</b> them instead of memorising. Bars/nodes move step by step, a Bengali note explains each step, and the running pseudocode line is highlighted beside it.</p><ol>'+
'<li>Open <b>ভিজুয়ালাইজেশন</b> (Visualization) in the sidebar. Pick a category at the top: <b>Sorting, Searching, Data Structures, Tree &amp; Heap, Graph Algorithms, Expression Conversion, Database, Network, Optimisation</b>.</li>'+
'<li>Pick a topic tab below — e.g. Bubble/Merge/Quick Sort, Linear/Binary Search, Stack, Queue, Linked List, Binary Search Tree, Min-Heap, Hash Table, BFS/DFS, Dijkstra, Kruskal, Prim, Infix/Prefix/Postfix conversion, ACID, OSI &amp; TCP/IP, Knapsack, Travelling Salesman.</li>'+
'<li>To use your own numbers, type them comma-separated in the top box (e.g. 5, 3, 8, 1, 4), add the target for searching, then tap <b>শুরু করো</b> (Start). <b>এলোমেলো</b> (Random) gives fresh numbers.</li>'+
'<li><b>চালাও</b> (Play) runs the animation, tap again to pause. <b>◀ ▶</b> step one at a time, <b>⏮</b> returns to the start, drag the middle slider to jump to any step, and use the <b>গতি</b> (speed) slider. Keyboard: Space = play/pause, ← → = step, Home = start.</li>'+
'<li>Read the note under each step — it explains in Bengali why a comparison/swap happens. Occasional <b>yes/no</b> prediction questions appear; think first, then answer.</li>'+
'<li>The <b>pseudocode</b> card highlights the line running now. The <b>Complexity</b> card shows time/space complexity, best/average/worst cases and how many comparisons this example took.</li>'+
'<li>In sorting, <b>🏁 Race mode</b> runs two sorts side by side on the same input.</li>'+
'<li>Where a <b>📝 quiz</b> is available, test yourself at the end; your score is shown.</li>'+
'<li>To keep the whole animation as a video, see <b>🎬 Save video</b> under the graph (detailed in its own section).</li></ol>'+
'<p><b>Tip:</b> watch slowly step by step first, then run your own numbers, then read the Complexity card and say aloud why that complexity holds.</p>'});

/* ---------- ৭. সিলেবাস এক্সপ্লোরার ---------- */
window.addGuideFeature({id:'syllabus-explorer',
bn:'<h3>🧭 সিলেবাস এক্সপ্লোরার</h3>'+
'<p>বইয়ের সূচিপত্র ধরে অধ্যায় → টপিক → সেই টপিকের প্রশ্ন, এক জায়গায়। কোন টপিকে কতটা পড়া বাকি তা বোঝার জন্য সবচেয়ে ভালো জায়গা।</p><ol>'+
'<li>সাইডবারের <b>সিলেবাস</b> খুলে উপরের <b>🧭 এক্সপ্লোরার</b> tab চাপুন। বামে/উপরে <b>সূচিপত্র</b> — অধ্যায়ের তালিকা, প্রতিটায় কত টপিক শেষ হয়েছে (যেমন ৩/১০) দেখায়।</li>'+
'<li>অধ্যায় বাছলে তার টপিকগুলো আসে। টপিকে চাপ দিলে <b>মূল কথা</b>, সেই টপিকের <b>রিটেন প্রশ্নোত্তর</b> আর <b>এমসিকিউ</b> (সঠিক উত্তরসহ) একসাথে দেখায়।</li>'+
'<li>টপিক পড়া শেষ হলে <b>পড়া শেষ</b> টিক দিন — সূচিপত্রের হিসাব সঙ্গে সঙ্গে বদলে যাবে।</li>'+
'<li>উপরের সার্চে শব্দ লিখে টপিক খুঁজুন। কিছু না মিললে অন্য শব্দ দিয়ে খুঁজুন।</li>'+
'<li>নিচের <b>আগের অধ্যায় / পরের অধ্যায়</b> দিয়ে অধ্যায় বদলান, <b>বন্ধ</b> চেপে বেরিয়ে আসুন।</li>'+
'<li>কোনো টপিকে “এই টপিকের কোনো প্রশ্ন ডেটা ফাইলে পাওয়া যায়নি” এলে বুঝবেন ওই টপিকের প্রশ্ন এখনো যোগ হয়নি — মূল কথাটা পড়ে নিন।</li></ol>'+
'<p>নিজের বানানো সিলেবাসের জন্য আলাদা <b>📚 সিলেবাস</b> section আছে; এক্সপ্লোরার হলো বইয়ের তৈরি সূচিপত্র।</p>',
en:'<h3>🧭 Syllabus Explorer</h3>'+
'<p>Chapter → topic → that topic’s questions, following the book’s table of contents. The best place to see how much of each topic remains.</p><ol>'+
'<li>Open <b>সিলেবাস</b> (Syllabus) in the sidebar and tap the <b>🧭 এক্সপ্লোরার</b> tab at the top. The <b>contents</b> list shows chapters with how many topics are done (e.g. 3/10).</li>'+
'<li>Pick a chapter to see its topics. Tap a topic for its <b>key points</b>, <b>written Q&amp;A</b> and <b>MCQs</b> with correct answers, all together.</li>'+
'<li>Tick <b>পড়া শেষ</b> (done) when a topic is finished — the contents count updates at once.</li>'+
'<li>Search topics by keyword at the top; try another word if nothing matches.</li>'+
'<li>Use <b>previous / next chapter</b> at the bottom, and <b>বন্ধ</b> (close) to leave.</li>'+
'<li>“No questions found for this topic” means questions are not added yet — read the key points meanwhile.</li></ol>'+
'<p>For your own syllabus see the separate <b>📚 Syllabus</b> section; the Explorer is the book’s ready-made contents.</p>'});

/* ---------- ৮. হোম ও সাইডবার ম্যাপ ---------- */
window.addGuideFeature({id:'home-sidebar-map',
bn:'<h3>🏠 হোম ও সাইডবার — কোনটা কোথায়</h3>'+
'<p>নতুন হলে প্রথমে এই ম্যাপটা দেখে নিন। বামের সরু আইকন সারি (রেল) আর <b>সব অপশন</b> (☰) চাপলে পুরো সাইডবার — দুটোতেই একই জায়গায় যাওয়া যায়। উপরের <b>T</b> চাপলে সাইডবার বন্ধ/খোলে। <b>প্রতিটা আইকনই toggle:</b> একবার চাপলে ওই মডিউল/প্যানেল খুলবে, একই আইকনে আবার চাপলে বন্ধ হয়ে হোমে ফিরবেন; অন্য আইকনে চাপলে আগেরটা বন্ধ হয়ে নতুনটা খুলবে।</p><ul>'+
'<li><b>হোম / Dashboard</b> — মূল প্রশ্নের পেজে ফিরে যাওয়া।</li>'+
'<li><b>সার্চ, ফিল্টার ও প্রগ্রেস</b> — কিওয়ার্ড/#ট্যাগ সার্চ, ফিল্টার রিসেট, সময় মুছুন, গাইড বাটন।</li>'+
'<li><b>MCQ Practice</b> — MCQ মোড; <b>Wrong Tracking / Next Read</b> — ভুল করা MCQ আবার পড়া (শুধু MCQ মোডে)।</li>'+
'<li><b>Self Assessment</b> — সময়বাঁধা পরীক্ষা ও দৈনিক পরীক্ষা।</li>'+
'<li><b>সিলেবাস</b> — একটাই item, ভিতরে দুটো tab: নিজের সিলেবাস আর এক্সপ্লোরার (বইয়ের সূচিপত্র)।</li>'+
'<li><b>ফ্ল্যাশকার্ড, লজিক পাজল, Skim through, শূন্যস্থান পূরণ, কম্পেয়ার কার্ড, ভিজুয়ালাইজেশন</b> — অনুশীলনের আলাদা আলাদা মোড, প্রতিটার বিস্তারিত এই গাইডেই আছে।</li>'+
'<li><b>Reminisce</b> — একটাই item, ভিতরে দুটো tab: আজকের পড়ার লগ আর Day to day progress (গত ৭ দিন)।</li>'+
'<li><b>সাম্প্রতিক সার্কুলার ও পরীক্ষা</b> — সরকারি সার্কুলার/ব্যাংক পরীক্ষার খবর।</li>'+
'<li><b>থিম, ভাষা ও ফন্ট</b> — সাজসজ্জা; <b>Help &amp; Support</b> — এই গাইড; <b>Account / Sync</b> — লগইন, ইউজার প্যানেল, সিঙ্ক।</li></ul>'+
'<p><b>গাইডে খুঁজুন:</b> গাইডের উপরে <b>গাইডে খুঁজুন…</b> ঘরে শব্দ লিখলেই (যেমন “ভিডিও”, “সার্কুলার”, “ভিজুয়ালাইজেশন”) সেই section চলে আসবে। <b>সব খুলুন</b> চাপলে সব section একসাথে খোলে।</p>',
en:'<h3>🏠 Home &amp; sidebar — what is where</h3>'+
'<p>New here? Start with this map. The slim icon rail and the full sidebar (<b>সব অপশন</b> ☰) go to the same places. The <b>T</b> at the top opens/closes the sidebar. <b>Every icon toggles:</b> tap once to open that module/panel, tap the same icon again to close it and return home; tapping another icon closes the previous one and opens the new one.</p><ul>'+
'<li><b>Home / Dashboard</b> — back to the main questions page.</li>'+
'<li><b>Search, filter &amp; progress</b> — keyword/#tag search, filter reset, clear time, guide button.</li>'+
'<li><b>MCQ Practice</b> — MCQ mode; <b>Wrong Tracking / Next Read</b> — re-read wrong MCQs (MCQ mode only).</li>'+
'<li><b>Self Assessment</b> — timed exams and the daily exam.</li>'+
'<li><b>Syllabus</b> — your own syllabus; <b>Syllabus Explorer</b> — study by the book’s contents.</li>'+
'<li><b>Flashcards, Logic Puzzle, Skim through, Fill in the blanks, Compare cards, Visualization</b> — separate practice modes, each detailed in this guide.</li>'+
'<li><b>Reminisce</b> — one item with two tabs inside: today’s study log and Day to day progress (last 7 days).</li>'+
'<li><b>Recent circulars &amp; exams</b> — government circulars and bank exam news.</li>'+
'<li><b>Theme, language &amp; font</b> — appearance; <b>Help &amp; Support</b> — this guide; <b>Account / Sync</b> — login, user panel, sync.</li></ul>'+
'<p>সাইডবারে এখন শুধু <b>রঙিন আইকন</b> — কোনো বর্ডার বা টাইল নেই, প্রতিটা মডিউলের নিজের রঙ; যেটা খোলা আছে তার আইকন গাঢ় রঙে দেখাবে আর নিচে ছোট্ট dot থাকবে।</p>'+
'<p><b>Search the guide:</b> type a word in <b>Search the guide…</b> at the top (e.g. “video”, “circular”, “visualization”) to jump to that section. <b>Expand all</b> opens every section.</p>'});

/* ---------- ৯. প্রশ্নের পার্ট: Previous / Custom / Website ---------- */
window.addGuideFeature({id:'question-parts',
bn:'<h3>🗂 প্রশ্নের পার্ট — Previous Year, Custom Made, Website</h3>'+
'<p>উপরে <b>✍️ Written / 📝 MCQ</b> মোড বাছুন, তার নিচের চিপে পার্ট বাছুন। প্রতিটা চিপে প্রশ্নের সংখ্যাও দেখায়।</p><ul>'+
'<li><b>Previous Year</b> — বিগত বছরের আসল পরীক্ষার প্রশ্ন। Written-এ এর ভেতরে আবার <b>Exam Wise</b> (পরীক্ষা অনুযায়ী, প্রশ্নের পাশে পরীক্ষার নামের ট্যাগ) ও <b>Chapter Wise</b> (অধ্যায় অনুযায়ী) আছে।</li>'+
'<li><b>Custom Made</b> — বিশেষভাবে তৈরি অনুশীলনী প্রশ্ন।</li>'+
'<li><b>Website</b> (MCQ-তে) — ওয়েবসাইট থেকে সংগ্রহ করা MCQ।</li>'+
'<li>প্রতিটা পার্টের ফিল্টার, অগ্রগতি আর শেষ অবস্থা আলাদা মনে থাকে — পার্ট বদলালে আগের পার্টের পড়া হারায় না।</li>'+
'<li>নিচে <b>আরও দেখুন / আরও MCQ</b> চেপে আরও প্রশ্ন আনুন। প্রশ্ন কম দেখালে ফিল্টার/সার্চ চালু আছে কিনা দেখুন, দরকারে <b>রিসেট</b> চাপুন।</li></ul>',
en:'<h3>🗂 Question parts — Previous Year, Custom Made, Website</h3>'+
'<p>Choose <b>✍️ Written / 📝 MCQ</b> at the top, then a part chip below; each chip shows its question count.</p><ul>'+
'<li><b>Previous Year</b> — real past exam questions. In Written it splits into <b>Exam Wise</b> (by exam, with exam-name tags) and <b>Chapter Wise</b> (by chapter).</li>'+
'<li><b>Custom Made</b> — specially prepared practice questions.</li>'+
'<li><b>Website</b> (in MCQ) — MCQs collected from websites.</li>'+
'<li>Each part keeps its own filters, progress and last position — switching parts never loses your reading.</li>'+
'<li>Tap <b>আরও দেখুন / আরও MCQ</b> (show more) for more questions. If too few show, check filters/search or tap <b>Reset</b>.</li></ul>'});

/* ---------- ১০. অ্যাকাউন্ট, লগইন, ব্যাকআপ ---------- */
window.addGuideFeature({id:'account-login-backup',
bn:'<h3>🔐 অ্যাকাউন্ট, লগইন ও ব্যাকআপ</h3><ol>'+
'<li>প্রথমবার <b>নতুন অ্যাকাউন্ট খুলুন</b>: ইমেইল (Gmail) ও পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর) দিন, তারপর ইমেইলে আসা লিংকে <b>ইমেইল যাচাই</b> করুন। যাচাই না হলে প্রশ্ন খুলবে না।</li>'+
'<li>পরে <b>লগইন</b> করুন ইমেইল-পাসওয়ার্ড দিয়ে। পাসওয়ার্ড ভুলে গেলে <b>পাসওয়ার্ড ভুলে গেছেন?</b> চেপে রিসেট লিংক নিন। প্রথম লগইনে ইন্টারনেট লাগবে; পরে প্রশ্ন ডিভাইসে ক্যাশ থাকে।</li>'+
'<li>লগইন থাকলে অগ্রগতি, স্টার, রিভিশন, সিলেবাস, ফ্ল্যাশকার্ড ইত্যাদি <b>Cloud Sync</b>-এ অন্য ডিভাইসেও যায় (বিস্তারিত Cloud Sync section-এ)। <b>Account / Sync</b>-এ <b>⟳ সিঙ্ক</b> চেপে এখনই পাঠাতে পারেন, <b>লগআউট</b> দিয়ে বেরোতে পারেন।</li>'+
'<li><b>ব্যাকআপ:</b> গাইডের একদম উপরে <b>⬇ আমার ডেটার ব্যাকআপ</b> চাপলে আপনার ডেটার ফাইল নামবে; নতুন ডিভাইসে <b>⬆ ব্যাকআপ ফিরিয়ে আনুন</b> দিয়ে সেই ফাইল বেছে ফিরিয়ে আনুন।</li>'+
'<li>প্রশ্ন পুরনো দেখালে বা আটকে গেলে <b>🧹 প্রশ্নের ক্যাশ মুছুন</b> চাপুন — পরেরবার তাজা প্রশ্ন নামবে (ইন্টারনেট লাগবে)। আপনার অগ্রগতি মুছবে না।</li></ol>',
en:'<h3>🔐 Account, login &amp; backup</h3><ol>'+
'<li>First time, <b>create an account</b> with email (Gmail) and a password (at least 8 characters), then <b>verify your email</b> from the link sent to you. Questions stay locked until verified.</li>'+
'<li>Afterwards <b>log in</b> with email and password. Forgot it? Use <b>Forgot password?</b> for a reset link. First login needs internet; questions are then cached on the device.</li>'+
'<li>While logged in, progress, stars, revision, syllabus, flashcards etc. sync to other devices via <b>Cloud Sync</b> (see its section). In <b>Account / Sync</b>, tap <b>⟳ Sync</b> to send now, or <b>Logout</b> to leave.</li>'+
'<li><b>Backup:</b> at the very top of this guide, <b>⬇ আমার ডেটার ব্যাকআপ</b> downloads your data file; on a new device use <b>⬆ ব্যাকআপ ফিরিয়ে আনুন</b> and pick that file to restore.</li>'+
'<li>If questions look stale or stuck, tap <b>🧹 প্রশ্নের ক্যাশ মুছুন</b> (clear question cache) — fresh questions download next time (internet needed). Your progress is not deleted.</li></ol>'});

/* ---------- ১১. ডাউনলোডস, রিসাইকেল বিন, মাইগ্রেশন (বিস্তারিত) ---------- */
window.addGuideFeature({id:'downloads-recycle-migration',
bn:'<h3>📥 ডাউনলোডস, ♻️ রিসাইকেল বিন ও 📦 ডাটা মাইগ্রেশন</h3><ul>'+
'<li><b>📥 ডাউনলোডস</b> — তৈরি করা সব PDF/ছবি রিপোর্ট এক জায়গায়। যেকোনোটা খুলে দেখুন, ফাইলে সেভ/শেয়ার করুন, বা একটি/সব মুছে ফেলুন। লগইন থাকলে রিপোর্ট ফাইল ক্লাউডেও যায় (সর্বোচ্চ ১০টি, প্রতিটি ৩ MB)।</li>'+
'<li><b>♻️ রিসাইকেল বিন</b> — ভুলে Reminisce লগ বা পড়ার সময় মুছে ফেললে পরের দিন রাত ১১:৫৯ পর্যন্ত এখান থেকে ফিরিয়ে আনা যায়। তারপর স্থায়ীভাবে মুছে যায়, তাই দরকার হলে দ্রুত ফিরিয়ে আনুন।</li>'+
'<li><b>📦 ডাটা মাইগ্রেশন</b> — অন্য ডিভাইসের পুরনো ডেটা (৭ দিনের বেশি পুরনো) এই ডিভাইসে আনতে। শর্ত: ওই ডিভাইসে অ্যাপ খোলা ও একই অ্যাকাউন্টে লগইন থাকতে হবে, দুটোতেই ইন্টারনেট লাগবে। নির্দেশনা মেনে <b>হ্যাঁ, মাইগ্রেট করুন</b> চাপুন।</li></ul>',
en:'<h3>📥 Downloads, ♻️ Recycle Bin &amp; 📦 Data migration</h3><ul>'+
'<li><b>📥 Downloads</b> — every generated PDF/image report in one place. Open, save/share, or delete one or all. While logged in, report files also sync to the cloud (max 10, 3 MB each).</li>'+
'<li><b>♻️ Recycle Bin</b> — deleted Reminisce logs and reading times can be restored until 11:59 PM the next day, then they are gone for good — restore quickly if needed.</li>'+
'<li><b>📦 Data migration</b> — bring older data (more than 7 days) from your other device. That device must have the app open and logged into the same account, with internet on both. Follow the prompts and confirm.</li></ul>'});

/* ---------- ১২. Skim through (বিস্তারিত) ---------- */
window.addGuideFeature({id:'skim-detail',
bn:'<h3>⚡ Skim through — দ্রুত রিভিশন (বিস্তারিত)</h3>'+
'<p>পরীক্ষার আগে পুরো অধ্যায় ঝটপট ঝালাই করার মোড।</p><ol>'+
'<li>সাইডবারের <b>Skim through</b> খুলে অধ্যায় বাছুন।</li>'+
'<li>লিখিত প্রশ্নে প্রথমে <b>মূল পয়েন্ট</b> দেখায় — নিজে মনে করার চেষ্টা করুন, তারপর <b>পুরো উত্তর</b> খুলে মিলিয়ে নিন। MCQ-তে সঠিক উত্তর ও ব্যাখ্যা দেখায়।</li>'+
'<li>মনে থাকলে <b>বুঝেছি</b> টিক দিন — অগ্রগতি গোনা হবে, কোনটা বাকি তা বোঝা যাবে।</li>'+
'<li>যেটা মনে নেই সেটা টিক না দিয়ে রেখে দিন, পরে আবার Skim করলে সেগুলোতেই মনোযোগ দিন।</li></ol>',
en:'<h3>⚡ Skim through — fast revision (detail)</h3>'+
'<p>Quickly refresh a whole chapter before an exam.</p><ol>'+
'<li>Open <b>Skim through</b> in the sidebar and pick a chapter.</li>'+
'<li>Written questions show <b>key points</b> first — try to recall, then open the <b>full answer</b> to check. MCQs show the correct answer and explanation.</li>'+
'<li>Tick <b>বুঝেছি</b> (Got it) when you remember — progress is counted so you can see what remains.</li>'+
'<li>Leave forgotten ones unticked and focus on those next time.</li></ol>'});

/* ---------- ১৩. ব্লগ (text-only, ২৪ ঘণ্টা) ---------- */
window.addGuideFeature({id:'blog-guide',
bn:'<h3>✍️ ব্লগ — সবার আলোচনা (নতুন)</h3>'+
'<p>সাইডবারের <b>ব্লগ</b> হলো সব ইউজারের আলোচনার জায়গা — পড়া, পরীক্ষা বা যেকোনো বিষয়ে লিখতে পারবেন।</p><ol>'+
'<li>সাইডবারের <b>ব্লগ</b> খুলুন। সর্বশেষ ৩০টা লেখা দেখা যাবে, আরো পুরনো দেখতে নিচের <b>আরো পুরনো দেখুন</b> চাপুন।</li>'+
'<li>নিচের বাক্সে লিখে <b>পাঠান</b> চাপুন। <b>শুধু লেখা</b> পাঠানো যায় — ছবি, ফাইল বা ভিডিও নয়। একবারে সর্বোচ্চ <b>৫০০ অক্ষর</b>।</li>'+
'<li>কাউকে ডাকতে লেখার মধ্যে <b>@</b> লিখুন — সব user-এর নামের সাজেশন আসবে (নাম লিখতে থাকলে তালিকা ছোট হবে), নাম বেছে নিলেই <b>@নাম</b> বসে যাবে। যাকে mention করবেন, ব্লগ/সাইট খোলা থাকলে তিনি ভাসমান notification পাবেন।</li>'+
'<li><b>Mention notification ও unread badge (নতুন):</b> কাউকে <b>@mention</b> করে লেখা পাঠালে তাঁর কাছে সঙ্গে সঙ্গে <b>notification</b> যাবে (সাইট/অ্যাপ খোলা থাকলে ভাসমান কার্ড, browser permission দেওয়া থাকলে browser notification-ও) — ব্লগ বন্ধ থাকলেও। না-পড়া mention-এর <b>সংখ্যা ব্লগ আইকনের ওপর লাল badge</b>-এ দেখাবে। ব্লগ খুলে লেখাটা পড়লেই badge কমে যাবে, আর যিনি পাঠিয়েছেন তাঁর লেখার নিচে <b>✓✓ পড়েছেন</b> ও পড়ার <b>সময়</b> দেখাবে; না পড়লে <b>✓ এখনো পড়েননি</b> থাকবে। এক লেখায় সর্বোচ্চ ৫ জনকে mention করা যায়, mention-এর হিসাবও লেখার মতোই ২৪ ঘণ্টায় মুছে যায়।</li>'+
'<li>প্রতিটা লেখা <b>২৪ ঘণ্টা</b> পর নিজে থেকে মুছে যায়। লেখার পাশে কতক্ষণ থাকবে তা দেখা যায়, তাই দরকারি কিছু থাকলে নিজের কাছে রেখে দিন।</li>'+
'<li>নাম set করা না থাকলে আপনার <b>Gmail মিলিয়ে একটা নাম automatic</b> বসে যাবে, যাতে ব্লগে নাম দেখায় আর mention করা যায় — পরে <b>Account / Sync</b> প্যানেল থেকে যেকোনো সময় বদলাতে পারবেন। পুরনো নামহীন লেখায় <b>Anonymous</b> নাম দেখাবে।</li>'+
'<li>অন্যরা শুধু আপনার <b>নাম ও ছবি</b> দেখবেন, Gmail নয়। নামের পাশে সবুজ ডট থাকলে তিনি এখনই অ্যাক্টিভ।</li>'+
'<li>নিজের লেখা 🗑 চেপে মুছতে পারবেন। ভিড় এড়াতে দুটো লেখার মাঝে ১০ সেকেন্ড বিরতি থাকে, দিনে একজন সর্বোচ্চ ৫০টা লেখা পাঠাতে পারবেন।</li>'+
'<li>ব্লগ আইকনে আবার চাপ দিলে ব্লগ বন্ধ হয়ে যাবে।</li></ol>',
en:'<h3>✍️ Blog — community discussion (new)</h3>'+
'<p>The sidebar <b>ব্লগ</b> (Blog) is where all users discuss study, exams and anything else.</p><ol>'+
'<li>Open <b>ব্লগ</b> in the sidebar. The latest 30 posts show first; tap <b>আরো পুরনো দেখুন</b> (Show older) for more.</li>'+
'<li>Type in the box below and tap <b>পাঠান</b> (Send). <b>Text only</b> — no photos, files or videos. Maximum <b>500 characters</b> per post.</li>'+
'<li>Type <b>@</b> to mention someone — pick from the username suggestions (keep typing to narrow the list) and <b>@name</b> is inserted. They get a floating notification while the blog/site is open.</li>'+
'<li><b>Mention notifications &amp; unread badge (new):</b> when you <b>@mention</b> someone, they get a <b>notification</b> right away (a floating card while the site/app is open, plus a browser notification if permission is granted) — even if their blog is closed. The number of unread mentions shows as a <b>red badge on the Blog icon</b>. Opening the blog and reading the post clears it, and under your own post you will see <b>✓✓ read</b> with the <b>time</b> they read it, or <b>✓ not read yet</b>. You can mention up to 5 people per post, and mention records expire after 24 hours like the posts.</li>'+
'<li>Every post is deleted automatically after <b>24 hours</b>. Each post shows how long it will stay, so keep your own copy of anything important.</li>'+
'<li>If you never set a name, one is <b>created automatically from your Gmail</b> so your blog posts show a name and you can be mentioned — change it any time in <b>Account / Sync</b>. Old nameless posts show as <b>Anonymous</b>.</li>'+
'<li>Others see only your <b>name and photo</b>, never your Gmail. A green dot beside a name means that user is active now.</li>'+
'<li>Delete your own post with 🗑. To avoid flooding there is a 10-second gap between posts and a limit of 50 posts per person per day.</li>'+
'<li>Tap the Blog icon again to close the blog.</li></ol>'});

/* ---------- ১৪. স্টাডি প্ল্যান ---------- */
window.addGuideFeature({id:'study-plan-guide',
bn:'<h3>🗓️ স্টাডি প্ল্যান — ১ থেকে ৭ দিনের টার্গেট (নতুন)</h3><ol>'+
'<li>সাইডবারের <b>স্টাডি প্ল্যান</b> খুলুন। নাম, শুরুর তারিখ আর <b>১–৭ দিন</b> বেছে <b>প্ল্যান বানান</b> চাপুন।</li>'+
'<li>প্রতিটা দিনের জন্য <b>টার্গেট যোগ করুন</b>: বিষয়, তারিখ, শুরুর সময়, কতক্ষণ পড়বেন, আর পরিমাণ (যেমন ৫০টা MCQ)। টার্গেট বদলানো বা মোছাও যায়।</li>'+
'<li><b>রিমাইন্ডার:</b> প্ল্যান বানানোর সময় বেছে নিন কত মিনিট আগে মনে করিয়ে দেবে (৫/১০/১৫/৩০)। সময় হলে পর্দার নিচে <b>ভাসমান কার্ড</b> আসবে — <b>এখনই শুরু করি</b>, <b>৫ মিনিট পরে মনে করাও</b> বা বন্ধ করা যাবে। চাইলে <b>ব্রাউজার নোটিফিকেশন</b>-ও চালু করতে পারবেন। মনে রাখুন: সাইট/অ্যাপ খোলা থাকলেই রিমাইন্ডার আসে; অ্যাপ পুরো বন্ধ থাকলে আসবে না।</li>'+
'<li>টার্গেট শেষ হলে <b>✅ সম্পন্ন করেছি</b> চাপুন। সময় পেরিয়ে গেলে আর সম্পন্ন না করলে টার্গেটটা নিজে থেকে <b>❌ ফেইল / মিসড</b> marked হয়ে থেকে যাবে — উপরে সাফল্যের শতাংশও দেখা যাবে।</li>'+
'<li>ফেইল টার্গেট <b>আগামীকাল একই সময়ে</b> সরিয়ে আবার চেষ্টা করা যায়।</li>'+
'<li>প্ল্যান আপনার অ্যাকাউন্টে সিঙ্ক হয়, তাই অন্য ডিভাইসে লগইন করলেও পাবেন। আইকনে আবার চাপ দিলে প্ল্যান বন্ধ হবে।</li></ol>',
en:'<h3>🗓️ Study Plan — 1 to 7 day targets (new)</h3><ol>'+
'<li>Open <b>স্টাডি প্ল্যান</b> (Study Plan) in the sidebar. Choose a name, start date and <b>1–7 days</b>, then tap <b>প্ল্যান বানান</b> (Create plan).</li>'+
'<li>Add a <b>target</b> for each day: topic, date, start time, how long, and an amount (e.g. 50 MCQs). Targets can be edited or deleted.</li>'+
'<li><b>Reminder:</b> when creating the plan choose how many minutes before to be reminded (5/10/15/30). A <b>floating card</b> appears at the bottom — start now, snooze 5 minutes, or dismiss. You can also enable <b>browser notifications</b>. Note: reminders arrive while the site/app is open; they will not arrive if the app is fully closed.</li>'+
'<li>Tap <b>✅ সম্পন্ন করেছি</b> (Done) when finished. If the time passes without it, the target is automatically marked <b>❌ Failed / Missed</b> and stays in your history, with a success percentage at the top.</li>'+
'<li>A failed target can be moved to <b>tomorrow at the same time</b> to try again.</li>'+
'<li>Your plan syncs to your account, so it is there when you log in on another device. Tap the icon again to close.</li></ol>'});

/* ---------- ১৫. মুড-ভিত্তিক স্টাডি প্ল্যান ---------- */
window.addGuideFeature({id:'mood-study-plan-guide',
bn:'<h3>💭 আজ মন কেমন? — মুড অনুযায়ী স্টাডি প্ল্যান (নতুন)</h3><ol>' +
'<li>সাইডবারের <b>স্টাডি প্ল্যান</b> খুলুন। একদম উপরে <b>💭 আজ মন কেমন?</b> কার্ডে ড্রপডাউন তালিকা থেকে এখনকার মনের অবস্থা বেছে নিন — মোট <b>১০ ধরনের</b> অপশন আছে: খুব এনার্জি আছে, পুরো ফোকাসড, সাধারণ/ঠিকঠাক, আত্মবিশ্বাসী-চ্যালেঞ্জ চাই, ক্লান্ত, ঘুম ঘুম, স্ট্রেসড, মন বসছে না, বোরিং লাগছে, মন খারাপ।</li>' +
'<li>বেছে নিলেই সেই মুড অনুযায়ী <b>২–৪ ধাপের সেশন প্ল্যান</b> তৈরি হয়ে যাবে — প্রতিটা ধাপে কত মিনিট আর কতটা প্রশ্ন, তা লেখা থাকবে। এনার্জি/আত্মবিশ্বাস থাকলে কঠিন ও লম্বা সেশন, ক্লান্ত/ঘুম ঘুম হলে ছোট সহজ রিভিশন, স্ট্রেসড হলে টাইমার-চাপ ছাড়া শান্ত পড়া, মন না বসলে বা বোরিং লাগলে পাজল-অ্যানিমেশনের ছোট ধাপ।</li>' +
'<li>প্রতিটা ধাপের <b>▶ পড়তে যান</b> চাপলেই সেই ধরনের প্রশ্ন/মডিউল সরাসরি খুলে যাবে — যেমন MCQ, Written, ফ্ল্যাশকার্ড, Skim, ভিজুয়ালাইজেশন বা লজিক পাজল।</li>' +
'<li>ধাপ শেষ হলে <b>✅ শেষ</b> চাপুন; উপরে দেখা যাবে কয়টা ধাপ শেষ হলো। মন বদলে গেলে ড্রপডাউন থেকে নতুন মুড বেছে নিন, বা <b>🔄 প্ল্যান আবার বানান</b> চেপে নতুন করে শুরু করুন।</li>' +
'<li>মুড প্ল্যান <b>cloud-এ একদমই জমা হয় না</b> — শুধু অ্যাপ/ওয়েবসাইট খোলা থাকা অবস্থায় এই ডিভাইসেই থাকে, বন্ধ করলেই মুছে যায়। এটা ১–৭ দিনের প্ল্যানের পাশাপাশি আলাদা অপশন — দুটোই একসঙ্গে ব্যবহার করা যায়।</li></ol>',
en:'<h3>💭 How is your mind today? — Mood-based Study Plan (new)</h3><ol>' +
'<li>Open <b>স্টাডি প্ল্যান</b> (Study Plan) in the sidebar. At the top, in the <b>💭 আজ মন কেমন?</b> (How is your mind today?) card, pick your current mood from the dropdown — <b>10 options</b>: full of energy, fully focused, normal/okay, confident and wanting a challenge, tired, sleepy, stressed, cannot concentrate, bored, or feeling low.</li>' +
'<li>A <b>2–4 step session plan</b> is generated for that mood, each step showing minutes and question count. Energy/confidence gets a harder, longer session; tired/sleepy gets short easy revision; stressed gets calm study with no timer pressure; distracted/bored gets short puzzle and animation steps.</li>' +
'<li>Tap <b>▶ পড়তে যান</b> (Go study) on any step and that type of questions/module opens directly — MCQ, Written, flashcards, Skim, visualization or logic puzzle.</li>' +
'<li>Tap <b>✅ শেষ</b> (Done) when a step is finished; progress shows at the top. If your mood changes, pick a new mood from the dropdown, or tap <b>🔄 প্ল্যান আবার বানান</b> (Regenerate) to start fresh.</li>' +
'<li>The mood plan is <b>never stored in the cloud</b> — it lives only on this device while the app/website is open and vanishes when you close it. It sits beside the 1–7 day plan — both can be used together.</li></ol>'});

/* ---------- ১৬. টপিক ব্যাজ ---------- */
window.addGuideFeature({id:'topic-badges-guide',
bn:'<h3>🏅 টপিক ব্যাজ — পড়লেই নামের পাশে ব্যাজ (নতুন)</h3><ol>' +
'<li>যে টপিক আপনি বেশি পড়বেন আর MCQ সঠিক করবেন, সেই টপিকের <b>ব্যাজ</b> পাবেন — যেমন <b>⭐ Database Pro</b> বা <b>💎 Database Premium</b>। টপিকগুলো আসল অধ্যায় থেকেই: Database, Programming, Operating Systems, Networking, Cybersecurity ইত্যাদি।</li>' +
'<li><b>পয়েন্টের হিসাব:</b> Written প্রশ্ন পড়া = ২ পয়েন্ট, MCQ সঠিক = ৩ পয়েন্ট। স্তর চারটা: <b>🌱 Starter</b> ৩৮ পয়েন্ট · <b>⭐ Pro</b> ১৫০ পয়েন্ট · <b>💎 Premium</b> ৩৭৫ পয়েন্ট ও কমপক্ষে ৪৫টা MCQ সঠিক · <b>👑 Master</b> ৭৫০ পয়েন্ট, কমপক্ষে ১২০টা MCQ সঠিক ও নির্ভুলতা ৬০% বা বেশি।</li>' +
'<li>আপনার <b>সেরা ৩ ব্যাজ</b> নামের পাশে ছোট pill হিসেবে অন্য user-রাও দেখতে পাবে — ব্লগে, দৈনিক পরীক্ষার ড্যাশবোর্ডে আর ইউজার তালিকায়। এতে বোঝা যাবে কে কোন টপিকে কতটা পড়েছে। আপনার Gmail আগের মতোই লুকানো থাকবে।</li>' +
'<li>নিজের সব ব্যাজ আর পরের ব্যাজ পেতে কতটা বাকি, তা দেখতে <b>Account / Sync</b> প্যানেলে <b>🏅 আমার টপিক ব্যাজ</b> অংশটা দেখুন — প্রতিটা টপিকের progress bar ও শর্ত লেখা আছে।</li>' +
'<li>প্রতিটা ব্যাজের <b>মেয়াদ ৩০ দিন</b> — এই ছোট তথ্যটা (কোন ব্যাজ পেয়েছেন) cloud-এ ৩০ দিন থাকে। ওই টপিকে পড়া/MCQ চালিয়ে গেলে মেয়াদ আবার বেড়ে যাবে; ৩০ দিন কোনো অগ্রগতি না হলে ব্যাজটা আর নামের পাশে দেখাবে না, আবার অর্জন করলেই ফিরে আসবে। ব্যাজ নিজে থেকে হালনাগাদ হয়, আলাদা করে কিছু করতে হয় না।</li>'+
'<li>নতুন স্তরের ব্যাজ অর্জন হলেই <b>🎉 অভিনন্দন popup</b> আসবে — motivational quoteসহ ব্যাজের animation দেখিয়ে ব্যাজটা profile-এ যোগ হবে। একই ব্যাজের জন্য popup একবারই আসবে; বন্ধ করতে <b>ধন্যবাদ ✓</b> চাপুন।</li></ol>',
en:'<h3>🏅 Topic Badges — study earns a badge beside your name (new)</h3><ol>' +
'<li>The more you read a topic and answer its MCQs correctly, the higher your <b>badge</b> for that topic — e.g. <b>⭐ Database Pro</b> or <b>💎 Database Premium</b>. Topics come from the real chapters: Database, Programming, Operating Systems, Networking, Cybersecurity and more.</li>' +
'<li><b>Points:</b> a Written question read = 2 points, a correct MCQ = 3 points. Four tiers: <b>🌱 Starter</b> 38 points · <b>⭐ Pro</b> 150 points · <b>💎 Premium</b> 375 points and at least 45 correct MCQs · <b>👑 Master</b> 750 points, at least 120 correct MCQs and 60%+ accuracy.</li>' +
'<li>Your <b>top 3 badges</b> show as a small pill beside your name for other users too — in the blog, the daily-exam dashboard and the user list — so everyone can see who has studied what. Your Gmail stays hidden as before.</li>' +
'<li>See all your badges and how far the next one is in <b>Account / Sync</b> under <b>🏅 আমার টপিক ব্যাজ</b> (My topic badges), with a progress bar and criteria per topic.</li>' +
'<li>Each badge is <b>valid for 30 days</b> — this small record (which badge you earned) is kept in the cloud for 30 days. Keep studying that topic and the validity renews; with no progress for 30 days the badge stops showing beside your name until you earn it again. Badges update by themselves.</li>'+
'<li>Earning a new tier shows a <b>🎉 congratulations popup</b> with a motivational quote and badge animation, then the badge is added to your profile. It shows once per badge; tap <b>ধন্যবাদ ✓</b> to close.</li></ol>'});


/* ---------- ১৭. নতুন ফিচারে গাইড আইকন জ্বলজ্বল ---------- */
window.addGuideFeature({id:'guide-glow-guide',
bn:'<h3>✨ নতুন ফিচার এলে গাইড আইকন জ্বলজ্বল করবে (নতুন)</h3><ol>' +
'<li>যখনই নতুন ফিচার বা মোড চালু হবে, তার বিবরণ এই <b>গাইড</b> সেকশনেই লেখা থাকবে — কী, কোথায় চাপতে হবে, ধাপে ধাপে নিয়ম আর সীমা।</li>' +
'<li>নতুন কিছু এলে সাইডবার ও উপরের <b>গাইড আইকন জ্বলজ্বল করবে</b> আর পাশে ছোট <b>NEW</b> চিহ্ন দেখাবে, যাতে সহজেই বোঝা যায় নতুন কিছু চালু হয়েছে।</li>' +
'<li>গাইড খুললেই জ্বলজ্বল থেমে যাবে। গাইডের ভিতরে নতুন সেকশনগুলো <b>✨ নতুন</b> চিহ্ন দিয়ে আলাদা করে দেখানো হবে।</li>' +
'<li>এই "দেখা হয়েছে" তথ্যটা শুধু আপনার ডিভাইসেই থাকে, cloud-এ যায় না। পরেরবার নতুন ফিচার এলে আইকন আবার জ্বলজ্বল করবে।</li></ol>',
en:'<h3>✨ The Guide icon glows when a new feature arrives (new)</h3><ol>' +
'<li>Whenever a new feature or mode launches, its explanation is written here in the <b>Guide</b> — what it is, where to tap, step by step, and its limits.</li>' +
'<li>When something new arrives, the <b>Guide icon glows</b> in the sidebar and at the top, with a small <b>NEW</b> badge, so it is easy to notice.</li>' +
'<li>Opening the Guide stops the glow. Inside, the new sections are marked <b>✨ NEW</b>.</li>' +
'<li>This “seen” marker stays only on your device, never in the cloud. The icon glows again at the next new feature.</li></ol>'});

/* নতুন গাইড এন্ট্রির version — নতুন ফিচার যোগ হলেই version বাড়াতে হবে,
   তাহলেই গাইড আইকন আবার জ্বলজ্বল করবে। */
/* ---------- আইকন সেট (থিম সেটিংসে ৫টা সেট) ---------- */
window.addGuideFeature({id:'icon-sets-guide',
bn:'<h3>🎨 আইকন সেট — ৫টা সেট থেকে বেছে নিন (নতুন)</h3>'+
'<p>সাইডবারের আইকনগুলোর চেহারা এখন নিজে বেছে নেওয়া যায়। কোনো সেটেই আইকনের চারপাশে বর্ডার বা বাক্স থাকে না — শুধু আইকন।</p><ul>'+
'<li>যেখানে যাবেন: সাইডবারে <b>থিম, ভাষা ও ফন্ট</b> খুলুন, নিচে <b>🎨 আইকন সেট</b> অংশে ৫টা সেট দেখা যাবে, প্রতিটার ছোট্ট preview-সহ।</li>'+
'<li>সেটগুলো সম্পূর্ণ ভিন্ন design-এর: <b>রঙিন ইমোজি</b> 🏠📚, <b>লাইন আইকন</b> (রঙিন outline), <b>ডুয়োটোন ভরা</b> (ভরা আকৃতি), <b>জ্যামিতিক আকৃতি</b> ◆▲●, <b>গ্লসি 3D</b> (gradient-ভরা আইকন, highlight আর নরম shadow-সহ)।</li>'+
'<li>যেকোনো একটা সেটে <b>চাপ দিলেই</b> rail আর drawer — দুই জায়গার সব আইকন সঙ্গে সঙ্গে বদলে যাবে। বেছে নেওয়া সেটে <b>✓</b> চিহ্ন থাকবে।</li>'+
'<li>পছন্দটা ডিভাইসে মনে থাকবে — অ্যাপ/সাইট আবার খুললেও একই সেট থাকবে। যেকোনো সময় আবার বদলানো যায়।</li></ul>',
en:'<h3>🎨 Icon Sets — choose from 5 sets (new)</h3>'+
'<p>You can now choose how the sidebar icons look. No set has borders or boxes around icons — just the icons.</p><ul>'+
'<li>Where: open <b>Theme, Language &amp; Font</b> in the sidebar; below it, <b>🎨 Icon Set</b> shows 5 sets, each with a mini preview.</li>'+
'<li>Five genuinely different designs: <b>Colourful Emoji</b>, <b>Line Icons</b> (coloured outlines), <b>Duotone Filled</b> (filled shapes), <b>Geometric Shapes</b>, <b>Glossy 3D</b> (gradient-filled icons with a highlight and soft shadow).</li>'+
'<li><b>Tap any set</b> and every icon in both the rail and the drawer changes instantly. The chosen set shows a <b>✓</b>.</li>'+
'<li>Your choice is remembered on the device — reopening the app/site keeps the same set. Change it any time.</li></ul>'});


/* ---------- দুর্বলতা রাডার (Next Read-এর সঙ্গে) ---------- */
window.addGuideFeature({id:'weakness-radar-guide',
bn:'<h3>🎯 দুর্বলতা রাডার — কোন topic-এ দুর্বল, নিজেই বলবে (নতুন)</h3>'+
'<p>MCQ অংশে Next Read বারের ঠিক নিচে <b>🎯 দুর্বলতা রাডার</b> দেখা যাবে। এটা নতুন করে কোনো data জমায় না — আপনার <b>Next Read-এ জমা ভুল</b> আর <b>MCQ progress</b> থেকেই হিসাব করে, ফোনেই। Cloud খরচ শূন্য।</p><ol>'+
'<li>প্রতিটা topic-এর পাশে দেখাবে কতটা উত্তর দিয়েছেন, <b>সঠিক হার</b>, কতটা <b>কভার</b> হয়েছে, আর কয়টা ভুল <b>Next Read</b>-এ জমে আছে। সেই অনুযায়ী চিহ্ন: <b>দুর্বল / মাঝারি / শক্তিশালী / অজানা</b> (৫টার কম উত্তর দিলে অজানা)।</li>'+
'<li>দুর্বল বা মাঝারি topic-এর পাশে <b>▶ এখন এই ২০টা পড়ো</b> চাপলেই ওই topic-এর প্রশ্ন খুলবে — আগে Next Read-এর ভুলগুলো, তারপর না-পড়া প্রশ্ন।</li>'+
'<li>সেই প্রশ্নে <b>সঠিক উত্তর</b> দিলে ওটা Next Read থেকে নিজে সরে যাবে, রাডারেও topic-টা ভালো হতে থাকবে। ভুল হলে Next Read-এই থেকে যাবে।</li>'+
'<li>নতুন user বা data কম থাকলে <b>🧪 ২০ প্রশ্নের diagnostic</b> বাটন আসবে — সব topic মিলিয়ে ২০টা প্রশ্ন, ভুলগুলো Next Read-এ জমবে আর রাডার চালু হয়ে যাবে। Diagnostic চাপলে Wrong ট্র্যাকিং নিজে চালু হয়ে যায়।</li></ol>',
en:'<h3>🎯 Weakness Radar — it tells you your weak topics (new)</h3>'+
'<p>In the MCQ section, right below the Next Read bar, you will see the <b>🎯 Weakness Radar</b>. It collects no new data — it calculates from your <b>Next Read wrong answers</b> and <b>MCQ progress</b>, on the phone itself. Zero cloud cost.</p><ol>'+
'<li>Each topic shows how many you attempted, your <b>accuracy</b>, <b>coverage</b>, and how many wrong answers sit in <b>Next Read</b> — labelled <b>Weak / Medium / Strong / Unknown</b> (under 5 attempts is Unknown).</li>'+
'<li>Tap <b>▶ Study these 20 now</b> beside a weak or medium topic to open its questions — Next Read wrong ones first, then unread ones.</li>'+
'<li>Answer <b>correctly</b> and that question leaves Next Read by itself; the topic improves on the radar. Answer wrongly and it stays in Next Read.</li>'+
'<li>New users, or anyone with little data, get a <b>🧪 20-question diagnostic</b> button — 20 questions across topics; wrong ones land in Next Read and the radar wakes up. Starting it turns Wrong tracking on.</li></ol>'});


/* ---------- সার্কুলার থেকে প্ল্যান ---------- */
window.addGuideFeature({id:'circular-plan-guide',
bn:'<h3>📢 সার্কুলার থেকে প্ল্যান — পরীক্ষা পর্যন্ত countdown প্ল্যান (নতুন)</h3><ol>' +
'<li>সাইডবারের <b>স্টাডি প্ল্যান</b> খুলুন। <b>📢 সার্কুলার থেকে প্ল্যান</b> কার্ডে সাম্প্রতিক সার্কুলার/পরীক্ষার তালিকা থেকে একটা বেছে নিন (IT-সংশ্লিষ্টগুলো আগে, 💻 চিহ্নসহ)।</li>' +
'<li>কার্ডেই দেখা যাবে তারিখটা কীসের — <b>পরীক্ষার তারিখ</b> হলে সেটাই, আর সার্কুলার হলে পরীক্ষার তারিখ এখনো জানা নেই বলে <b>আবেদনের শেষ তারিখ</b> ধরে প্ল্যান হবে, সেটা পরিষ্কার লেখা থাকবে। আর কত দিন বাকি তাও দেখাবে।</li>' +
'<li>প্রতিদিনের শুরুর সময়, কতক্ষণ পড়বেন আর রিমাইন্ডার কত মিনিট আগে — বেছে <b>📢 এই সার্কুলার থেকে প্ল্যান বানান</b> চাপুন।</li>' +
'<li>তারিখ <b>৩০ দিনের মধ্যে</b> হলে প্রতিদিনের টার্গেট তৈরি হবে; বেশি হলে <b>সাপ্তাহিক milestone + শেষ ৭ দিন প্রতিদিন</b> (শেষ দিনগুলোতে মক টেস্ট আর রিভিশন)। দুর্বলতা রাডারে data থাকলে <b>দুর্বল topic বেশি বার</b> আসবে।</li>' +
'<li>তৈরি টার্গেটগুলো সাধারণ স্টাডি প্ল্যানেরই টার্গেট — <b>বদলানো, সম্পন্ন করা, রিমাইন্ডার, সময় পেরোলে ❌ ফেইল marking</b> সব আগের নিয়মেই চলবে। প্ল্যানের উপরে countdown আর official notice-এর link-ও থাকবে। আবেদন/পরীক্ষার আগে official notice-এ তারিখ যাচাই করে নিন।</li></ol>',
en:'<h3>📢 Circular-to-Plan — countdown plan to your exam (new)</h3><ol>' +
'<li>Open <b>স্টাডি প্ল্যান</b> (Study Plan) in the sidebar. In the <b>📢 সার্কুলার থেকে প্ল্যান</b> card, pick a recent circular/exam (IT-related ones first, marked 💻).</li>' +
'<li>The card says what the date is — the <b>exam date</b>, or for a circular the <b>application deadline</b> (exam date not known yet), clearly labelled, with days left.</li>' +
'<li>Choose daily start time, minutes per day and reminder minutes, then tap <b>📢 এই সার্কুলার থেকে প্ল্যান বানান</b>.</li>' +
'<li>Within <b>30 days</b> you get daily targets; further away, <b>weekly milestones + daily targets in the final 7 days</b> (mock tests and revision at the end). Weak topics from the Weakness Radar appear more often.</li>' +
'<li>The targets are normal study-plan targets — <b>editing, done marking, reminders and ❌ failed marking</b> all work as before, with a countdown and the official notice link on top. Always verify the date on the official notice.</li></ol>'});


/* ---------- ইন্টার‌্যাক্টিভ হাব: ভুলের খাতা / লিগ / ভাগ্য / রুম / স্ট্রিক ---------- */
window.addGuideFeature({id:'mistake-book-guide',
bn:'<h3>🧠 ভুলের খাতা — ভুল প্রশ্ন ১, ৩, ৭ দিন পর ফিরে আসবে (নতুন)</h3><ol>' +
'<li><b>MCQ</b> অংশে Next Read / দুর্বলতা রাডারের নিচেই <b>🧠 ভুলের খাতা</b> কার্ড থাকবে — আজ কয়টা due সেখানেই দেখা যাবে। MCQ-তে ভুল করা প্রশ্ন নিজে থেকেই এখানে জমে (Next Read-এর ভুলও প্রথমবার তুলে নেওয়া হয়)।</li>' +
'<li>ভুলের <b>১ দিন পর</b> প্রশ্নটা আবার due হবে। সঠিক করলে <b>৩ দিন পর</b>, আবার সঠিক করলে <b>৭ দিন পর</b> — তিনবারই সঠিক হলে খাতা থেকে মুছে যাবে 🎓, মানে শেখা শেষ।</li>' +
'<li>কোনো ধাপে আবার ভুল হলে প্রশ্নটা <b>প্রথম ধাপে</b> ফিরে যাবে, পরের দিন আবার আসবে।</li>' +
'<li><b>▶ আজকের রিভিশন শুরু</b> চাপলেই আজ due প্রশ্নগুলো MCQ-তে খুলবে। খাতা ফোনে থাকে আর বিদ্যমান sync-এ অন্য ডিভাইসেও যায় — বাড়তি cloud খরচ নেই।</li></ol>',
en:'<h3>🧠 Mistake Book — wrong questions return after 1, 3, 7 days (new)</h3><ol>' +
'<li>In the <b>MCQ</b> section, below Next Read / Weakness Radar, the <b>🧠 Mistake Book</b> card shows how many are due today. MCQs you answer wrongly land here automatically (existing Next Read wrong answers are picked up the first time).</li>' +
'<li>A wrong question is due again after <b>1 day</b>. Correct then, it returns after <b>3 days</b>, then <b>7 days</b> — correct all three times and it leaves the book 🎓, learned for good.</li>' +
'<li>Answer wrongly at any stage and it goes back to <b>stage one</b>, due the next day.</li>' +
'<li>Tap <b>▶ Start today\'s revision</b> to open today\'s due questions in MCQ. The book lives on the phone and travels via the existing sync — no extra cloud cost.</li></ol>'});

window.addGuideFeature({id:'weekly-league-guide',
bn:'<h3>🏆 সাপ্তাহিক লিগ — শেষ ৭ দিনের ranking (নতুন)</h3><ol>' +
'<li><b>Self Assessment</b>-এর উপরে <b>🏆 সাপ্তাহিক লিগ</b> কার্ডে <b>লিগ দেখুন</b> চাপলে শেষ ৭ দিনের <b>দৈনিক পরীক্ষার</b> মোট নম্বর অনুযায়ী সবার ranking দেখাবে, প্রথম তিনজনের 🥇🥈🥉।</li>' +
'<li>নিজের সারিটা আলাদা রঙে চিহ্নিত থাকবে। নামের পাশে ছবি, টপিক ব্যাজ আর 🔥 streak-ও দেখাবে — <b>Gmail কখনো নয়</b>।</li>' +
'<li>উপরে উঠতে প্রতিদিন <b>দৈনিক পরীক্ষা</b> দিন। Ranking ১০ মিনিট cache থাকে, তাই নম্বর বসতে একটু দেরি হতে পারে।</li></ol>',
en:'<h3>🏆 Weekly League — last 7 days ranking (new)</h3><ol>' +
'<li>Tap <b>লিগ দেখুন</b> on the <b>🏆 Weekly League</b> card at the top of <b>Self Assessment</b> — everyone is ranked by total <b>Daily Exam</b> score over the last 7 days, with 🥇🥈🥉 for the top three.</li>' +
'<li>Your own row is highlighted. Photo, topic badges and 🔥 streak show beside the name — <b>never Gmail</b>.</li>' +
'<li>Play the <b>Daily Exam</b> every day to climb. The ranking is cached for 10 minutes, so a new score may take a little while to appear.</li></ol>'});

window.addGuideFeature({id:'lucky-test-guide',
bn:'<h3>🎲 ভাগ্য পরীক্ষা — প্রতিদিন একটা surprise প্রশ্ন (নতুন)</h3><ol>' +
'<li><b>Self Assessment</b>-এ <b>🎲 ভাগ্য পরীক্ষা</b> কার্ডে প্রতিদিন একটা surprise MCQ থাকবে — <b>সবার জন্য একই প্রশ্ন</b>, তারিখ থেকে বাছাই করা।</li>' +
'<li>সঠিক হলে <b>+১০ bonus point</b>, ভুল হলে প্রশ্নটা <b>ভুলের খাতায়</b> যাবে যাতে পরে শেখা হয়। দিনে <b>একবারই</b> চেষ্টা করা যাবে।</li>' +
'<li>মোট bonus point tab-এর উপরেই দেখাবে, অন্য ডিভাইসেও sync হয়ে যাবে।</li></ol>',
en:'<h3>🎲 Lucky Test — one surprise question a day (new)</h3><ol>' +
'<li>In <b>Self Assessment</b>, the <b>🎲 Lucky Test</b> card holds one surprise MCQ every day — <b>the same question for everyone</b>, picked from the date.</li>' +
'<li>Correct earns <b>+10 bonus points</b>; wrong sends the question to your <b>Mistake Book</b> so you learn it later. <b>One attempt</b> per day.</li>' +
'<li>Your total bonus points show at the top of the tab and sync to your other devices.</li></ol>'});

window.addGuideFeature({id:'study-room-guide',
bn:'<h3>👥 পড়ার রুম — topic ধরে একসঙ্গে পড়ুন (নতুন)</h3><ol>' +
'<li><b>ব্লগ</b> খুলে উপরে <b>👥 পড়ার রুম</b> বাটনে চাপুন, topic বেছে <b>রুমে ঢুকুন</b> চাপুন।</li>' +
'<li>কোন রুমে কারা পড়ছে দেখা যাবে — নাম, ছবি, <b>সবুজ dot</b> (active), টপিক ব্যাজ, 🔥 streak আর <b>আজ কয়টা উত্তর</b> দিয়েছে। Gmail কখনো দেখায় না।</li>' +
'<li><b>রুম ছাড়ুন</b> চাপলে বা app বন্ধ করলে কিছুক্ষণের মধ্যে নাম সরে যাবে। রুমের তালিকা শুধু রুম খোলা থাকলেই update হয়, quota বাঁচাতে।</li></ol>',
en:'<h3>👥 Study Room — study together by topic (new)</h3><ol>' +
'<li>Open <b>Blog</b>, tap <b>👥 Study Room</b> at the top, pick a topic and tap <b>Join room</b>.</li>' +
'<li>See who is studying in each room — name, photo, <b>green dot</b> (active), topic badges, 🔥 streak and <b>how many answered today</b>. Gmail is never shown.</li>' +
'<li>Tap <b>Leave room</b>, or close the app, and your name disappears shortly after. The room list only updates while the room is open, to save quota.</li></ol>'});

window.addGuideFeature({id:'streak-guide',
bn:'<h3>🔥 স্ট্রিক — টানা পড়ার দিনের আগুন (নতুন)</h3><ol>' +
'<li>প্রতিদিন অন্তত <b>একটা MCQ উত্তর</b> দিলেই সেই দিনটা streak-এ যোগ হবে। <b>একদিন বাদ গেলেই</b> আগুন নিভে streak শূন্য থেকে শুরু হবে।</li>' +
'<li>Account/profile panel-এ <b>🔥 স্ট্রিক</b> চাপলে টানা দিন, সেরা streak আর শেষ ৭ দিনের ছবি দেখা যাবে। আজ পড়া না হলে সতর্কবার্তাও আসবে।</li>' +
'<li>Streak <b>নামের পাশে</b> Account panel, ব্লগ, সাপ্তাহিক লিগ আর পড়ার রুমে দেখায় — অন্যরাও বুঝবে আপনি নিয়মিত পড়ছেন।</li></ol>',
en:'<h3>🔥 Streak — the flame of consecutive study days (new)</h3><ol>' +
'<li>Answer at least <b>one MCQ every day</b> and the day joins your streak. <b>Miss one day</b> and the flame goes out — the streak restarts from zero.</li>' +
'<li>Tap <b>🔥 Streak</b> in your Account/profile panel to see your current run, best streak and the last 7 days, with a warning if you have not studied today.</li>' +
'<li>Your streak shows <b>beside your name</b> in the Account panel, Blog, Weekly League and Study Room — others can see you study regularly.</li></ol>'});


/* ---------- মিশন ও যাত্রা: মিশন / যাত্রা / ফোকাস / সঙ্গী / রেকর্ড / বাক্স ---------- */
window.addGuideFeature({id:'daily-missions-guide',
bn:'<h3>🎯 আজকের মিশন — প্রতিদিন তিনটা লক্ষ্য (নতুন)</h3><ol>' +
'<li><b>স্টাডি প্ল্যান</b>-এর উপরে <b>🎯 আজকের মিশন</b> কার্ড থাকবে। প্রতিদিন তিনটা mission: <b>২০টা দুর্বল MCQ</b> (ভুলের খাতা ও Next Read আগে, তারপর ভুল উত্তর ও দুর্বল topic — যেকোনো প্রশ্ন নয়), তার <b>প্রথম ৫টা</b>, আর <b>৫টা দুর্বল flashcard</b> (আবার দেখব কার্ড আগে)। <b>▶ দুর্বল MCQ শুরু করুন</b> চাপলেই ওই প্রশ্নগুলো খুলবে। Weak data একদম না থাকলেই কেবল সেদিনের বাছাই আসবে, কার্ডে তা লেখা থাকবে।</li>' +
'<li>হিসাব আপনার আসল উত্তর থেকেই হয়, নিজে tick দিতে হয় না। প্রতিটা mission শেষে <b>+১৫ point</b>।</li>' +
'<li>সপ্তাহে <b>৫ দিন</b> তিনটাই শেষ করলে <b>🎁 রহস্য বাক্স</b> খুলবে।</li></ol>',
en:'<h3>🎯 Today\'s Missions — three goals every day (new)</h3><ol>' +
'<li>The <b>🎯 Today\'s Missions</b> card sits at the top of <b>Study Plan</b>. Three missions daily: <b>20 weak MCQs</b> (Mistake Book and Next Read first, then wrong answers and weak topics — never random), the <b>first 5</b> of them, and <b>5 weak flashcards</b> (again cards first). Tap <b>▶ Start weak MCQs</b> to open them. Only with no weak data at all does a daily pick appear, labelled as such.</li>' +
'<li>Progress comes from your real answers — nothing to tick yourself. Each finished mission earns <b>+15 points</b>.</li>' +
'<li>Finish all three on <b>5 days this week</b> to unlock the <b>🎁 Mystery Box</b>.</li></ol>'});

window.addGuideFeature({id:'syllabus-journey-guide',
bn:'<h3>🗺️ সিলেবাস যাত্রা — chapter ধরে পথ (নতুন)</h3><ol>' +
'<li>সিলেবাসের <b>এক্সপ্লোরার</b> tab-এর উপরে <b>🗺️ সিলেবাস যাত্রা</b> কার্ডে <b>পথ দেখুন</b> চাপলে সব chapter পথের node হিসেবে সাজানো।</li>' +
'<li>Chapter-এর MCQ উত্তর দিলে সেই node-এর শতাংশ বাড়বে; <b>১০০%</b> হলে সবুজ ✓। জ্বলজ্বলে <b>📍 node</b>-টাই আপনার এখনকার অবস্থান।</li>' +
'<li>সব chapter শেষ হলে পথের শেষে <b>🏁</b> — পুরো সিলেবাস শেষ।</li></ol>',
en:'<h3>🗺️ Syllabus Journey — the path through chapters (new)</h3><ol>' +
'<li>Tap <b>পথ দেখুন</b> on the <b>🗺️ Syllabus Journey</b> card at the top of <b>Syllabus Explorer</b> — every chapter is a node on a path.</li>' +
'<li>Answering a chapter\'s MCQs raises its percentage; at <b>100%</b> the node turns green ✓. The glowing <b>📍 node</b> is where you are now.</li>' +
'<li>Finish every chapter to reach <b>🏁</b> — the full syllabus done.</li></ol>'});

window.addGuideFeature({id:'focus-timer-guide',
bn:'<h3>⏱️ ২৫ মিনিট ফোকাস — Pomodoro timer (নতুন)</h3><ol>' +
'<li><b>স্টাডি প্ল্যান</b>-এর উপরের কার্ডে <b>⏱️ ২৫ মিনিট ফোকাস</b> চেপে <b>▶ শুরু করুন</b> চাপুন। ২৫ মিনিট শুধু পড়ুন, timer শেষে ফোন কাঁপবে।</li>' +
'<li>ফোকাস শেষ হলে <b>+২০ point</b> আর 🔥 streak-এর দিনটাও গোনা হবে। তারপর <b>৫ মিনিট break</b>।</li>' +
'<li>মাঝপথে থামাতে <b>⏸ থামান</b>, আবার শুরু করতে <b>↺</b>। Timer চলা অবস্থায় অন্য tab-এ গেলেও সময় ঠিক থাকবে।</li></ol>',
en:'<h3>⏱️ 25-minute Focus — Pomodoro timer (new)</h3><ol>' +
'<li>Tap <b>⏱️ 25-min Focus</b> on the card at the top of <b>Study Plan</b>, then tap <b>▶ Start</b>. Study for 25 minutes; the phone vibrates when time is up.</li>' +
'<li>Finishing a focus session earns <b>+20 points</b> and counts for your 🔥 streak day. Then take a <b>5-minute break</b>.</li>' +
'<li><b>⏸ Pause</b> anytime, <b>↺</b> to restart. The timer stays correct even if you switch tabs.</li></ol>'});

window.addGuideFeature({id:'study-buddy-guide',
bn:'<h3>🤝 পড়ার সঙ্গী — দুর্বল topic-এ শক্তিশালী user (নতুন)</h3><ol>' +
'<li><b>ব্লগ</b> খুলে উপরে <b>🤝 পড়ার সঙ্গী</b> বাটনে চাপলে আপনার দুর্বল topic-গুলোতে যাদের <b>টপিক ব্যাজ</b> আছে, তাদের তালিকা আসবে।</li>' +
'<li><b>@ ব্লগে জিজ্ঞেস করুন</b> চাপলেই ব্লগ খুলবে, নাম mention করে লেখা শুরু হয়ে যাবে — শুধু প্রশ্নটা লিখে পাঠান।</li>' +
'<li>শুধু username, ছবি, badge আর streak দেখায় — <b>Gmail কখনো নয়</b>।</li></ol>',
en:'<h3>🤝 Study Buddy — strong users in your weak topics (new)</h3><ol>' +
'<li>Open <b>Blog</b> and tap <b>🤝 Study Buddy</b> at the top to see users who hold a <b>topic badge</b> in your weak topics.</li>' +
'<li>Tap <b>@ Ask in Blog</b> and Blog opens with their name mentioned — just write your question and send.</li>' +
'<li>Only username, photo, badges and streak show — <b>never Gmail</b>.</li></ol>'});

window.addGuideFeature({id:'beat-record-guide',
bn:'<h3>📈 নিজের রেকর্ড ভাঙো — গত সপ্তাহ বনাম এই সপ্তাহ (নতুন)</h3><ol>' +
'<li><b>Self Assessment</b>-এ <b>📈 নিজের রেকর্ড ভাঙো</b> কার্ডে <b>রেকর্ড দেখুন</b> চাপলে <b>আগের ৭ দিন</b> আর <b>এই সপ্তাহের</b> MCQ accuracy পাশাপাশি দেখাবে।</li>' +
'<li>এই সপ্তাহ এগিয়ে থাকলে <b>📈 রেকর্ড ভেঙেছেন</b>, পিছিয়ে থাকলে কতটা পিছনে তাও পরিষ্কার দেখাবে।</li>' +
'<li>Accuracy-র হিসাব এই ফিচার চালুর পর থেকে জমে — কয়েকদিন উত্তর দিলেই তুলনা শুরু হবে।</li></ol>',
en:'<h3>📈 Beat Your Record — last week vs this week (new)</h3><ol>' +
'<li>Tap <b>রেকর্ড দেখুন</b> on the <b>📈 Beat Your Record</b> card in <b>Self Assessment</b> — your MCQ accuracy for the <b>previous 7 days</b> and <b>this week</b> sit side by side.</li>' +
'<li>Ahead this week means <b>📈 record broken</b>; behind shows exactly by how much.</li>' +
'<li>Accuracy tracking starts with this feature — answer for a few days and the comparison begins.</li></ol>'});

window.addGuideFeature({id:'mystery-box-guide',
bn:'<h3>🎁 রহস্য বাক্স — সপ্তাহের reward (নতুন)</h3><ol>' +
'<li>সোম থেকে রবি, সপ্তাহে <b>৫ দিন</b> তিনটা দৈনিক mission-ই শেষ করলে <b>🎁 রহস্য বাক্স</b> unlock হবে।</li>' +
'<li><b>স্টাডি প্ল্যান</b> বা <b>Account panel</b>-এর কার্ডে <b>🎁 রহস্য বাক্স</b> চাপলে অগ্রগতি দেখা যাবে; unlock হলে <b>বাক্স খুলুন</b> চাপুন।</li>' +
'<li>ভিতরে থাকতে পারে <b>+৫০ bonus point</b>, আপনার <b>সবচেয়ে আটকে থাকা দুর্বল প্রশ্ন</b> উত্তরসহ (weak data না থাকলে বিশেষ কঠিন প্রশ্ন), অথবা <b>🏅 সপ্তাহের যোদ্ধা</b> উপাধি। সপ্তাহে একবারই খোলা যাবে।</li></ol>',
en:'<h3>🎁 Mystery Box — the weekly reward (new)</h3><ol>' +
'<li>Finish all three daily missions on <b>5 days this week</b> (Monday–Sunday) to unlock the <b>🎁 Mystery Box</b>.</li>' +
'<li>Track progress via <b>🎁 Mystery Box</b> on the <b>Study Plan</b> or <b>Account panel</b> card; when unlocked, tap <b>Open the box</b>.</li>' +
'<li>Inside may be <b>+50 bonus points</b>, a <b>special hard question</b> with its answer, or the <b>🏅 Warrior of the Week</b> title. Once per week.</li></ol>'});

window.addGuideFeature({id:'daily-puzzle-guide',
bn:'<h3>🧩 দিনের পাজল — সবার একই পাজল, প্রতিদিন নতুন (নতুন)</h3><ol>' +
'<li><b>লজিক পাজল</b> module-এ <b>🧩 দিনের পাজল</b> কার্ডে <b>খেলুন</b> চাপুন। সেদিন সবার জন্য একই পাজল — সংখ্যার ধারা, বাইনারি, CPU scheduling বা page fault থেকে একটা।</li>' +
'<li>সঠিক উত্তর হলে <b>+১৫ point</b> আর ব্যাখ্যা দেখা যাবে। দিনে একবারই খেলা যাবে, পরের দিন নতুন পাজল।</li></ol>',
en:'<h3>🧩 Daily Puzzle — same puzzle for everyone, new every day (new)</h3><ol>' +
'<li>Tap <b>Play</b> on the <b>🧩 Daily Puzzle</b> card inside the <b>Logic Puzzle</b> module. Everyone gets the same puzzle that day — a number sequence, binary, CPU scheduling or page-fault question.</li>' +
'<li>A correct answer earns <b>+15 points</b> with an explanation. Once per day; a new puzzle tomorrow.</li></ol>'});

window.addGuideFeature({id:'one-minute-read-guide',
bn:'<h3>📚 এক মিনিটের পড়া — ব্যস্ত দিনে streak বাঁচান (নতুন)</h3><ol>' +
'<li><b>স্টাডি প্ল্যান</b>-এ <b>📚 এক মিনিটের পড়া</b> কার্ডে <b>পড়ুন</b> চাপলেই আপনার <b>revision-mark করা</b>, star দেওয়া বা দুর্বল topic-এর Written প্রশ্ন-উত্তর আসবে — কোথা থেকে এসেছে উপরে লেখা থাকবে। কোনো mark না থাকলেই কেবল সেদিনের বাছাই।</li>' +
'<li>পুরো <b>১ মিনিট</b> পড়লেই +৫ point আর আজকের <b>🔥 streak বেঁচে যাবে</b> — যেদিন পড়ার সময় নেই, সেদিনের জন্য।</li></ol>',
en:'<h3>📚 One-minute Read — save your streak on a busy day (new)</h3><ol>' +
'<li>Tap <b>Read</b> on the <b>📚 One-minute Read</b> card inside <b>Study Plan</b> for a Written question from your <b>revision-marked</b>, starred or weak-topic set — its source is labelled on top. Only with no marks at all does a daily pick appear.</li>' +
'<li>Read for the full <b>1 minute</b> to earn +5 points and save today\'s <b>🔥 streak</b> — made for days with no study time.</li></ol>'});

window.addGuideFeature({id:'revenge-test-guide',
bn:'<h3>🔁 প্রতিশোধ পরীক্ষা — সবচেয়ে বেশি ভুল করা প্রশ্নের সাপ্তাহিক পরীক্ষা (নতুন)</h3><ol>' +
'<li>MCQ অংশে ভুলের খাতার নিচে <b>🔁 প্রতিশোধ পরীক্ষা</b> কার্ডে <b>শুরু করুন</b> চাপুন।</li>' +
'<li>ভুলের খাতা আর Next Read থেকে <b>সবচেয়ে বেশি আটকে থাকা ১০টা প্রশ্ন</b> আসবে। প্রতিটা সঠিক উত্তরে +৫ point।</li>' +
'<li>সব সঠিক হলে 🎉 পুরো প্রতিশোধ — প্রশ্নগুলো এখন আপনার। বাকিগুলো খাতায় থেকে আবার সুযোগ পাবে।</li></ol>',
en:'<h3>🔁 Revenge Test — weekly test of your most-missed questions (new)</h3><ol>' +
'<li>Tap <b>Start</b> on the <b>🔁 Revenge Test</b> card below the Mistake Book in the MCQ section.</li>' +
'<li>Your <b>10 most-stuck questions</b> from the Mistake Book and Next Read appear. Each correct answer earns +5 points.</li>' +
'<li>All correct means 🎉 full revenge — those questions are yours now. The rest stay in the book for another round.</li></ol>'});


window.addGuideFeature({id:'target-lock-guide',
bn:'<h3>🎯 টার্গেট লক — এক অধ্যায় শেষ না হওয়া পর্যন্ত ওইটাই (নতুন)</h3><ol>' +
'<li><b>Self Assessment</b>-এ প্রস্তুতির মিটার কার্ডে <b>🎯 টার্গেট লক</b> চেপে একটা অধ্যায় বেছে লক করুন।</li>' +
'<li>লক থাকলে MCQ-তে <b>শুধু ওই অধ্যায়ের</b> প্রশ্নই দেখাবে — মন এদিক-ওদিক যাবে না।</li>' +
'<li>শেষ হলে বা মন বদলালে একই জায়গা থেকে <b>🔓 Unlock</b> করুন।</li></ol>',
en:'<h3>🎯 Target Lock — one chapter until finished (new)</h3><ol>' +
'<li>Tap <b>🎯 Target Lock</b> on the readiness card in <b>Self Assessment</b> and lock one chapter.</li>' +
'<li>While locked, MCQ shows <b>only that chapter</b> — no drifting.</li>' +
'<li>Unlock anytime from the same place with <b>🔓 Unlock</b>.</li></ol>'});

window.addGuideFeature({id:'readiness-meter-guide',
bn:'<h3>📊 প্রস্তুতির মিটার — পরীক্ষার জন্য কতটা তৈরি (নতুন)</h3><ol>' +
'<li><b>Self Assessment</b>-এ <b>📊 প্রস্তুতির মিটার</b> শতাংশে দেখাবে আপনি কতটা তৈরি।</li>' +
'<li>হিসাব: কতটা প্রশ্নের উত্তর দিয়েছেন (coverage), কতটা সঠিক (accuracy), আর ভুলের খাতায় কয়টা দুর্বল প্রশ্ন বাকি।</li>' +
'<li>প্রতিদিন MCQ উত্তর দিলে আর ভুল শুধরালে মিটার বাড়বে।</li></ol>',
en:'<h3>📊 Readiness Meter — how exam-ready you are (new)</h3><ol>' +
'<li>The <b>📊 Readiness Meter</b> in <b>Self Assessment</b> shows your readiness as a percentage.</li>' +
'<li>It counts coverage (answered), accuracy (correct), and weak questions left in the Mistake Book.</li>' +
'<li>Answer MCQs daily and fix mistakes to raise the meter.</li></ol>'});

window.addGuideFeature({id:'bedtime-revision-guide',
bn:'<h3>🌙 ঘুমানোর আগের রিভিশন — ৫টা কার্ড, তারপর ঘুম (নতুন)</h3><ol>' +
'<li><b>Self Assessment</b>-এর প্রস্তুতির মিটার কার্ডে <b>🌙 ঘুমানোর আগের রিভিশন</b> চাপলেই আজকের ৫টা প্রশ্ন কার্ড আকারে আসবে।</li>' +
'<li>নিজে ভেবে <b>👁 উত্তর দেখুন</b> চাপুন, পরের কার্ডে যান। ৫টা শেষ হলে +১০ point আর streak বাঁচবে।</li></ol>',
en:'<h3>🌙 Bedtime Revision — 5 cards, then sleep (new)</h3><ol>' +
'<li>Tap <b>🌙 Bedtime Revision</b> on the readiness card in <b>Self Assessment</b> for today\'s 5 question cards.</li>' +
'<li>Think first, tap <b>👁 Show answer</b>, move on. Finishing all 5 earns +10 points and saves your streak.</li></ol>'});

window.addGuideFeature({id:'speed-run-guide',
bn:'<h3>🏃 স্পিড রান — ৬০ সেকেন্ডে কয়টা সঠিক (নতুন)</h3><ol>' +
'<li><b>Self Assessment</b>-এর প্রস্তুতির মিটার কার্ডে <b>🏃 স্পিড রান</b> চাপলেই ৬০ সেকেন্ডের timer চালু, একটার পর একটা MCQ।</li>' +
'<li>যত বেশি সঠিক, তত ভালো। নিজের সেরা রেকর্ড জমা থাকবে — পরেরবার সেটা ভাঙার চেষ্টা করুন।</li></ol>',
en:'<h3>🏃 Speed Run — how many correct in 60 seconds (new)</h3><ol>' +
'<li>Tap <b>🏃 Speed Run</b> on the readiness card in <b>Self Assessment</b> to start a 60-second MCQ sprint.</li>' +
'<li>Your best score is saved as your personal record — beat it next time.</li></ol>'});

window.addGuideFeature({id:'certificate-guide',
bn:'<h3>🎓 অধ্যায় সার্টিফিকেট — শেষ করলেই নামসহ সার্টিফিকেট (নতুন)</h3><ol>' +
'<li><b>Self Assessment</b>-এর প্রস্তুতির মিটার কার্ডে <b>🎓 সার্টিফিকেট</b> চাপলে প্রতিটা অধ্যায়ের অগ্রগতি দেখা যাবে।</li>' +
'<li>কোনো অধ্যায়ের <b>সব MCQ শেষ</b> হলেই নামসহ সার্টিফিকেট ছবি তৈরি হবে — <b>Download</b> বা <b>Share</b> করা যাবে।</li>' +
'<li>নাম Account panel-এর profile নাম থেকে আসবে।</li></ol>',
en:'<h3>🎓 Chapter Certificate — finish a chapter, earn it with your name (new)</h3><ol>' +
'<li>Tap <b>🎓 Certificate</b> on the readiness card in <b>Self Assessment</b> to see every chapter\'s progress.</li>' +
'<li>Finish <b>every MCQ of a chapter</b> to generate a certificate image with your name — <b>Download</b> or <b>Share</b> it.</li>' +
'<li>The name comes from your Account panel profile.</li></ol>'});



/* ---------- ভাইভা পোর্টাল ---------- */
window.addGuideFeature({id:'viva-portal-guide',
bn:'<h3>🎤 ভাইভা পোর্টাল — বাংলা voice উত্তরে মূল্যায়ন (নতুন)</h3><ol>' +
'<li>যেখানে: <b>🎯 Self Assessment</b> খুলে উপরের <b>🎤 ভাইভা</b> tab — ভাইভার পুরো আলাদা section, তিনটা কার্ড: <b>🎯 সিঙ্গেল ট্রায়াল</b>, <b>🔁 Follow-up ভাইভা</b> আর <b>🎤 ভাইভা পরীক্ষা</b>। কার্ডেই দেখা যাবে আজ বাকি কয়টা মূল্যায়ন আর কয়টা test।</li>' +
'<li><b>🎯 সিঙ্গেল ট্রায়াল:</b> একটা প্রশ্ন, উত্তর জমা দিলেই <b>সঙ্গে সঙ্গে মূল্যায়ন</b> — পুরো পরীক্ষায় বসতে হবে না। পরের মূল্যায়ন <b>২ মিনিট পরে</b>, countdown দেখাবে। দিনে সর্বোচ্চ <b>১৫টা single</b>, প্রতিটা আজকের মোট <b>৩০ pool</b> থেকেও ১টা গোনা হয়। মূল্যায়ন হয় written প্রশ্নের <b>model উত্তরের ভিত্তিতে</b> — Gemini ওই উত্তরের point মিলিয়েই নম্বর দেয়। প্রশ্ন পছন্দ না হলে <b>প্রশ্ন বদলান</b> চাপুন, মূল্যায়ন গোনা হবে না।</li>' +
'<li><b>🔁 Follow-up ভাইভা:</b> আসল board-এর মতো ধারাবাহিক — দিনে সর্বোচ্চ <b>৩টা session</b>, প্রতিটা <b>৫ প্রশ্নের</b>। ঠিক বললে পরের প্রশ্ন একই topic-এ <b>গভীরে</b> যাবে, ভুল বললে <b>দুর্বল জায়গাটাই</b> আবার ধরবে। শেষে <b>শক্ত/দুর্বল topic আর পরের পড়ার report</b> পাবেন। প্রতিটা প্রশ্ন মোট ৩০ pool থেকে গোনা হয়, মাঝে ২ মিনিট বিরতি।</li>' +
'<li><b>🎤 ভাইভা পরীক্ষা:</b> দিনে সর্বোচ্চ <b>২টা test</b>, প্রশ্ন সংখ্যা নিজে বাছুন <b>১–৫টা</b> (যেমন ৩টা চাইলে ৩টা)। প্রতিটা প্রশ্ন মোট ৩০ pool থেকে গোনা হয়, মাঝে <b>২ মিনিট বিরতি</b>।</li>' +
'<li>প্রতিটা প্রশ্নে <b>🎙 রেকর্ড</b> চেপে বাংলায় voice-এ উত্তর বলুন (সর্বোচ্চ ২ মিনিট), অথবা লিখে উত্তর দিন। Mic permission চাইলে দিন; app-এ mic না চললে লিখে দেওয়া যাবে।</li>' +
'<li>প্রশ্ন আসে মুখে বুঝিয়ে বলা যায় এমন conceptual ধরনের, ভিন্ন ভিন্ন topic থেকে — আঁকাআঁকি/diagram-এর প্রশ্ন আসে না, একই দিনে একই প্রশ্ন repeat-ও হয় না।</li>' +
'<li>সীমা: একজনের দিনে মোট <b>৩০টা মূল্যায়ন</b> (single + test-এর প্রশ্ন মিলিয়ে), যাতে Gemini-এর ফ্রি দিনে ৫০০ request-এর মধ্যে সবাই সুযোগ পায়। বাকি কয়টা আছে কার্ডেই দেখা যাবে, পরদিন আবার reset হবে।</li>' +
'<li>মূল্যায়নে পাবেন <b>১০-এ নম্বর</b>, কোন point ঠিক বলেছেন, কোনটা বাদ গেছে, আর বাংলায় মন্তব্য। ✅ <b>Gemini সংযুক্ত</b> — আসল AI মূল্যায়ন চালু, কিছু বসাতে হবে না।</li>' +
'<li><b>📋 ভাইভা ইতিহাস:</b> শুধু কোন প্রশ্ন, কী missing হয়েছে আর mark — এই summary Firebase-এ সর্বোচ্চ <b>৭ দিন</b> থাকে, তারপর মুছে যায়। Audio/পুরো উত্তর রাখা হয় না। ভাইভা section-এর ইতিহাস কার্ড থেকে <b>CSV</b> বা <b>PDF</b> download করে improve-এ কাজে লাগান।</li>' +
'<li><b>🎙 Mic permission</b> শুধু ভাইভায় record বাটনে চাপ দিলেই চাইবে — app-এর অন্য কোথাও চাইবে না, recording শেষে mic বন্ধ হয়ে যায়।</li></ol>',

en:'<h3>🎤 Viva Portal — Bengali voice answers, evaluated (new)</h3><ol>' +
'<li>Where: open <b>🎯 Self Assessment</b> and tap the <b>🎤 Viva</b> tab at the top — viva has its own full section with three cards: <b>🎯 Single Trial</b>, <b>🔁 Follow-up Viva</b> and <b>🎤 Viva Exam</b>. Remaining evaluations and tests show on the cards.</li>' +
'<li><b>🎯 সিঙ্গেল ট্রায়াল:</b> one question, evaluated <b>immediately on submit</b> — no full exam needed. The next evaluation opens <b>after 2 minutes</b>, with a countdown. Max <b>15 singles a day</b>; each also counts 1 from today\'s total <b>30 pool</b>. Evaluation is based on the written question <b>model answer</b> — Gemini marks against its points. Tap <b>Change question</b> if you dislike it; no evaluation is counted.</li>' +
'<li><b>🔁 Follow-up Viva:</b> like a real board — max <b>3 sessions a day</b>, <b>5 questions</b> each. Answer well and the next question goes <b>deeper</b> in the same topic; answer poorly and it <b>probes your weak point</b>. Ends with a <b>strong/weak topic and next-study report</b>. Each question counts from the 30 pool, 2-minute break between.</li>' +
'<li><b>🎤 Viva Exam:</b> max <b>2 tests a day</b>; choose <b>1–5 questions</b> per test (e.g. 3 if you want 3). Each question counts from the 30 pool, with a <b>2-minute break</b> between questions.</li>' +
'<li>For each question, tap <b>🎙 Record</b> and answer in Bengali by voice (max 2 minutes), or type your answer. Allow mic permission when asked; if the mic does not work in the app, typing always works.</li>' +
'<li>Questions are conceptual ones you can explain aloud, from varied topics — no drawing/diagram questions, and no repeats within a day.</li>' +
'<li>Limits: max <b>30 evaluations per person per day</b> (single + test questions combined), keeping everyone within Gemini\'s free 500 requests/day. Remaining counts show on the card and reset next day.</li>' +
'<li>Evaluation gives a <b>score out of 10</b>, points you got right, points you missed, and feedback in Bengali. ✅ <b>Gemini connected</b> — real AI evaluation is on.</li>' +
'<li><b>📋 Viva history:</b> only the question, missing points and mark are kept in Firebase for max <b>7 days</b>, then deleted. No audio or full answer is stored. Download <b>CSV</b> or <b>PDF</b> from the history card in the Viva section to improve.</li>' +
'<li><b>🎙 Mic permission</b> is asked only when you tap record in viva — nowhere else in the app — and the mic stops after recording.</li></ol>'});

/* ---------- Self Assessment দুই section ---------- */
window.addGuideFeature({id:'sa-sections-guide',
bn:'<h3>🗂 Self Assessment-এ তিনটা section (নতুন)</h3><ol>' +
'<li><b>🎯 Self Assessment</b> খুললেই উপরে তিনটা tab: <b>✨ নতুন ফিচারসমূহ</b>, <b>🎤 ভাইভা</b> আর <b>🎯 Self Assessment</b>।</li>' +
'<li><b>✨ নতুন ফিচারসমূহ</b> tab-এ পরে যোগ হওয়া কার্ড: সাপ্তাহিক লিগ, ভাগ্য পরীক্ষা, প্রস্তুতির মিটার, নিজের রেকর্ড। <b>🎤 ভাইভা</b> tab-এ ভাইভার পুরো আলাদা section: সিঙ্গেল ট্রায়াল, follow-up ভাইভা ও ভাইভা পরীক্ষা।</li>' +
'<li><b>🎯 Self Assessment</b> tab-এ আসল পরীক্ষাগুলো আগের মতোই: দৈনিক পরীক্ষা, নতুন পরীক্ষা, লাইফ টোকেন, রিপোর্ট — নিচে হারিয়ে যাবে না।</li>' +
'<li>Tab চাপলেই section বদলে যাবে, module বন্ধ করতে হবে না।</li></ol>',
en:'<h3>🗂 Three sections inside Self Assessment (new)</h3><ol>' +
'<li>Open <b>🎯 Self Assessment</b>; three tabs sit at the top: <b>✨ New Features</b>, <b>🎤 Viva</b> and <b>🎯 Self Assessment</b>.</li>' +
'<li>The <b>✨ New Features</b> tab holds later-added cards: Weekly League, Lucky Test, Readiness Meter, Beat Your Record. The <b>🎤 Viva</b> tab is viva\'s own full section: Single Trial, Follow-up Viva and Viva Exam.</li>' +
'<li>The <b>🎯 Self Assessment</b> tab keeps the original exams: Daily Exam, New Exam, Life Tokens, Reports — nothing gets buried below.</li>' +
'<li>Tap a tab to switch sections without closing the module.</li></ol>'});

/* ---------- Notification + smoothness ---------- */
window.addGuideFeature({id:'notifications-guide',
bn:'<h3>🔔 Notification (নতুন)</h3><ol>' +
'<li>যেখানে: <b>Settings/Account panel</b>-এ 🔔 Notification কার্ড। <b>চালু করুন</b> চাপ দিলেই browser permission জিজ্ঞেস করবে — তার আগে কখনো চাইবে না।</li>' +
'<li>কী কী আসবে বেছে নিন: স্টাডি প্ল্যান reminder, ব্লগ @mention, ভাইভা ready, নতুন সার্কুলার, আজকের মিশন।</li>' +
'<li>Site/app খোলা থাকলে floating notification সবসময় আসবে, tab পেছনে থাকলে browser notification-ও। <b>App বন্ধ থাকলে push এখন আসবে না</b> — তার জন্য নতুন APK-তে native bridge লাগবে।</li></ol>',
en:'<h3>🔔 Notifications (new)</h3><ol>' +
'<li>Where: the 🔔 Notification card in <b>Settings/Account panel</b>. Browser permission is asked only when you tap <b>Enable</b> — never before.</li>' +
'<li>Choose what arrives: study-plan reminders, blog @mentions, viva ready, new circulars, today\'s mission.</li>' +
'<li>Floating notifications always show while the site/app is open, plus browser notifications when the tab is behind. <b>Closed-app push does not work yet</b> — it needs a native bridge in a new APK.</li></ol>'});
window.addGuideFeature({id:'smoothness-guide',
bn:'<h3>⚡ দ্রুত খোলা (নতুন)</h3><ol><li>Site এখন আরো দ্রুত খোলে — ভারী module-গুলো পেছনে load হয়, কোনো module খুলতে গেলে তখনই তৈরি হয়ে খুলবে। কিছু করতে হবে না।</li></ol>',
en:'<h3>⚡ Faster opening (new)</h3><ol><li>The site opens faster now — heavy modules load in the background and are ready when you open them. Nothing to do.</li></ol>'});

window.addGuideFeature({id:'whats-new-guide',
bn:'<h3>✨ নতুন কী এসেছে — What\'s New (নতুন)</h3><ol>'+
'<li>Login-এর পর গত দুই দিনের নতুন feature-এর তালিকা panel-এ দেখা যাবে, group অনুযায়ী সাজানো। যেকোনো item-এ চাপ দিলে Guide খুলবে।</li>'+
'<li><b>আর দেখাবেন না / Don\'t show again</b> চাপলে ওই panel আপনার জন্য আর আসবে না — অন্য device-এও মনে থাকবে। শুধু বন্ধ (✕/বুঝেছি) করলে পরের বার আবার দেখাবে।</li>'+
'<li>এরপর নতুন কিছু যোগ হলে শুধু ওইটাই ছোট toast-এ ভাসবে, সর্বোচ্চ <b>৮ সেকেন্ড</b>; toast-এ চাপ দিলে বিস্তারিত খুলবে।</li></ol>',
en:'<h3>✨ What\'s New (new)</h3><ol>'+
'<li>After login, a panel lists new features from the last two days, grouped. Tap any item to open the Guide.</li>'+
'<li><b>Don\'t show again</b> stops the panel for you, remembered on other devices too. Just closing (✕/Got it) shows it again next time.</li>'+
'<li>After that, a new change appears only as a small toast for at most <b>8 seconds</b>; tap it for details.</li></ol>'});

window.addGuideFeature({id:'ai-study-guide',
bn:'<h3>🤖 AI পড়ার পরামর্শ (নতুন)</h3><ol>'+
'<li>কোথায়: <b>স্টাডি প্ল্যান</b> module-এর উপরের কার্ডে। <b>আজকের পরামর্শ নিন</b> চাপ দিন।</li>'+
'<li>Next Read, ভুলের খাতা ও MCQ progress বিশ্লেষণ করে Gemini দুর্বল concept, কেন ভুল হচ্ছে আর আজকের পরামর্শ দেবে। <b>আজকের suggestion</b> আসবে <b>percentage অনুযায়ী: ৫০% MCQ, ২৫% written, ২৫% Syllabus Explorer topic</b>, সর্বোচ্চ <b>৪০টা (২০+১০+১০)</b>। Next Read ও ভুলের খাতা মিলিয়ে weak প্রশ্ন কম হলে মোটও একই অনুপাতে কমবে — যেমন weak ২০টা হলে <b>১০ MCQ + ৫ written + ৫ topic</b>, weak ৮টা হলে <b>৪+২+২</b> — প্রতিটায় চাপ দিলে আসল প্রশ্ন/topic খুলবে।</li>'+
'<li>প্রতি <b>১ ঘণ্টায় ১টা</b> request, দিনে সর্বোচ্চ <b>৮টা</b>, ফলাফল cache থাকে। ব্যক্তিগত data যায় না — শুধু topic-এর হিসাব আর ভুল প্রশ্নের লেখা। অন্তত ৫টা MCQ উত্তর দেওয়া থাকতে হবে।</li></ol>',
en:'<h3>🤖 AI Study Advice (new)</h3><ol>'+
'<li>Where: the top card in the <b>Study Plan</b> module. Tap <b>Get today\'s advice</b>.</li>'+
'<li>Gemini analyses Next Read, your Mistake Book and MCQ progress for weak concepts, why mistakes repeat, and today\'s advice. Today\'s suggestion follows <b>percentages: 50% MCQ, 25% written, 25% Syllabus Explorer topics</b>, up to <b>40 (20+10+10)</b>. If your weak pool (Next Read + Mistake Book) is smaller, the total scales down in the same ratio — weak 20 gives <b>10 MCQ + 5 written + 5 topics</b>, weak 8 gives <b>4+2+2</b>. Tap any item to open it, or start all MCQs together.</li>'+
'<li><b>One</b> request per hour, at most <b>8 a day</b>, result cached. No personal data is sent — only topic stats and wrong-question text. Answer at least 5 MCQs first.</li></ol>'});

window.addGuideFeature({id:'greeting-quote-guide',
bn:'<h3>🌅 সময় অনুযায়ী শুভেচ্ছা কার্ড (নতুন)</h3><ol><li>Site/app খুললে আপনার <b>device-এর সময়</b> অনুযায়ী শুভ সকাল / শুভ দুপুর / শুভ বিকেল / শুভ রাত্রি লিখে নামসহ একটি motivational quote-এর কার্ড আসবে।</li><li>দিনে সর্বোচ্চ <b>৪ বার</b> — প্রতি সময়ে একবারই, কার্ডটি <b>১০ সেকেন্ড</b> থেকে নিজে মিলিয়ে যাবে; চাপ দিলে আগেই বন্ধ হবে।</li><li>Quote আসে free API থেকে দিনে <b>একবারই</b> (৪টা একসাথে), শুধু ওই দিনের জন্য device-এ cache থাকে — offline-এ ওই দিনের quote-ই দেখাবে, net না থাকলে পরদিন নতুন quote আসবে না, তখন app-এর নিজের বাংলা quote দেখাবে। Firebase-এ কিছু যায় না।</li><li><b>Test site-এ</b> কার্ডটি প্রতি load-এই আসবে আর নিচে বামে <b>🔁 কার্ড আবার দেখুন (test)</b> বাটনে যতবার খুশি আবার দেখা যাবে; main site/app-এ নিয়ম আগের মতোই দিনে প্রতি সময়ে একবার।</li></ol>',
en:'<h3>🌅 Time-of-day greeting card (new)</h3><ol><li>On opening, a card greets you by name with good morning / noon / afternoon / night by your <b>device time</b>, with a motivational quote.</li><li>At most <b>4 times a day</b>, once per period; it fades after <b>10 seconds</b>, or tap to close sooner.</li><li>Quotes come from a free API <b>once a day</b> (all 4 together) and are cached on your device for that day only — offline you still see that day\'s quotes; without internet the next day no new quote arrives and the app\'s built-in Bengali quote shows instead. Nothing goes to Firebase.</li></ol>'});

window.addGuideFeature({id:'special-day-guide',
bn:'<h3>🇧🇩 বিশেষ দিনের শুভেচ্ছা কার্ড (নতুন)</h3><ol><li><b>বিজয় দিবস (১৬ ডিসেম্বর), স্বাধীনতা দিবস (২৬ মার্চ), পহেলা বৈশাখ (১৪ এপ্রিল), শহীদ দিবস (২১ ফেব্রুয়ারি), ঈদুল ফিতর, ঈদুল আজহা</b>সহ বিশেষ দিনে site/app খুললে ওই দিনের classy শুভেচ্ছা কার্ড আসবে — নামসহ, দিনে <b>একবারই</b>, <b>১০ সেকেন্ড</b> থেকে মিলিয়ে যাবে; চাপ দিলে আগেই বন্ধ হবে।</li><li>ওই সময়ের সাধারণ শুভেচ্ছা কার্ডের বদলে এটাই আসবে, দুটো একসাথে জমবে না; দিনের বাকি সময়ে সাধারণ কার্ড আগের মতোই আসতে পারে।</li><li>কার্ডের quote আসে একই দিনের quote cache/API থেকে; offline থাকলে শুধু বিশেষ দিনের বার্তাটাই দেখাবে। ঈদের তারিখ চাঁদ দেখার উপর নির্ভর করে একদিন এদিক-ওদিক হতে পারে। Firebase-এ কিছু যায় না।</li></ol>',
en:'<h3>🇧🇩 Special-day greeting card (new)</h3><ol><li>On special days — <b>Victory Day (16 Dec), Independence Day (26 Mar), Pohela Boishakh (14 Apr), Shaheed Dibosh (21 Feb), Eid-ul-Fitr, Eid-ul-Adha</b> and more — opening the site/app shows a classy greeting card for the day, with your name, <b>once that day</b>, fading after <b>10 seconds</b> or on tap.</li><li>It replaces the normal greeting card so cards never stack; later periods that day work as usual.</li><li>The quote line uses the same daily quote cache/API; offline, only the special-day message shows. Eid dates depend on moon sighting and may shift by a day. Nothing goes to Firebase.</li></ol>'});

window.addGuideFeature({id:'data-guard-guide',
bn:'<h3>🛡 প্রশ্নের সুরক্ষা (নতুন)</h3><ul>'+
'<li>প্রশ্ন শুধু <b>login-এর পর</b> আসে, ছোট ছোট <b>group (ভাগে ভাগে)</b> করে — পুরো প্রশ্নব্যাংক একবারে ডিভাইসে নামে না।</li>'+
'<li>ডিভাইসে cache থাকে <b>encrypted</b> অবস্থায়, মেয়াদ <b>৭ দিন</b>। মেয়াদ শেষ হলে আবার login করে নিতে হবে; offline পড়া এই ৭ দিনের মধ্যে চলবে।</li>'+
'<li>প্রশ্নের লেখা <b>copy/select করা বন্ধ</b>, <b>right-click বন্ধ</b> (সতর্কবার্তা আসবে), developer tools খুললেও সতর্কবার্তা আসবে। তবে লেখার জায়গা (input), ব্লগ আর Guide-এ copy আগের মতোই চলবে।</li>'+'<li>প্রতিটা ভাগ আসার আগে <b>server আপনার login যাচাই করে</b> (server token) — পড়ার সময় টের পাবেন না, cache-এর প্রশ্ন server ছাড়াই খোলে।</li>'+'<li>স্বাভাবিক পড়ায় কোনো বাধা নেই: প্রথমবার প্রশ্ন নামা, cache থেকে পড়া, answer update-এর পর আবার নামা — এসবে কোনো সতর্কবার্তা আসবে না। শুধু একই প্রশ্ন <b>বারবার re-download loop</b> চললে সতর্কবার্তা আসবে; পড়া কখনোই থামবে না।</li>'+'<li>সৎ কথা: login করা user প্রশ্ন দেখতেই পাবেন, তাই screenshot পুরোপুরি আটকানো যায় না — এই ব্যবস্থা দ্রুত পুরো ব্যাংক চুরি করা অনেক কঠিন করে দেয়।</li></ul>',
en:'<h3>🛡 Question protection (new)</h3><ul>'+
'<li>Questions arrive only <b>after login</b>, in small <b>groups (chunks)</b> — the whole bank never downloads at once.</li>'+
'<li>The device cache is <b>encrypted</b> with a <b>7-day</b> expiry; after that, log in again. Offline reading works within those 7 days.</li>'+
'<li><b>Copy/select on question text is disabled</b>, <b>right-click is blocked</b> with a warning, and opening developer tools shows a warning. Copy still works in text inputs, Blog and the Guide.</li>'+'<li>Before each chunk arrives, the <b>server verifies your login</b> (server token) — you will not notice it while reading, and cached questions open without the server.</li>'+'<li>Normal reading is never interrupted: the first download, reading from cache, and re-downloading after an answer update never show a warning. Only a <b>repeated re-download loop</b> of the same questions shows a warning; reading is never stopped.</li>'+'<li>Honestly: a logged-in user can see the questions, so screenshots cannot be stopped completely — this makes stealing the whole bank quickly much harder.</li></ul>'});
window.addGuideFeature({id:'device-limit-guide',
bn:'<h3>📱 ডিভাইস সীমা: এক account, সর্বোচ্চ ২টা ডিভাইস (নতুন)</h3><ul>'+
'<li>একই account দিয়ে সর্বোচ্চ <b>২টা ডিভাইসে</b> একসাথে login থাকা যাবে — যেমন ফোনের app আর কম্পিউটারের browser।</li>'+
'<li><b>তৃতীয় ডিভাইসে</b> login করলে সবচেয়ে <b>পুরনো ডিভাইসটি</b> (যেটা সবচেয়ে আগে ব্যবহার হয়েছে) নিজে থেকে <b>logout</b> হয়ে যাবে, ওই ডিভাইসে কারণসহ বার্তা দেখাবে।</li>'+
'<li>কোন কোন ডিভাইসে login আছে তার তালিকা (ডিভাইসের নাম ও শেষ ব্যবহারের সময়) আপনার account-এর data-তেই থাকে, অন্য কেউ দেখতে পায় না।</li>'+
'<li>নিজে logout করলে ওই ডিভাইসের জায়গা খালি হয়ে যায়। ৩০ দিন ব্যবহার না করা ডিভাইস তালিকা থেকে নিজে সরে যায়।</li>'+
'<li>মনে রাখবেন: একই ফোনে app আর browser আলাদা ডিভাইস হিসেবে গোনা হতে পারে।</li></ul>',
en:'<h3>📱 Device limit: one account, at most 2 devices (new)</h3><ul>'+
'<li>The same account can stay signed in on at most <b>2 devices</b> at once — for example the phone app and a computer browser.</li>'+
'<li>Signing in on a <b>third device</b> automatically <b>signs out the oldest device</b> (the one used least recently), with a message explaining why on that device.</li>'+
'<li>The list of signed-in devices (device name and last-used time) is kept inside your own account data; nobody else can see it.</li>'+
'<li>Signing out yourself frees that device slot. A device unused for 30 days drops off the list by itself.</li>'+
'<li>Note: the app and a browser on the same phone may count as separate devices.</li></ul>'});
window.addGuideFeature({id:'youtube-tutorials-guide',
bn:'<h3>📺 Topic-wise YouTube Tutorial (নতুন)</h3>'+
'<p>সিলেবাসের ছোট ছোট subtopic-এর উপর ৪–২৫ মিনিটের focused video — লম্বা full course নয়। Public comment, like আর view দেখে সেরাটা বাছাই, ভাষা English, Hindi বা বাংলা যেকোনো।</p><ol>'+
'<li>সাইডবারের <b>সিলেবাস</b> খুলুন, উপরে <b>📺 টিউটোরিয়াল</b> tab চাপুন।</li>'+
'<li>Data Structure, Database, Networking-এর মতো <b>অংশ বাছুন</b> — ওই অংশের প্রতিটা ছোট subtopic-এর video আসবে, কার্ডে subtopic-এর নাম আর video-র দৈর্ঘ্য লেখা থাকে।</li>'+
'<li>Thumbnail-এ <b>▶</b> চাপলেই video <b>app-এর ভিতরেই</b> চলবে, YouTube-এ যেতে হবে না।</li>'+
'<li>video <b>আগে থেকেই খুঁজে link save</b> করা আছে, কার্ডে comment/like/view লেখা থাকে — API key ছাড়াই সঙ্গে সঙ্গে খোলে।</li>'+
'<li>উপরে progress দেখায় কয়টা subtopic-এ video যোগ হয়েছে — পুরো syllabus-এর বাকি subtopic-গুলো ধীরে ধীরে যোগ হচ্ছে।</li></ol>',
en:'<h3>📺 Topic-wise YouTube Tutorials (new)</h3>'+
'<p>Short 4–25 minute focused videos for each small syllabus sub-topic — not long full courses. Ranked by public comments, likes and views; English, Hindi or Bengali.</p><ol>'+
'<li>Open <b>Syllabus</b> in the sidebar, then tap the <b>📺 Tutorials</b> tab at the top.</li>'+
'<li>Pick a <b>section</b> such as Data Structure, Database or Networking — one short video per sub-topic appears, with the sub-topic name and video length on each card.</li>'+
'<li>Tap <b>▶</b> on a thumbnail and the video plays <b>inside the app</b>; no need to leave for YouTube.</li>'+
'<li>Videos are <b>searched in advance and their links saved</b>, with comment/like/view counts on the card — they open instantly, no API key needed.</li>'+
'<li>Progress at the top shows how many sub-topics have videos — the rest of the syllabus is being added gradually.</li></ol>'});
window.addGuideFeature({id:'prelogin-hide-guide',
bn:'<h3>🔒 লগইনের আগে ফিচার লুকানো (নতুন)</h3>'+
'<p>লগইন না করা অবস্থায় অ্যাপের বিশেষ ফিচারগুলোর <b>নাম বা code কোনোটাই load হয় না</b> — বাইরে থেকে শুধু লগইন পর্দাটাই দেখা যায়।</p><ul>'+
'<li><b>লগইন করলেই</b> সব ফিচার নিজে থেকে এসে যাবে, আগের মতোই সব চলবে — আলাদা কিছু চাপতে হবে না।</li>'+
'<li>লগইন পর্দা এখন <b>আরো হালকা ও দ্রুত</b> খোলে, কারণ ভারী ফিচারের code তখন নামে না।</li>'+
'<li>লগইনের পর কোনো module প্রথমবার খুলতে এক মুহূর্ত বেশি লাগতে পারে — code তখনই load হয়, তারপর আগের মতোই দ্রুত।</li></ul>',
en:'<h3>🔒 Features hidden before login (new)</h3>'+
'<p>While logged out, the special features\' <b>names and code do not load at all</b> — from outside, only the login screen is visible.</p><ul>'+
'<li><b>Once you log in</b>, every feature arrives by itself and works as before — nothing extra to tap.</li>'+
'<li>The login screen now opens <b>lighter and faster</b>, because heavy feature code is not downloaded then.</li>'+
'<li>The first module you open after login may take a moment longer — its code loads then, and is fast afterwards.</li></ul>'});
window.GUIDE_LATEST={version:'2026.12.16bt',
 ids:['prelogin-hide-guide','sxp-flashcards-private','youtube-tutorials-guide','device-limit-guide','data-guard-guide','special-day-guide','greeting-quote-guide','ai-study-guide','whats-new-guide','notifications-guide','smoothness-guide','sa-sections-guide','viva-portal-guide','target-lock-guide','readiness-meter-guide','bedtime-revision-guide','speed-run-guide','certificate-guide','daily-puzzle-guide','one-minute-read-guide','revenge-test-guide','daily-missions-guide','syllabus-journey-guide','focus-timer-guide','study-buddy-guide','beat-record-guide','mystery-box-guide','mistake-book-guide','weekly-league-guide','lucky-test-guide','study-room-guide','streak-guide','circular-plan-guide','weakness-radar-guide','icon-sets-guide','mood-study-plan-guide','topic-badges-guide','blog-guide','guide-glow-guide'],
 titles:['লগইনের আগে ফিচার লুকানো','Features hidden before login','সিলেবাস এক্সপ্লোরার ও ফ্ল্যাশকার্ড এখন private','Syllabus Explorer & flashcards are now private','Topic-wise YouTube Tutorial','Topic-wise YouTube Tutorials','ডিভাইস সীমা','Device limit','copy করা বন্ধ','Copy/select on question','প্রশ্নের সুরক্ষা','Question protection','বিশেষ দিনের শুভেচ্ছা','Special-day greeting','সময় অনুযায়ী শুভেচ্ছা','Time-of-day greeting','AI পড়ার পরামর্শ','AI Study Advice','নতুন কী এসেছে',"What's New",'Notification','Notifications','দ্রুত খোলা','Faster opening','Self Assessment-এ তিনটা section','Three sections inside Self Assessment','ভাইভা পোর্টাল','Viva Portal','টার্গেট লক','Target Lock','প্রস্তুতির মিটার','Readiness Meter','ঘুমানোর আগের রিভিশন','Bedtime Revision','স্পিড রান','Speed Run','অধ্যায় সার্টিফিকেট','Chapter Certificate','দিনের পাজল','Daily Puzzle','এক মিনিটের পড়া','One-minute Read','প্রতিশোধ পরীক্ষা','Revenge Test','আজকের মিশন',"Today's Missions",'সিলেবাস যাত্রা','Syllabus Journey','২৫ মিনিট ফোকাস','25-minute Focus','পড়ার সঙ্গী','Study Buddy','নিজের রেকর্ড ভাঙো','Beat Your Record','রহস্য বাক্স','Mystery Box','ভুলের খাতা','Mistake Book','সাপ্তাহিক লিগ','Weekly League','ভাগ্য পরীক্ষা','Lucky Test','পড়ার রুম','Study Room','স্ট্রিক','Streak','সার্কুলার থেকে প্ল্যান','Circular-to-Plan','দুর্বলতা রাডার','Weakness Radar','আইকন সেট','Icon Sets','মুড অনুযায়ী','Mood-based','টপিক ব্যাজ','Topic Badges','ব্লগ —','Blog —','জ্বলজ্বল','glows when']};
(function(){
 var KEY='turingGuideSeen_v1',L=window.GUIDE_LATEST,unseen=false;
 try{unseen=localStorage.getItem(KEY)!==L.version}catch(e){unseen=true}
 function btns(){return document.querySelectorAll('[data-go="help"],#helpBtn')}
 function apply(){
  btns().forEach(function(b){
   b.classList.toggle('guide-glow',unseen);
   var d=b.querySelector('.guide-new-dot');
   if(unseen&&!d){d=document.createElement('span');d.className='guide-new-dot';d.textContent='NEW';b.appendChild(d)}
   if(!unseen&&d)d.remove();
   if(unseen)b.setAttribute('aria-label',(b.getAttribute('aria-label')||b.title||'Guide')+' — নতুন ফিচার এসেছে / new feature');
  });
 }
 function markSeen(){
  if(!unseen)return;unseen=false;
  try{localStorage.setItem(KEY,L.version)}catch(e){}
  apply();
 }
 function highlight(){
  var gr=document.getElementById('guideRoot');if(!gr)return;
  gr.querySelectorAll('.gd-sec').forEach(function(sec){
   if(sec.classList.contains('gd-new-sec'))return;
   var sum=sec.querySelector('summary');if(!sum)return;
   var hit=L.titles.some(function(t){return sum.textContent.indexOf(t)>-1});
   if(!hit)return;
   sec.classList.add('gd-new-sec');
   var bd=document.createElement('span');bd.className='gd-new-badge';bd.textContent='✨ নতুন / NEW';
   sum.appendChild(bd);
  });
 }
 function init(){
  apply();
  document.addEventListener('click',function(e){
   var t=e.target.closest&&e.target.closest('[data-go="help"],#helpBtn');
   if(t){highlight();setTimeout(markSeen,60)}
  },true);
  var gr=document.getElementById('guideRoot');
  if(gr&&window.MutationObserver){
   new MutationObserver(function(){if(!gr.hidden){highlight();markSeen()}}).observe(gr,{attributes:true,attributeFilter:['hidden'],childList:true});
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
 window.GuideGlow={isUnseen:function(){return unseen},markSeen:markSeen,refresh:apply,version:L.version};
})();

})();
window.addGuideFeature({id:'nav-foreground-fix',
bn:'<h3>🧭 সাইডবার থেকে যেকোনো জায়গায় যাওয়া</h3><ul><li>যেকোনো মডিউলে থাকা অবস্থায় সাইডবার/রেলের অন্য আইকনে চাপ দিলে আগের মডিউল বন্ধ হয়ে নতুনটা সামনে খুলবে — background-এ কিছু আটকে থাকবে না।</li><li><b>হোম</b> আইকনে চাপ দিলে সিলেবাসসহ যেকোনো মডিউল থেকে সরাসরি হোমে ফিরবেন।</li><li>সাইডবার ও আইকন রেল সব মডিউলের ওপরে দেখাবে, শুধু hide বাটন নয়।</li></ul>',
en:'<h3>🧭 Moving anywhere from the sidebar</h3><ul><li>From any module, tapping another sidebar/rail icon closes the current module and opens the new one in front — nothing stays stuck in the background.</li><li>Tap <b>Home</b> to return home directly from any module, including Syllabus.</li><li>The sidebar and icon rail always show above modules, not just the hide button.</li></ul>'});

window.addGuideFeature({id:'sxp-flashcards-private',
bn:'<h3>🔐 সিলেবাস এক্সপ্লোরার ও ফ্ল্যাশকার্ড এখন private</h3><ul><li>সিলেবাস এক্সপ্লোরারের প্রশ্ন-উত্তর আর ফ্ল্যাশকার্ডের data আর public file-এ নেই — শুধু <b>login-এর পর Firebase থেকে</b> আসে, device-এ encrypted cache থাকে (৭ দিন)।</li><li>Login ছাড়া খুললে data দেখাবে না; login করে আবার খুলুন।</li><li>প্রথমবার খুলতে একটু সময় লাগতে পারে, পরে cache থেকে দ্রুত খুলবে।</li></ul>',
en:'<h3>🔐 Syllabus Explorer &amp; flashcards are now private</h3><ul><li>Syllabus Explorer Q&amp;A and flashcard data are no longer in public files — they load <b>from Firebase only after login</b>, with an encrypted device cache (7 days).</li><li>Opened without login, no data is shown; log in and reopen.</li><li>The first open may take a little longer; later opens are fast from cache.</li></ul>'});
