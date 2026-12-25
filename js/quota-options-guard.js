/* Quota/options guard: Admin data OFF বা Firestore quota শেষ হলে
   সব question/data fetch + background watch/poll client-side-এই বন্ধ।
   Login (auth) আর app code চলবে, যাতে Admin Panel-এর option দেখা যায়।
   কোনো request server-এ যায় না, তাই quota-ও পোড়ে না। */
(function(){
'use strict';
if(window.__quotaOptionsGuard)return;window.__quotaOptionsGuard=true;
var KEY='turingAdminDataLoadOff';
function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}
function off(){return ls(KEY)==='1'&&ls(KEY+'Admin')==='1'}
function quotaDead(){
  try{var t=+sessionStorage.getItem('turingQuotaDeadUntil')||0;return t>Date.now()}catch(e){return false}
}
var allowUntil=0;
function blocking(){return off()||quotaDead()}
function allowKeyFetch(ms){allowUntil=Date.now()+(ms||15000)}
function keyAllowed(){return Date.now()<allowUntil}
function markQuotaDead(until){
  try{sessionStorage.setItem('turingQuotaDeadUntil',String(until||(Date.now()+1800000)))}catch(e){}
  banner();
}
var DATA_RE=/(firestore\.googleapis\.com|google\.firestore|\/api\/chunk(\?|$)|\/api\/recent-chunk(\?|$)|contentV2|circulars\.json|tutorials\.json|recent-question)/i;
function isData(url){return DATA_RE.test(String(url||''))}
var origFetch=window.fetch;
if(origFetch){
  window.fetch=function(input,init){
    var url=String((input&&input.url)||input||'');
    if(blocking()&&isData(url)&&!(keyAllowed()&&/firestore/i.test(url))){
      if(/firestore/i.test(url)){
        var e=new Error('Firestore quota শেষ / data OFF — fetch বন্ধ রাখা হয়েছে');
        e.code='resource-exhausted';e.quota=true;
        return Promise.reject(e);
      }
      return Promise.resolve(new Response(
        JSON.stringify({ok:true,items:[],questions:[],data:[],empty:true,adminDataOff:true}),
        {status:200,headers:{'Content-Type':'application/json'}}));
    }
    return origFetch.apply(this,arguments);
  };
}
try{
  var XO=XMLHttpRequest.prototype.open,XS=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open=function(m,url){this.__qgUrl=String(url||'');return XO.apply(this,arguments)};
  XMLHttpRequest.prototype.send=function(){
    if(blocking()&&isData(this.__qgUrl)&&!(keyAllowed()&&/firestore/i.test(this.__qgUrl))){
      var self=this;
      setTimeout(function(){
        try{Object.defineProperty(self,'readyState',{value:4});Object.defineProperty(self,'status',{value:429})}catch(e){}
        try{self.dispatchEvent(new Event('error'))}catch(e){}
        try{if(self.onerror)self.onerror()}catch(e){}
      },0);
      return;
    }
    return XS.apply(this,arguments);
  };
}catch(e){}
function banner(){
  if(!document.body)return;
  var b=document.getElementById('quotaGuardBanner');
  if(!blocking()){if(b)b.style.display='none';return}
  if(!b){
    b=document.createElement('div');b.id='quotaGuardBanner';
    b.style.cssText='position:fixed;left:12px;bottom:12px;z-index:2147483643;max-width:78vw;'
      +'padding:10px 14px;border-radius:12px;border:1px solid #d4af37;background:#14100a;color:#f3ead2;'
      +'font:700 13px "Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.45)';
    document.body.appendChild(b);
  }
  b.textContent=off()?'🔴 Data OFF — সব data fetch/watch বন্ধ, option খোলা যাবে'
    :'⚠️ Firestore quota শেষ — data বন্ধ, option দেখা যাবে; reset প্রায় দুপুর ২টা (ঢাকা)';
  b.style.display='block';
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',banner);else banner();
setInterval(banner,5000);
window.QuotaOptionsGuard={blocking:blocking,off:off,quotaDead:quotaDead,markQuotaDead:markQuotaDead,allowKeyFetch:allowKeyFetch};
})();
