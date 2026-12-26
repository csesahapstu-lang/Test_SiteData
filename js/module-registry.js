/* Central Module Registry + Auto Admin Controls (z189, test) — Admin search fix: আসল option সব category থেকে index, panel re-render-এ results হারায় না। (z188) — Admin Panel সহজ সাজানো:
   শুধু সহজ category (User/Access ও নিরাপত্তা/Content/যোগাযোগ/আর্থিক/পর্যবেক্ষণ/System/Game) + search।
   Voice/Roadmap/Admin guide System-এর ভেতরে। Duplicate map/breadcrumb নেই।
   (z184) — SUBRATA-এর standing rule:
   নতুন যত module open হয়েছে/হবে, সব Admin Panel-এর সকল জায়গায় থাকবে,
   বারবার add করা লাগবে না।
   ভবিষ্যৎ module-এর জন্য শুধু এক লাইন:
     ITQA_MODULES.register({id,title,icon,category,aliases:'bn en …',
       adminOnly:false, go:'sidebar-data-go' অথবা open:function(){}, guide:{bn,en}});
   তাহলেই সে পাবে: Admin Panel search (bn+en alias), category chip (countসহ),
   voice/module search catalog, আর guide থাকলে Guide entry (adminOnly হলে
   user Guide-এ নয় — শুধু Admin Panel-এ)।
   নতুন feature তৈরি হওয়ার সাথে সাথেই তার সব user control Admin
   Panel-এ AUTOMATIC তৈরি হবে — controls:[...] declare করলেই generic
   renderer per-user panel বানায় (view/number increase-only/toggle/
   reset/locked, items+group table)। controls না দিলেও default আসে:
   চালু/বন্ধ, progress reset, state — users/{uid}/data/moduleControls।
   Generic category নেই; প্রত্যেক module নিজের নামের category-তে।
   Admin Guide entry: Admin Panel search-এ "auto control"। */
