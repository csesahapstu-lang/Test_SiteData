/* Device limit (test): এক account সর্বোচ্চ ২টা device-এ login থাকবে।
   তৃতীয় device-এ login হলে সবচেয়ে পুরনো (lastActive সবচেয়ে আগের) device
   list থেকে বাদ পড়ে, ওই device-এ খোলা থাকলে নিজে sign out হয়ে যাবে।
   Device list থাকে user-এর নিজের data-তে: users/{uid}/meta/devices
   {list:[{id,name,lastActive,added}]} — আগের rules-এই (users/{uid}/** নিজের)
   চলবে, নতুন rules লাগবে না।
   Quota: login-এ ১টা doc read (listener) + দরকার হলে ১টা write;
   lastActive update সর্বোচ্চ ৬ ঘণ্টায় একবার। */
(function(){'use strict';
/* Test/staging origin আসল device হিসেবে গোনা হবে না — নইলে test+main+app
   খুললেই আসল user-এর পুরনো device logout হয়ে যেত। Main-এই চালু হবে। */
if(/github\.io$/.test(location.hostname)||/Test_SiteData-Test/.test(location.pathname))return;
var MAX=2, DAY=864e5, TOUCH_MS=6*3600*1000;
function devId(){
  try{
    var id=localStorage.getItem('itqa_sync_dev');
    if(!id){id='d'+Math.random().toString(36).slice(2,10)+Date.now().toString(36);localStorage.setItem('itqa_sync_dev',id)}
    return id;
  }catch(e){return 'd-session'}
}
function devName(){
  var ua=navigator.userAgent||'';
  var os=/Android/i.test(ua)?'Android':/iPhone|iPad/i.test(ua)?'iPhone/iPad':/Windows/i.test(ua)?'Windows':/Macintosh|Mac OS/i.test(ua)?'Mac':/Linux/i.test(ua)?'Linux':'Device';
  var br=/;\s*wv\)/i.test(ua)?'Turing app':/Edg\//i.test(ua)?'Edge':/Chrome\//i.test(ua)?'Chrome':/Firefox\//i.test(ua)?'Firefox':/Safari\//i.test(ua)?'Safari':'Browser';
  return os+' · '+br;
}
/* খাঁটি হিসাব (test-এর জন্য আলাদা): list + নিজের device -> নতুন list (সর্বোচ্চ MAX) */
function pick(list,self,now){
  var seen={},out=[];
  (Array.isArray(list)?list:[]).forEach(function(d){
    if(!d||!d.id||seen[d.id])return;seen[d.id]=1;
    if(d.id!==self.id&&now-(+d.lastActive||0)>30*DAY)return; /* ৩০ দিন inactive = পুরনো, বাদ */
    out.push({id:String(d.id),name:String(d.name||'Device').slice(0,60),lastActive:+d.lastActive||now,added:+d.added||+d.lastActive||now});
  });
  var mine=null,others=[];
  out.forEach(function(d){if(d.id===self.id)mine=d;else others.push(d)});
  if(mine){mine.name=self.name;mine.lastActive=now}
  else mine={id:self.id,name:self.name,lastActive:now,added:now};
  others.sort(function(a,b){return b.lastActive-a.lastActive});
  return [mine].concat(others.slice(0,MAX-1)).sort(function(a,b){return a.added-b.added});
}
window.__deviceLimitPick=pick;

var SELF={id:devId(),name:devName()};
var unsub=null,registeredUid=null,lastTouch=0,kicking=false;
function cloud(){return window.ITQA_CLOUD}
function ref(C){return C.M.fs.doc(C.fdb,'users',C.uid,'meta','devices')}
function sameList(a,b){return JSON.stringify(a)===JSON.stringify(b)}

async function register(){
  var C=cloud();if(!C||!C.ready||kicking)return;
  var uid=C.uid,now=Date.now();
  try{
    await C.M.fs.runTransaction(C.fdb,async function(tx){
      var snap=await tx.get(ref(C));
      var cur=snap.exists()?(snap.data()||{}).list:[];
      var next=pick(cur,SELF,now);
      /* নিজে আগেই list-এ ছিল আর lastActive ৬ ঘণ্টার মধ্যে হলে write নয় (quota) */
      var was=(Array.isArray(cur)?cur:[]).filter(function(d){return d&&d.id===SELF.id})[0];
      if(was&&now-(+was.lastActive||0)<TOUCH_MS&&sameList(cur,next.map(function(d){return d.id===SELF.id?was:d})))return;
      if(!sameList(cur,next))tx.set(ref(C),{list:next,updated:now});
    });
    registeredUid=uid;lastTouch=now;listen(uid);
  }catch(e){/* offline/rules সমস্যা হলে app আটকাবে না */}
}
function listen(uid){
  var C=cloud();if(!C||!C.ready)return;
  if(unsub){try{unsub()}catch(e){}unsub=null}
  unsub=C.M.fs.onSnapshot(ref(C),function(snap){
    if(kicking||registeredUid!==uid||!cloud()||cloud().uid!==uid)return;
    var list=snap.exists()?(snap.data()||{}).list:null;
    if(!Array.isArray(list)||!list.length)return;
    if(list.some(function(d){return d&&d.id===SELF.id}))return;
    /* সঙ্গে সঙ্গে logout নয়: ৮ সেকেন্ড পর আবার যাচাই, তখনো বাদ থাকলেই kick
       (সাময়িক/race snapshot-এ আসল user বেরিয়ে যাবে না)। */
    setTimeout(function(){
      var C2=cloud();if(!C2||!C2.ready||C2.uid!==uid||kicking)return;
      C2.M.fs.getDoc(ref(C2)).then(function(s2){
        var l2=s2.exists()?(s2.data()||{}).list:null;
        if(Array.isArray(l2)&&l2.length&&!l2.some(function(d){return d&&d.id===SELF.id}))kick();
      }).catch(function(){});
    },8000);
  },function(){});
}
async function kick(){
  kicking=true;
  if(unsub){try{unsub()}catch(e){}unsub=null}
  registeredUid=null;
  try{
    var d=document.createElement('div');
    d.style.cssText='position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
    d.innerHTML='<div style="background:var(--card,#fff);color:var(--fg,#111);border-radius:16px;padding:20px;max-width:400px;width:100%;font-size:15px;line-height:1.6"><h3 style="margin:0 0 8px">📱 ডিভাইস সীমা</h3><p style="margin:0 0 14px">আপনার account অন্য ডিভাইসে login হয়েছে। এক account সর্বোচ্চ <b>২টা ডিভাইসে</b> চলবে, তাই এই ডিভাইস থেকে logout করা হলো। আবার ব্যবহার করতে চাইলে login করুন — তখন সবচেয়ে পুরনো ডিভাইসটি বন্ধ হবে।</p><button type="button" style="border:0;border-radius:10px;padding:9px 16px;font:inherit;font-weight:700;cursor:pointer;background:var(--grad,#4f46e5);color:#fff">ঠিক আছে</button></div>';
    d.querySelector('button').onclick=function(){d.remove()};
    document.body.appendChild(d);
  }catch(e){}
  try{var C=cloud();if(C&&C.auth)await C.M.auth.signOut(C.auth)}catch(e){}
  kicking=false;
}
/* নিজে logout করলে slot খালি করে যাওয়া */
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('#acctOut');
  if(!t)return;
  var C=cloud();if(!C||!C.ready)return;
  var uid=C.uid;
  C.M.fs.runTransaction(C.fdb,async function(tx){
    var r=C.M.fs.doc(C.fdb,'users',uid,'meta','devices');
    var snap=await tx.get(r);if(!snap.exists())return;
    var list=((snap.data()||{}).list||[]).filter(function(d){return d&&d.id!==SELF.id});
    tx.set(r,{list:list,updated:Date.now()});
  }).catch(function(){});
},true);

window.addEventListener('itqa-auth',function(){
  var C=cloud();
  if(C&&C.ready){if(registeredUid!==C.uid)register()}
  else{registeredUid=null;if(unsub){try{unsub()}catch(e){}unsub=null}}
});
/* খোলা থাকলে ৬ ঘণ্টায় একবার lastActive তাজা (quota minimal) */
setInterval(function(){
  var C=cloud();
  if(C&&C.ready&&registeredUid===C.uid&&Date.now()-lastTouch>=TOUCH_MS)register();
},30*60*1000);
if(cloud()&&cloud().ready)register();
})();
