/* Self Assessment module-এর ভিতরে তিনটা section (SUBRATA, 2026-12-16):
   ১) ✨ নতুন ফিচারসমূহ — পরে যোগ হওয়া কার্ড (লিগ, ভাগ্য পরীক্ষা,
      প্রস্তুতির মিটার, নিজের রেকর্ড)
   ২) 🎤 ভাইভা — ভাইভার পুরো আলাদা section (সিঙ্গেল ট্রায়াল + ভাইভা পরীক্ষা)
   ৩) 🎯 Self Assessment — আসল দৈনিক পরীক্ষা / নতুন পরীক্ষা / রিপোর্ট
   উপরে tab, যাতে কোনোটাই নিচে হারিয়ে না যায়। */
(function(){
'use strict';
var NEW_SEL=['#intHomeCard','[data-int-league]','[data-mis-record]','#pfHomeCard'];
var VIVA_SEL=['#vivaCards'];
var cur='sa'; /* default: আসল Self Assessment */
var applying=false;
function el(id){return document.getElementById(id)}
function tabBtn(id,label){
 return '<button type="button" data-sasec="'+id+'" style="flex:1;padding:11px 8px;border-radius:12px;border:1.5px solid var(--border,#ccc);font-weight:800;cursor:pointer;font-size:14px">'+label+'</button>';
}
function paint(){
 var bar=el('saSecBar');if(!bar)return;
 bar.querySelectorAll('[data-sasec]').forEach(function(b){
  var on=b.getAttribute('data-sasec')===cur;
  b.style.background=on?'var(--accent,#2563eb)':'var(--card,#fff)';
  b.style.color=on?'#fff':'var(--fg,#111)';b.style.borderColor=on?'transparent':'var(--border,#ccc)';b.style.opacity=on?'1':'.92';
 });
 var n=el('saNewSection'),v=el('saVivaSection'),s=el('saOrigSection');
 if(n)n.style.display=cur==='new'?'':'none';
 if(v)v.style.display=cur==='viva'?'':'none';
 if(s)s.style.display=cur==='sa'?'':'none';
}
function apply(){
 if(applying)return;
 var root=el('saRoot');if(!root)return;
 /* module বন্ধ/খালি থাকলে কিছু করার নেই */
 if(!root.children.length)return;
 applying=true;
 try{
  var bar=el('saSecBar'),nSec=el('saNewSection'),vSec=el('saVivaSection'),sSec=el('saOrigSection');
  if(!bar||!nSec||!vSec||!sSec||bar.parentNode!==root){
   bar=document.createElement('div');bar.id='saSecBar';
   bar.style.cssText='display:flex;gap:8px;margin:0 0 12px;position:sticky;top:0;z-index:5;background:var(--bg,#fff);padding:6px 0';
   bar.innerHTML=tabBtn('new','✨ নতুন ফিচারসমূহ')+tabBtn('viva','🎤 ভাইভা')+tabBtn('sa','🎯 Self Assessment');
   nSec=document.createElement('div');nSec.id='saNewSection';
   nSec.innerHTML='<div style="font-weight:800;margin:2px 0 10px">✨ নতুন ফিচারসমূহ</div>';
   vSec=document.createElement('div');vSec.id='saVivaSection';
   vSec.innerHTML='<div style="font-weight:800;margin:2px 0 10px">🎤 ভাইভা</div>';
   sSec=document.createElement('div');sSec.id='saOrigSection';
   root.insertBefore(sSec,root.firstChild);
   root.insertBefore(vSec,sSec);
   root.insertBefore(nSec,vSec);
   root.insertBefore(bar,nSec);
   bar.querySelectorAll('[data-sasec]').forEach(function(b){
    b.onclick=function(){cur=b.getAttribute('data-sasec');paint()};
   });
  }
  /* যোগ হওয়া কার্ড → নতুন ফিচার section */
  NEW_SEL.forEach(function(sel){
   root.querySelectorAll(sel).forEach(function(card){
    if(card.parentNode!==nSec)nSec.appendChild(card);
   });
  });
  /* ভাইভা কার্ড → ভাইভা section */
  VIVA_SEL.forEach(function(sel){
   root.querySelectorAll(sel).forEach(function(card){
    if(card.parentNode!==vSec)vSec.appendChild(card);
   });
  });
  /* বাকি সব (আসল shell: .sa-top/.sa-wrap) → Self Assessment section */
  Array.prototype.slice.call(root.children).forEach(function(ch){
   if(ch!==bar&&ch!==nSec&&ch!==vSec&&ch!==sSec)sSec.appendChild(ch);
  });
  paint();
 }finally{applying=false}
}
setInterval(apply,400);setTimeout(apply,150);
try{
 var r=el('saRoot');
 if(r&&window.MutationObserver)new MutationObserver(function(){apply()}).observe(r,{childList:true,subtree:false});
}catch(e){}
window.SASections={show:function(w){cur=(w==='new'||w==='viva')?w:'sa';apply()},apply:apply};
})();