(function(){
'use strict';
if(window.ITQA_MODULES)return;
var entries=[],byId={};
var realIndex=[],harvestedSig='',harvesting=false,activeChipText='';
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function cloud(){var c=window.ITQA_CLOUD;return(c&&c.ready&&c.M&&c.M.fs&&c.fdb)?c:null}
function bn(n){return String(n).replace(/\d/g,function(d){return'০১২৩৪৫৬৭৮৯'[+d]})}
function isAdmin(){
 var C=window.ITQA_CLOUD,adm=(window.ITQA_ADMINS||[]).map(function(x){return String(x).toLowerCase()});
 return !!(C&&C.ready&&C.email&&adm.indexOf(String(C.email).toLowerCase())>=0);
}
var ALLOWED_CATS=['প্রিয়','সম্প্রতি','User','Access ও নিরাপত্তা','আর্থিক','Content','যোগাযোগ','পর্যবেক্ষণ','🎮 Game','System'];
/* z303: পুরনো 'Access' category declare করা entry (device binding/2FA)
   নতুন নামের segment-এই আসবে — আলাদা chip/duplicate হবে না */
var CAT_REMAP={'Access':'Access ও নিরাপত্তা'};
function register(e){
 if(!e||!e.id||byId[e.id])return;
 e.icon=e.icon||'🛠️';
 /* শুধু আসল admin category — user module-এর নামে category হবে না (z187) */
 if(CAT_REMAP[e.category])e.category=CAT_REMAP[e.category];
 if(ALLOWED_CATS.indexOf(e.category)<0)e.category='System';
 e.aliases=(e.title+' '+(e.aliases||'')).toLowerCase();
 entries.push(e);byId[e.id]=e;
 if(e.guide&&!e.adminOnly&&typeof window.addGuideFeature==='function'){
  try{window.addGuideFeature({id:e.id+'-guide',bn:e.guide.bn,en:e.guide.en})}catch(x){}
 }
 renderAdmin();
}
/* z298: Admin Panel-এ user module-এর কার্ড নয় — শুধু user control
   আর admin option। যেই entry adminOnly নয় আর controls-ও declare
   করেনি (Game Section/ভয়েস সার্চ/রোডম্যাপ), সেটা user-এর module,
   Admin-এ তার কার্ড/search/count আসবে না। Entry register থাকেই,
   তাই user Guide আর voice/module search catalog আগের মতোই থাকে।
   controls declare করা user feature (Event) Admin-এ শুধু তার
   User control হিসেবেই থাকে — কার্ড tap-এ user module খুলবে না। */
/* z301 duplicate audit: panel-এর নিজের option-এর সঙ্গে একই নাম+একই
   কাজের registry কার্ড Admin-এ আসবে না (Voice search শেখা alias panel-এ
   'valias' হিসেবেই আছে, একই openAdminAlias খোলে)। Entry register
   থাকে, search-এ panel কার্ডটাই ফল আসে। নাম কাছাকাছি কিন্তু কাজ
   আলাদা হলে merge/আলাদা নাম — কাজ হারাবে না (নিচে MERGE_TITLE)। */
var PANEL_DUP={'voice-alias-admin':1};
var MERGE_TITLE={
 'two-factor-admin':['🔐 দুই ধাপ যাচাই (2FA)','নিজের 2FA চালু/বন্ধ + per-user force on/off/reset — এক পাতায় দুই কাজ'],
 'admin-auto-controls-guide':['🛠️ নতুন feature যোগের নিয়ম','নতুন feature যোগ হলেই user control automatic — কীভাবে declare করতে হয়']
};
function adminVisible(e){return !PANEL_DUP[e.id]&&!!(e.adminOnly||e.controls)}
function openEntry(e){
 if(typeof e.open==='function'){e.open();return}
 if(e.api&&window[e.api]&&window[e.api].open){window[e.api].open();return}
 if(e.go){
  var b=document.querySelector('#glossyNav [data-go="'+e.go+'"],#appRail [data-go="'+e.go+'"]');
  if(b){b.click();return}
 }
 /* dead tap নয়: কিছু না খুললে user control panel খুলবে */
 openControls(e.id);
}
/* ---- সাম্প্রতিক module গুলো (audit করে বসানো) ---- */
register({id:'game-section',title:'Game Section',icon:'🎮',category:'🎮 Game',go:'game',api:'GameSection',
 aliases:'game গেম খেলা scenario journey startup cyber academy insider campaign energy life এনার্জি লাইফ',
 desc:'মোট ৫টা game — Scenario Journey, Startup, Cyber, Academy, Insider'});
register({id:'voice-alias-admin',title:'Voice search শেখা alias',icon:'🎤',category:'System',adminOnly:true,
 aliases:'voice alias approve train learned ভয়েস শেখা অ্যালিয়াস অনুমোদন ট্রেন fuzzy',
 desc:'শেখা alias approve/reject ও manual train (শুধু admin)',
 open:function(){if(window.VoiceSearch&&window.VoiceSearch.openAdminAlias)window.VoiceSearch.openAdminAlias()}});
register({id:'voice-search',title:'ভয়েস সার্চ',icon:'🎤',category:'System',go:'voicesearch',api:'VoiceSearch',
 aliases:'voice search ভয়েস সার্চ concept মুখে বলা খোঁজা',desc:'concept বললেই feature সাজেশন'});
register({id:'roadmap',title:'রোডম্যাপ',icon:'🗺️',category:'System',go:'roadmap',api:'PreparationRoadmap',
 aliases:'roadmap রোডম্যাপ পথ কোথা থেকে শুরু preparation',desc:'সিলেবাস থেকে Viva পর্যন্ত ধাপে ধাপে পথ'});
register({id:'admin-auto-controls-guide',title:'নতুন feature-এর auto Admin control',icon:'🛠️',
 category:'System',adminOnly:true,
 aliases:'admin guide auto control new feature module registry নতুন ফিচার কন্ট্রোল অটো গাইড',
 desc:'নতুন feature যোগ হলেই user control Admin Panel-এ automatic — কীভাবে declare করতে হয়',
 open:function(){openAdminGuide()}});

/* auto-discovery বাদ (z187): sidebar user module Admin Panel category হবে না।
   নতুন feature শুধু declare করলেই admin control পাবে। */

/* ================= Generic per-user Admin controls =================
   controls declare করলেই এই renderer user picker + সব control বানায়।
   Storage: users/{uid}/data/<storageDoc|moduleControls>, path dotted,
   items হলে path-এ {item}; একই group = এক table-এ column। */
var ctl={entry:null,uid:'',name:'',state:null,users:[]};
function controlsOf(e){
 var c=(typeof e.controls==='function')?e.controls():(e.controls||null);
 if(c&&c.length)return c;
 return [
  {type:'view',label:'State',path:'values.'+e.id},
  {type:'toggle',label:'চালু/বন্ধ',path:'disabled.'+e.id},
  {type:'reset',label:'Progress reset',path:'progress.'+e.id}];
}
function storageDoc(e){return e.storageDoc||'moduleControls'}
function getPath(obj,path){
 var parts=String(path||'').split('.'),cur=obj;
 for(var i=0;i<parts.length;i++){if(cur==null)return undefined;cur=cur[parts[i]]}
 return cur;
}
function cloneTop(state,path){
 var top=String(path).split('.')[0],v=state?state[top]:undefined;
 return {top:top,value:(v&&typeof v==='object')?JSON.parse(JSON.stringify(v)):v};
}
function setIn(obj,path,val){
 var parts=String(path).split('.'),cur=obj;
 for(var i=0;i<parts.length-1;i++){
  if(!cur[parts[i]]||typeof cur[parts[i]]!=='object')cur[parts[i]]={};
  cur=cur[parts[i]];}
 if(val===undefined)delete cur[parts[parts.length-1]];
 else cur[parts[parts.length-1]]=val;
}
function btn(label,attr,disabled){
 return '<button '+attr+(disabled?' disabled':'')
 +' style="padding:8px 13px;border-radius:9px;font:inherit;font-weight:700;'
 +(disabled?'opacity:.45;cursor:not-allowed':'cursor:pointer')+'">'+label+'</button>';
}
function itemPath(c,item){return String(c.path||'').replace('{item}',item?item.key:'')}
function cellHtml(c,item){
 var st=ctl.state||{},path=itemPath(c,item),v=getPath(st,path);
 if(c.type==='view'||c.type==='locked-view'){
  var txt=(typeof c.format==='function')?c.format(v,st,item)
   :(v==null?'—':(typeof v==='object'?JSON.stringify(v):String(v)));
  return esc(txt)+(c.type==='locked-view'?' '+btn('🔒','disabled',true):'');
 }
 if(c.type==='locked')return btn(esc(c.label||'🔒'),'disabled',true);
 if(c.type==='toggle'){
  var off=c.invert?!!v:!v;
  return (off?'<span style="color:#ff8fa3">🔒 বন্ধ</span> ':'')
   +btn(off?'▶ চালু করুন':'⏸ বন্ধ করুন','data-mrc="toggle" data-path="'+esc(path)
   +'" data-invert="'+(c.invert?1:0)+'"');
 }
 if(c.type==='reset'){
  var extra=(c.clearExtra&&item&&c.clearExtra[item.key])?c.clearExtra[item.key].join(','):'';
  return btn('↻ '+(item?'Reset':esc(c.label||'Reset')),
   'data-mrc="reset" data-path="'+esc(path)+'" data-extra="'+esc(extra)
   +'" data-label="'+esc(item?item.label:(c.label||'Progress'))+'"');
 }
 if(c.type==='number'){
  var cur=+v||0,max=(c.max==null?null:+c.max);
  var h='<b>'+bn(cur)+(max!=null?' / '+bn(max):'')+'</b> ';
  (c.steps||[5,10]).forEach(function(s){
   h+=btn('+'+bn(s),'data-mrc="num" data-path="'+esc(path)+'" data-amt="'+s
    +'" data-max="'+(max==null?'':max)+'" data-inc="'+(c.increaseOnly?1:0)+'"')+' ';});
  if(c.full&&max!=null)h+=btn('পুরো '+bn(max),'data-mrc="numfull" data-path="'
   +esc(path)+'" data-max="'+max+'" data-inc="'+(c.increaseOnly?1:0)+'"')+' ';
  if(c.increaseOnly)h+=btn('কমানো 🔒','disabled',true);
  return h;
 }
 return '';
}
function controlsHtml(e){
 var list=controlsOf(e),html='',done={};
 list.forEach(function(c,idx){
  if(done[idx])return;
  if(c.group&&c.items){
   var cols=list.filter(function(x){return x.group===c.group&&x.items});
   cols.forEach(function(x){done[list.indexOf(x)]=1});
   html+='<div style="overflow:auto;margin:10px 0"><table style="border-collapse:collapse;'
    +'width:100%;font-size:13.5px"><tr><th style="text-align:left;padding:6px">'
    +esc(c.groupLabel||'Item')+'</th>'
    +cols.map(function(x){return '<th style="padding:6px;text-align:left">'
      +esc(x.label||x.type)+'</th>'}).join('')+'</tr>'
    +c.items.map(function(item){
      return '<tr style="border-top:1px solid rgba(150,150,180,.3)">'
       +'<td style="padding:6px"><b>'+esc(item.label)+'</b></td>'
       +cols.map(function(x){return '<td style="padding:6px">'+cellHtml(x,item)+'</td>'}).join('')
       +'</tr>';}).join('')+'</table></div>';
   return;
  }
  done[idx]=1;
  if(c.items){
   html+='<p style="margin:10px 0 4px"><b>'+esc(c.label||c.type)+'</b></p>'
    +c.items.map(function(item){
      return '<div style="padding:5px 0">'+esc(item.label)+': '+cellHtml(c,item)+'</div>'}).join('');
  }else{
   html+='<p style="margin:10px 0">'+((c.type==='number'||c.type==='view')
     ?'<b>'+esc(c.label||'')+':</b> ':'')+cellHtml(c,null)
     +(c.note?' <span style="opacity:.8;font-size:13px">'+esc(c.note)+'</span>':'')+'</p>';
  }
 });
 return html;
}
function overlay(id){
 var ov=document.getElementById(id);
 if(!ov){
  ov=document.createElement('div');ov.id=id;
  ov.style.cssText='position:fixed;inset:0;z-index:2147482700;background:var(--bg,#0a1230);'
  +'color:var(--fg,#f3ead2);overflow:auto;padding:16px;box-sizing:border-box;'
  +'font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif';
  document.body.appendChild(ov);
 }
 ov.style.display='block';return ov;
}
function drawControls(msg){
 var e=ctl.entry;if(!e)return;
 var ov=overlay('mrcRoot');
 var html='<h3 style="margin:0 0 6px">'+esc(e.icon)+' '+esc(e.title)
 +' — User Control (Admin Panel)</h3>'
 +(e.adminGuide?'<p style="opacity:.85;font-size:13.5px;line-height:1.6">'
   +esc(e.adminGuide)+'</p>':'')
 +(msg?'<p><b>'+esc(msg)+'</b></p>':'')
 +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">'
 +'<input id="mrcQ" placeholder="Username বা UID লিখে খুঁজুন" '
 +'style="flex:1;min-width:180px;padding:10px;border-radius:10px;font:inherit">'
 +btn('🔎 User খুঁজুন','id="mrcSearch"')+btn('👥 User তালিকা','id="mrcList"')
 +'</div><div id="mrcUsers"></div>';
 if(ctl.uid){
  html+='<div style="border:1px solid rgba(232,196,118,.55);border-radius:14px;'
  +'padding:13px;margin:12px 0"><h4 style="margin:0 0 4px">👤 '
  +esc(ctl.name||'User')+'</h4><div style="opacity:.75;font-size:12.5px;'
  +'word-break:break-all">UID: '+esc(ctl.uid)+'</div>'+controlsHtml(e)+'</div>';
 }
 html+='<p><button id="mrcClose" style="padding:9px 16px;border-radius:10px;'
 +'font:inherit">✕ বন্ধ করুন</button></p>';
 ov.innerHTML=html;
 ov.querySelector('#mrcClose').onclick=function(){ov.style.display='none'};
 ov.querySelector('#mrcList').onclick=function(){loadUsers('')};
 ov.querySelector('#mrcSearch').onclick=function(){
  loadUsers(ov.querySelector('#mrcQ').value.trim())};
 ov.querySelectorAll('[data-mrc]').forEach(function(b){
  b.onclick=function(){applyControl(b)}});
}
function loadUsers(q){
 var C=cloud(),box=document.getElementById('mrcUsers');
 if(!C){if(box)box.innerHTML='<p>Cloud সংযোগ নেই।</p>';return}
 if(box)box.innerHTML='<p>আনা হচ্ছে…</p>';
 if(q&&q.length>=20&&q.indexOf(' ')<0){selectUser(q,'');return}
 var fs=C.M.fs;
 (ctl._uCache&&Date.now()-ctl._uCache.at<300000?Promise.resolve(ctl._uCache.snap):fs.getDocs(fs.collection(C.fdb,'users')).then(function(sn){ctl._uCache={at:Date.now(),snap:sn};return sn})).then(function(snap){
  ctl.users=[];
  snap.forEach(function(d){
   var x=d.data()||{},name=x.username||x.displayName||x.name||'';
   if(q&&name.toLowerCase().indexOf(q.toLowerCase())<0&&d.id.indexOf(q)<0)return;
   ctl.users.push({uid:d.id,name:name});
  });
  ctl.users=ctl.users.slice(0,60);
  if(!box)return;
  box.innerHTML=ctl.users.length?ctl.users.map(function(u,i){
   return '<div style="padding:8px 0;border-bottom:1px solid rgba(150,150,180,.25)">'
   +'<b>'+esc(u.name||'(নাম নেই)')+'</b> <span style="opacity:.65;font-size:12px">'
   +esc(u.uid.slice(0,10))+'…</span> '+btn('🎛️ Control খুলুন','data-mrc-user="'+i+'"')
   +'</div>';}).join('')
   :'<p>কোনো user পাওয়া গেল না। UID সরাসরি বসিয়েও খুঁজতে পারেন।</p>';
  box.querySelectorAll('[data-mrc-user]').forEach(function(b){
   b.onclick=function(){
    var u=ctl.users[+b.getAttribute('data-mrc-user')];selectUser(u.uid,u.name)}});
 }).catch(function(err){
  if(box)box.innerHTML='<p>User তালিকা আনা যায়নি: '+esc((err&&err.code)||'error')
  +'<br>UID সরাসরি বসিয়ে খুঁজুন — সেটা কাজ করবে।</p>';
 });
}
function selectUser(uid,name){
 ctl.uid=uid;ctl.name=name||'';ctl.state=null;drawControls('আনা হচ্ছে…');
 var C=cloud();if(!C){drawControls('Cloud সংযোগ নেই।');return}
 var fs=C.M.fs;
 fs.getDoc(fs.doc(C.fdb,'users',uid,'data',storageDoc(ctl.entry))).then(function(snap){
  ctl.state=(snap&&snap.exists&&snap.exists())?(snap.data()||{}):{};
  drawControls('');
 }).catch(function(err){drawControls('আনা যায়নি: '+((err&&err.code)||'error'))});
}
function writePatch(patch,msg){
 var C=cloud();if(!C||!ctl.uid)return;
 patch.updatedAt=Date.now();
 var fs=C.M.fs;
 fs.setDoc(fs.doc(C.fdb,'users',ctl.uid,'data',storageDoc(ctl.entry)),
  patch,{merge:true}).then(function(){
  if(window.ITQA_ADMIN_LOG)
   window.ITQA_ADMIN_LOG('module-control:'+ctl.entry.id,ctl.uid+' '+msg);
  selectUser(ctl.uid,ctl.name);
 }).catch(function(err){drawControls('হয়নি: '+((err&&err.code)||'error'))});
}
function applyControl(b){
 var kind=b.getAttribute('data-mrc'),path=b.getAttribute('data-path'),st=ctl.state||{};
 var top=cloneTop(st,path),holder={};holder[top.top]=top.value;
 var dotted=String(path).indexOf('.')>=0;
 if(kind==='toggle'){
  var cur=getPath(st,path),invert=b.getAttribute('data-invert')==='1';
  var next=invert?!cur:(cur===false?true:false);
  if(dotted)setIn(holder,path,next);else holder[top.top]=next;
  writePatch(holder,'toggle '+path+'='+next);
 }else if(kind==='reset'){
  if(!window.confirm(b.getAttribute('data-label')+' reset করবেন?'))return;
  var extra=(b.getAttribute('data-extra')||'').split(',').filter(Boolean);
  if(dotted){setIn(holder,path,undefined);
   extra.forEach(function(p){setIn(holder,p,undefined)})}
  else holder[top.top]={};
  writePatch(holder,'reset '+path);
 }else if(kind==='num'||kind==='numfull'){
  var curN=+getPath(st,path)||0,max=b.getAttribute('data-max');
  var nextN=(kind==='numfull')?+max:curN+(+b.getAttribute('data-amt')||0);
  if(max!=='')nextN=Math.min(+max,nextN);
  if(b.getAttribute('data-inc')==='1'&&nextN<=curN){
   drawControls('ইতিমধ্যে সর্বোচ্চ — বাড়ানো হয়নি, কমানোও হয়নি 🔒।');return}
  if(dotted)setIn(holder,path,nextN);else holder[top.top]=nextN;
  writePatch(holder,path+' '+curN+'->'+nextN);
 }
}
function openControls(id){
 var e=byId[id];if(!e||!isAdmin())return;
 ctl.entry=e;ctl.uid='';ctl.name='';ctl.state=null;drawControls('');
}
function openAdminGuide(){
 if(!isAdmin())return;
 var ov=overlay('mrcGuide');
 ov.innerHTML='<h3 style="margin:0 0 8px">🛠️ Admin Guide — নতুন feature-এর '
 +'auto user control</h3>'
 +'<p style="line-height:1.7;font-size:14px">নতুন feature/module তৈরি হওয়ার '
 +'<b>সাথে সাথেই</b> তার সব user control Admin Panel-এ automatic তৈরি হয়ে যাবে। '
 +'পরে আলাদা করে control panel বানাতে হবে না, ধর্ণা দিতে হবে না।</p>'
 +'<p style="line-height:1.7;font-size:14px">Feature-এর code-এ শুধু এক জায়গায় '
 +'declare করতে হয়: নাম, সহজ category-র একটা (User/Access ও নিরাপত্তা/Content/যোগাযোগ/আর্থিক/পর্যবেক্ষণ/System/Game), '
 +'bn+en alias, Guide, আর <b>controls</b> তালিকা (state/progress দেখা, সংখ্যা '
 +'বাড়ানো, চালু/বন্ধ, reset, 🔒 locked)। তাহলেই Admin Panel search, category '
 +'chip, voice search, Guide আর per-user control panel — সব তৈরি।</p>'
 +'<p style="line-height:1.7;font-size:14px">controls declare না করলে সেই '
 +'user module Admin Panel-এ আসে না — Admin-এ শুধু User control আর admin option থাকে, '
 +'user module-এর কার্ড নয় (z298)। Game Control এই '
 +'generic system দিয়েই চলে — energy শুধু বাড়ানো, life 🔒।</p>'
 +'<p><button id="mrcGuideClose" style="padding:9px 16px;border-radius:10px;'
 +'font:inherit">✕ বন্ধ করুন</button></p>';
 ov.querySelector('#mrcGuideClose').onclick=function(){ov.style.display='none'};
}

/* ---- Admin Panel search + category chips ---- */
var selectedCat='';
function norm(t){return String(t||'').toLowerCase().replace(/[০-৯]/g,function(d){return '০১২৩৪৫৬৭৮৯'.indexOf(d)}).replace(/[^\u0980-\u09FFa-z0-9\s]/g,' ').replace(/\s+/g,' ').trim()}
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;var dp=[],i,j;for(i=0;i<=b.length;i++)dp[i]=i;
 for(i=1;i<=a.length;i++){var prev=dp[0];dp[0]=i;for(j=1;j<=b.length;j++){var t=dp[j];
 dp[j]=Math.min(dp[j]+1,dp[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=t}}return dp[b.length]}
var SYN={'lock':'লক access','লক':'lock access','taka':'টাকা payment আর্থিক','টাকা':'taka payment',
 'notice':'নোটিশ যোগাযোগ','নোটিশ':'notice','guide':'গাইড','গাইড':'guide',
 'delete':'ডিলিট মুছ','ডিলিট':'delete','hide':'লুকানো হাইড','লুকানো':'hide',
 'user':'ইউজার','ইউজার':'user','voice':'ভয়েস','ভয়েস':'voice',
 'roadmap':'রোডম্যাপ','রোডম্যাপ':'roadmap','game':'গেম','গেম':'game',
 'energy':'এনার্জি','এনার্জি':'energy','life':'লাইফ','লাইফ':'life',
 'payment':'taka টাকা আর্থিক','access':'lock লক'};
function expandQ(q){var extra=[];norm(q).split(' ').forEach(function(w){
 if(SYN[w])extra.push(SYN[w])});return q+(extra.length?' '+extra.join(' '):'')}
function match(e,q){
 q=norm(q);if(q.length<2)return false;
 var hay=norm(e.title+' '+e.category+' '+(e.desc||'')+' '+(e.aliases||'')+' '+expandQ(e.title+' '+(e.aliases||'')));
 if(hay.indexOf(q)>=0)return true;
 var words=hay.split(' ');
 var terms=q.split(' ').concat(norm(expandQ(q)).split(' '));
 return terms.some(function(w){
  if(w.length<2)return false;
  return words.some(function(x){return x.indexOf(w)>=0||(w.indexOf(x)>=0&&x.length>2)||lev(w,x)<=(w.length>5?2:1)});
 });
}
function lsGet(k){try{return JSON.parse(localStorage.getItem(k)||'[]')}catch(x){return[]}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v.slice(0,12)))}catch(x){}}
function favs(){return lsGet('mrFav')} function recents(){return lsGet('mrRecent')}
function pushRecent(id){var r=recents().filter(function(x){return x!==id});r.unshift(id);lsSet('mrRecent',r)}
/* z305: প্রতিটা module/category-র extra (registry) কার্ড panel-এর
   নিজের option কার্ডের হুবহু একই design — একই apitem/apcard markup,
   একই apgrid, পাশে একই apstar ☆ বাটন। আলাদা inline card design,
   extra border বা 🎛️ কোণার চিহ্ন নয় (user preview ok করেছেন,
   teal দাগ শুধু preview-তে ছিল)। কার্ড tap-এ option/User control
   খোলে, ☆ tap-এ প্রিয়তে থাকে — panel কার্ডের মতোই। Search-এর
   real option কার্ডও একই markup। */
var MR_TITLE='display:-webkit-box;-webkit-box-orient:vertical;'
 +'-webkit-line-clamp:2;line-clamp:2;overflow:hidden';
var MR_HINT='display:-webkit-box;-webkit-box-orient:vertical;'
 +'-webkit-line-clamp:2;line-clamp:2;overflow:hidden';
function favBtn(attr,id,on){
 return '<button type="button" class="apstar" style="flex:0 0 auto;width:auto;max-width:44px" '+attr+'="'+esc(id)+'" '
 +'title="প্রিয়তে রাখুন/সরান" aria-label="প্রিয়">'+(on?'⭐':'☆')+'</button>';
}
function cardHtml(e){
 var mt=MERGE_TITLE[e.id];
 return '<span class="apitem apcard">'
 +'<button type="button" data-mr-card="'+esc(e.id)+'">'
 +'<span style="'+MR_TITLE+'">'+esc(mt?mt[0]:(e.icon+' '+e.title))
 +(e.adminOnly?'':' — User control')+'</span>'
 +'<span class="aphint" style="'+MR_HINT+'">'
 +esc(mt?mt[1]:(e.desc||''))+'</span></button>'
 +favBtn('data-mr-fav',e.id,favs().indexOf(e.id)>=0)
 +'</span>';
}
function visible(el){if(!el)return false;if(el.getClientRects&&el.getClientRects().length>0)return true;
 if(el.offsetParent!==null)return true;
 try{var cs=getComputedStyle(el);return cs.display!=='none'&&cs.visibility!=='hidden'}catch(x){return false}}
/* z304 freeze fix: আগে প্রতি ১.২ সেকেন্ডে document-এর সব input scan
   করে প্রতিটার ancestor-এর পুরো textContent পড়া হতো, আর render-এ
   chip-এর textContent/style একই মান হলেও আবার লেখা হতো। সেই DOM
   mutation-এ logo observer (সব img scan) আর event observer (সব
   card scan) বারবার চলত — Admin-এ কিছু press করলেই re-render-এর
   ঝাঁকে main thread আটকে freeze দেখাত। এখন সরাসরি #apSearch,
   host শুধু .apov, আর কিছু না বদলালে render-ই হয় না (DOM লেখা
   শূন্য), তাই observer-ও জাগে না। */
function findSearch(){
 var inp=document.getElementById('apSearch');
 if(!inp)return null;
 var host=inp.closest?inp.closest('.apov'):null;
 if(!host)return null;
 return {inp:inp,host:host};
}
function findChipRow(host){
 var btns=host.querySelectorAll('button,[role="button"]');
 for(var i=0;i<btns.length;i++){
  var t=(btns[i].textContent||'').trim();
  if(/System\s*\d+$/.test(t)||/Content\s*\d+$/.test(t))
   return {row:btns[i].parentElement,chip:btns[i]};
 }
 return null;
}

/* ---- আসল Admin option index (z189) ----
   Panel-এর নিজের search শুধু selected category-র ভেতরে খোঁজে, তাই
   Content selected থাকলে lock/taka/notice খুঁজলে কিছু আসত না।
   এখানে সব category ঘুরে আসল option-এর নাম index করা হয় (একবার,
   cache), search সব category মিলিয়ে ফল দেয়, tap করলে সেই category
   খুলে আসল option-টাই click হয়। */
function chipName(b){return norm((b.textContent||'').replace(/\d+\s*$/,''))}
function realChips(cr){
 return Array.prototype.filter.call(cr.row.querySelectorAll('button'),function(b){
  var n=chipName(b);
  return b.id!=='mrChip-Game'&&n&&n!=='প্রিয়'&&n!=='সম্প্রতি'&&n!=='game';
 });
}
function harvestCurrent(host,cr,cat){
 var els=host.querySelectorAll('button,[role="button"],a');
 els.forEach(function(el){
  if(cr.row.contains(el))return;
  if(el.closest&&el.closest('#mrResults,#agcCard,#mrcRoot'))return;
  var t=(el.textContent||'').replace(/\s+/g,' ').trim();
  if(t.length<3||t.length>90)return;
  if(/^(user view|খুলুন|🎛️ user control)$/i.test(t))return;
  if(/^[\d০-৯\s]+$/.test(t))return;
  if(/dashboard|মোট user|active|pending|mark/i.test(t)&&t.length<40&&/\d/.test(t))return;
  var key=norm(t);
  if(realIndex.some(function(r){return norm(r.title)===key}))return;
  realIndex.push({id:'real:'+key,title:t,icon:'',category:cat,
   key:el.getAttribute?el.getAttribute('data-ap')||'':'',
   aliases:t+' '+cat,desc:'Admin Panel › '+cat,real:true});
 });
}
function ensureHarvest(found,cr,done){
 var chips=realChips(cr);
 var sig=chips.map(function(b){return b.textContent.trim()}).join('|');
 if(harvesting||sig===harvestedSig){if(done)done();return}
 harvesting=true;
 /* search লেখা থাকলে panel প্রতিটা category-তেই filter করে ফাঁকা দেখায়,
    তাই harvest-এর সময় search সাময়িক খালি, শেষে ফিরিয়ে দেওয়া হয় */
 var savedQ=found.inp.value;
 if(savedQ){found.inp.value='';
  found.inp.dispatchEvent(new Event('input',{bubbles:true}));}
 var orig=null;
 chips.forEach(function(b){
  if(activeChipText&&chipName(b)===activeChipText)orig=b;
  else if(!orig&&(b.getAttribute('aria-pressed')==='true'
   ||/active|selected|current/i.test(b.className||'')))orig=b;
 });
 var i=0;
 (function next(){
  if(i>=chips.length){
   harvestedSig=sig;harvesting=false;
   if(orig)orig.click();
   if(savedQ){found.inp.value=savedQ;
    found.inp.dispatchEvent(new Event('input',{bubbles:true}));}
   setTimeout(function(){mrForce=true;renderAdmin();if(done)done()},60);
   return;
  }
  var b=chips[i++];
  try{b.click()}catch(x){}
  setTimeout(function(){harvestCurrent(found.host,cr,chipName(b));next()},70);
 })();
}
function openReal(r,found,cr){
 var chips=realChips(cr),target=null;
 chips.forEach(function(b){if(chipName(b)===norm(r.category))target=b});
 var inp=found.inp,oldQ=inp.value;
 inp.value='';inp.dispatchEvent(new Event('input',{bubbles:true}));
 if(target)target.click();
 setTimeout(function(){
  var els=found.host.querySelectorAll('button,[role="button"],a'),hit=null;
  els.forEach(function(el){
   if(hit||cr.row.contains(el))return;
   if((el.textContent||'').replace(/\s+/g,' ').trim()===r.title)hit=el;
  });
  if(hit)hit.click();
  else{inp.value=oldQ;mrForce=true;renderAdmin();}
 },120);
}
function realCardHtml(r){
 var fav=r.key&&lsGet('itqa_ap_favs').indexOf(r.key)>=0;
 return '<span class="apitem apcard">'
 +'<button type="button" data-mr-real-card="'+esc(r.id)+'">'
 +'<span style="'+MR_TITLE+'">'+esc(r.title)+'</span>'
 +'<span class="aphint" style="'+MR_HINT+'">'+esc(r.desc)+'</span></button>'
 +(r.key?favBtn('data-mr-real-fav',r.key,fav):'')
 +'</span>';
}
var lastSig='',mrForce=false,mrLastInp=null,mrLastKey='';
function renderAdmin(){
 if(document.hidden||!isAdmin())return;
 var found=findSearch();if(!found)return;
 /* z304: একই search box, একই লেখা/category/entry সংখ্যা, কার্ড আর
    Game chip জায়গায় থাকলে কিছুই বদলায়নি — DOM-এ হাতই দেব না।
    Panel re-render হলে নতুন #apSearch আসে, তখন পুরো render হয়। */
 var stateKey=found.inp.value+'|'+selectedCat+'|'+activeChipText+'|'
  +entries.length+'|'+realIndex.length+'|'+harvesting;
 var boxNow=document.getElementById('mrResults');
 var chipNow=document.getElementById('mrChip-Game');
 if(!mrForce&&mrLastInp===found.inp&&mrLastKey===stateKey
  &&boxNow&&boxNow.isConnected&&chipNow&&chipNow.isConnected)return;
 mrForce=false;mrLastInp=found.inp;mrLastKey=stateKey;
 var cr=findChipRow(found.host);if(!cr)return;
 /* বড় forgiving search (preview) — শুধু presentation */
 if(!found.inp.dataset.mrBig){found.inp.dataset.mrBig='1';
  found.inp.style.fontSize='16px';found.inp.style.padding='13px 14px';
  if(!found.inp.placeholder)found.inp.placeholder='কোন control খুঁজছেন? বাংলা/English যেকোনো নামে লিখুন';}
 /* সহজ category: panel-এর নিজের chip + শুধু 🎮 Game chip যোগ।
    System-এর registry option (Voice/Roadmap/Admin guide) System chip tap-এই আসে। */
 var gameCount=entries.filter(function(e){
  return e.category==='🎮 Game'&&adminVisible(e)}).length;
 cr.row.querySelectorAll('button[id^="mrChip-"]').forEach(function(b){
  if(b.id!=='mrChip-Game')b.remove();
 });
 var chip=document.getElementById('mrChip-Game');
 if(!chip){
  chip=document.createElement('button');chip.id='mrChip-Game';chip.type='button';
  chip.className=(cr.chip.className||'').replace(/\bon\b/g,'').trim();
  chip.onclick=function(ev){ev.preventDefault();ev.stopPropagation();
   selectedCat=(selectedCat==='🎮 Game'?'':'🎮 Game');lastSig='';mrForce=true;renderAdmin();};
  cr.row.appendChild(chip);
 }
 var _gt='🎮 Game '+gameCount;if(chip.textContent!==_gt)chip.textContent=_gt;
 /* z295: একবারে একটাই বাছা — Game বাছলে শুধু Game-ই .on, অন্য chip নয়;
    Game ছাড়লে panel-এর বাছা chip-এ .on ফিরে আসে। আগে Game chip
    System chip-এর className ('on'সহ) copy করায় দুটোই বাছা দেখাত। */
 chip.classList.toggle('on',selectedCat==='🎮 Game');
 chip.style.outline='';
 /* z299: rail-এ একবারে একটাই chip বাছা (teal)। আগে শুধু বাছা
    chip-এ .on যোগ হতো, বাকিগুলো থেকে সরত না — panel প্রিয়/
    সম্প্রতি quick chip আর আগের category (User)-এ .on রেখে
    দিলে তিনটাই একসঙ্গে teal দেখাত (user-এর screenshot)।
    এখন বাছা নামটাই একমাত্র .on পায়, বাকি সব chip থেকে .on
    সরে। প্রথম load-এ activeChipText না থাকলে panel-এর প্রথম
    .on chip-টাই বাছা ধরা হয়। */
 var wantOn=(selectedCat==='🎮 Game')?'':activeChipText;
 if(!wantOn&&selectedCat!=='🎮 Game'){
  var firstOn=cr.row.querySelector('button.on:not(#mrChip-Game)');
  if(firstOn)wantOn=chipName(firstOn);
 }
 cr.row.querySelectorAll('button').forEach(function(b){
  if(b.id==='mrChip-Game')return;
  b.classList.toggle('on',!!wantOn&&chipName(b)===wantOn);
 });
 /* panel-এর System chip tap করলে System-এর registry option-ও দেখাও;
    অন্য category tap করলে registry list বন্ধ */
 cr.row.querySelectorAll('button').forEach(function(b){
  if(b.id==='mrChip-Game'||b.dataset.mrHook)return;
  b.dataset.mrHook='1';
  b.addEventListener('click',function(){
   if(harvesting)return;
   activeChipText=chipName(b);
   var _cats=['System','Access ও নিরাপত্তা','User','Content','আর্থিক','যোগাযোগ','পর্যবেক্ষণ','প্রিয়','সম্প্রতি'];
   selectedCat='';_cats.forEach(function(c){if(norm(c)===chipName(b))selectedCat=c});
   if(chipName(b).indexOf('আজকের কাজ')===0)selectedCat='আজকের কাজ';
   lastSig='';mrForce=true;setTimeout(renderAdmin,30);
  });
 });
 /* z301: chip সংখ্যা = panel option + registry কার্ড মোট, যাতে
    System 10 লিখে 15টা কার্ড না দেখায় */
 cr.row.querySelectorAll('button').forEach(function(b){
  if(b.id==='mrChip-Game')return;
  var cn=chipName(b);
  var cat=['System','Access ও নিরাপত্তা','User','Content','আর্থিক','যোগাযোগ','পর্যবেক্ষণ'].filter(function(c){return norm(c)===cn})[0];
  if(!cat)return;
  var regN=entries.filter(function(e){return adminVisible(e)&&e.category===cat}).length;
  if(!regN)return;
  var m=(b.textContent||'').match(/^(.*?)(\d+)\s*$/);
  if(!m)return;
  var cur=parseInt(m[2],10);
  var base=(b.dataset.mrTotal&&cur===parseInt(b.dataset.mrTotal,10))
   ?parseInt(b.dataset.mrBase,10):cur;
  b.dataset.mrBase=base; b.dataset.mrTotal=base+regN;
  var _ct=m[1]+(base+regN);if(b.textContent!==_ct)b.textContent=_ct;
 });
 var q=found.inp.value;
 if(q.trim()&&!harvesting)ensureHarvest(found,cr);
 var regHits=q.trim()?entries.filter(function(e){
   return adminVisible(e)&&match(e,q)})
  :(selectedCat==='প্রিয়'?favs().map(function(id){return byId[id]})
     .filter(function(e){return e&&adminVisible(e)})
   :selectedCat==='সম্প্রতি'?recents().map(function(id){return byId[id]})
     .filter(function(e){return e&&adminVisible(e)})
   :selectedCat?entries.filter(function(e){
   return adminVisible(e)&&e.category===selectedCat}):[]);
 /* z301: একই নামের registry কার্ড একবারই; category-তে panel কার্ড
    থাকলে (realIndex-এ মিললে) registry duplicate বাদ */
 var _seenT={};
 regHits=regHits.filter(function(e){
  var k=norm((MERGE_TITLE[e.id]?MERGE_TITLE[e.id][0]:e.title).replace(/🆕/g,''));
  if(_seenT[k])return false; _seenT[k]=1;
  if(!q.trim()&&realIndex.some(function(r){return norm(r.title)===k}))return false;
  return true;});
 var realHits=q.trim()?realIndex.filter(function(r){
   return match(r,q)&&!regHits.some(function(e){return norm(e.title)===norm(r.title)});
  }):[];
 var hits=regHits.concat(realHits);
 var sig=JSON.stringify([q,selectedCat,entries.length,realIndex.length,
  hits.map(function(e){return e.id})]);
 var box=document.getElementById('mrResults');
 if(!box){box=document.createElement('div');box.id='mrResults';}
 box.style.cssText='width:100%;max-width:100%;box-sizing:border-box;margin:0 0 8px';
 /* z296: registry কার্ড আলাদা section নয় — .apmain-এর ভেতরে সবার
    উপরে, panel-এর নিজের category কার্ডের সঙ্গে একই column-এ।
    z295-এ box .aplayout-এর আগে full width বসায় উপরে registry
    block, নিচে rail+option — দুটো আলাদা জিনিস দেখাত (user-এর
    screenshot-এ লাল দাগ)। তার আগে box grid-এর ভেতরে rail-এর
    পরে থাকায় apmain 215px column-এ সঙ্কুচিত হতো। apmain-এর
    ভেতরে বসালে grid item শুধু rail|apmain-ই থাকে, কার্ড এক
    column-এ পরপর আসে। */
 var apMainEl=found.host.querySelector('.apmain');
 if(apMainEl){
  if(box.parentElement!==apMainEl||apMainEl.firstChild!==box)
   apMainEl.insertBefore(box,apMainEl.firstChild);
 }else if(box.parentElement!==cr.row.parentElement){
  cr.row.parentElement.insertBefore(box,cr.row.nextSibling);
 }
 if(sig!==lastSig||box.dataset.mrSig!==sig){
  lastSig=sig;box.dataset.mrSig=sig;
  /* z296: category বাছা থাকলে আলাদা heading নয় (rail-এ নাম
     আছেই) — কার্ডগুলো category-র বাকি কার্ডের সঙ্গে মিশে থাকে।
     Search-এই শুধু heading, ফলাফল বোঝাতে। */
  box.innerHTML=hits.length
   ?((q.trim()?'<div style="font-weight:700;margin:2px 0 8px">খুঁজে পাওয়া option'
     +' ('+bn(hits.length)+'টা)</div>':'')
     +'<div class="apgrid">'
     +regHits.map(cardHtml).join('')+realHits.map(realCardHtml).join('')
     +'</div>')
   :'';
  /* z306: z305-এ কার্ড নিজেই <button data-mr-card> হলো, কিন্তু পুরনো
     guard "button-এ tap হলে ফিরে যাও" রয়ে গিয়েছিল — কার্ডের যেকোনো
     জায়গায় tap মানেই button-এ tap, তাই handler সবসময় return করে
     কোনো extra কার্ডই খুলত না। ☆ বাটন কার্ডের বাইরে আলাদা sibling,
     তাই guard শুধু ☆-তেই আটকাবে, কার্ডে নয়। */
  box.querySelectorAll('[data-mr-card]').forEach(function(c){
   c.onclick=function(ev){
    if(ev.target.closest&&ev.target.closest('[data-mr-fav]'))return;
    var e=byId[c.getAttribute('data-mr-card')];
    if(e){pushRecent(e.id);
     /* z298: user feature-এর কার্ড Admin-এ শুধু User control —
        tap-এ user module নয়, per-user control panel খুলবে।
        adminOnly option আগের মতোই নিজের admin পাতা খোলে। */
     if(e.adminOnly)openEntry(e);else openControls(e.id)}};
  });
  box.querySelectorAll('[data-mr-real-card]').forEach(function(c){
   c.onclick=function(ev){
    if(ev.target.closest&&ev.target.closest('[data-mr-real-fav]'))return;
    var r=realIndex.filter(function(x){return x.id===c.getAttribute('data-mr-real-card')})[0];
    if(r)openReal(r,found,cr);
   };
  });
  box.querySelectorAll('[data-mr-fav]').forEach(function(b){
   b.onclick=function(){
    var id=b.getAttribute('data-mr-fav'),f=favs(),i=f.indexOf(id);
    if(i>=0)f.splice(i,1);else f.unshift(id);
    lsSet('mrFav',f);lastSig='';mrForce=true;renderAdmin();};
  });
  box.querySelectorAll('[data-mr-real-fav]').forEach(function(b){
   b.onclick=function(){
    var k=b.getAttribute('data-mr-real-fav'),f=lsGet('itqa_ap_favs'),i=f.indexOf(k);
    if(i>=0)f.splice(i,1);else f.unshift(k);
    try{localStorage.setItem('itqa_ap_favs',JSON.stringify(f))}catch(x){}
    lastSig='';mrForce=true;renderAdmin();};
  });
 }
 box.style.display=hits.length?'block':'none';
 /* z281: duplicate section বন্ধ — বাঁয়ের rail-এ সব category, center-এ
    আবার প্রিয়/সম্প্রতি chip + সব category accordion আসত। এখন বাছা
    category-র option শুধু এক জায়গায়: Game হলে registry card-ই
    (z280), অন্য category হলে শুধু সেই category-র accordion body
    (head-ও নয়, rail-এ নাম আছেই), প্রিয়/সম্প্রতি হলে শুধু quick
    chip, আজকের কাজ হলে শুধু today strip। Search-এ hit থাকলে
    registry ফলই একমাত্র তালিকা, filtered accordion duplicate নয়। */
 var apMain=found.host.querySelector('.apmain');
 if(apMain){
  if(!selectedCat){
   var onChip=cr.row.querySelector('button.on');
   if(onChip){
    var onName=chipName(onChip);
    ['System','Access','User','Content','আর্থিক','যোগাযোগ','প্রিয়','সম্প্রতি']
     .forEach(function(c){if(norm(c)===onName)selectedCat=c});
    if(onName.indexOf('আজকের কাজ')===0)selectedCat='আজকের কাজ';
   }
  }
  var searching=!!q.trim()&&hits.length>0;
  /* z296: apMain কখনো পুরো লুকানো নয় — registry box এখন এর
     ভেতরেই। Game/search-এ panel-এর নিজের segment/quick/today
     লুকিয়ে শুধু registry কার্ড একই column-এ থাকে। */
  apMain.style.display='';
  if(selectedCat==='🎮 Game'||searching){
   apMain.querySelectorAll('.apseg,#apQuick,.aptoday').forEach(function(el){
    el.style.display='none';});
  }else if(q.trim()&&!hits.length){
   /* registry-তে hit নেই — panel-এর নিজের search filter-ই চলুক */
   apMain.querySelectorAll('.apseg,#apQuick,.aptoday').forEach(function(el){
    el.style.display='';});
   apMain.querySelectorAll('.apseghead').forEach(function(h){h.style.display='';});
  }else if(selectedCat){
   var quickEl=apMain.querySelector('#apQuick');
   var todayEl=apMain.querySelector('.aptoday');
   var isQuick=(selectedCat==='প্রিয়'||selectedCat==='সম্প্রতি');
   var isToday=(selectedCat==='আজকের কাজ');
   if(quickEl)quickEl.style.display=isQuick?'':'none';
   if(todayEl)todayEl.style.display=isToday?'':'none';
   apMain.querySelectorAll('.apseg').forEach(function(seg){
    var head=seg.querySelector('.apseghead');
    var headName=head?norm((head.textContent||'').replace(/\d+\s*টা option.*$/,'')):'';
    var mine=!isQuick&&!isToday&&headName===norm(selectedCat);
    seg.style.display=mine?'':'none';
    if(mine){
     seg.classList.add('open');
     if(head)head.style.display='none';
    }
   });
  }
 }
 /* "কোনো option পাওয়া যায়নি" — registry hit থাকলে লুকানো */
 var _grp=found.host.querySelector('#apGroups');
 (_grp?_grp.querySelectorAll('#apNoHit'):[]).forEach(function(el){
  var t=(el.textContent||'').trim();
  if(t.indexOf('কোনো option পাওয়া যায়নি')===0&&t.length<160){
   if(hits.length){el.dataset.mrHidden='1';el.style.display='none';}
   else if(el.dataset.mrHidden){el.style.display='';delete el.dataset.mrHidden;}
  }
 });
 /* render-এর ভেতরে selectedCat ঠিক হয়ে গেলে key-ও হালনাগাদ,
    নইলে পরের interval-এ আরেকবার অকারণ render হতো */
 mrLastKey=found.inp.value+'|'+selectedCat+'|'+activeChipText+'|'
  +entries.length+'|'+realIndex.length+'|'+harvesting;
}
document.addEventListener('input',function(ev){
 if(ev.target&&ev.target.id==='apSearch'){mrForce=true;setTimeout(renderAdmin,30);}
},true);
setInterval(renderAdmin,1200);

window.ITQA_MODULES={register:register,
 list:function(){return entries.slice()},
 open:function(id){var e=byId[id];if(e)openEntry(e)},
 openControls:openControls,
 userEnabled:function(id,uid){
  var C=cloud();if(!C||!uid)return Promise.resolve(true);
  var fs=C.M.fs;
  return fs.getDoc(fs.doc(C.fdb,'users',uid,'data','moduleControls'))
   .then(function(snap){
    var d=(snap&&snap.exists&&snap.exists())?(snap.data()||{}):{};
    return !(d.disabled&&d.disabled[id]);
   }).catch(function(){return true});
 }};
})();
