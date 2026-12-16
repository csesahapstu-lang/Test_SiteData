/* Data guard (test): প্রশ্ন copy/select বন্ধ, right-click বন্ধ + সতর্কবার্তা,
   devtools খুললে সতর্কবার্তা। Input/textarea/blog/guide-এ copy চলবে।
   Watermark নেই (owner request 2026-12-16)। */
(function(){'use strict';
var el=document.getElementById('turingWatermark');if(el)el.remove();
var QSEL='#lg,#mcqList,#sp-daily,#sp-wrong,.qcard,.mcq-card,.flashcard,.sa-question,.viva-question';
var style=document.createElement('style');
style.textContent=QSEL+'{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}'+
 'input,textarea,select,[contenteditable="true"]{-webkit-user-select:text;user-select:text}';
document.head.appendChild(style);
var lastWarn=0;
function warn(msg){
  var now=Date.now();if(now-lastWarn<4000)return;lastWarn=now;
  var t=document.createElement('div');t.textContent=msg;
  t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483000;background:#111827;color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:90vw;text-align:center';
  document.body.appendChild(t);setTimeout(function(){t.remove()},3200);
}
function exempt(e){
  var t=e.target;
  return !!(t.closest&&t.closest('input,textarea,select,[contenteditable="true"],#sp-blog,.blog-post,#guideRoot,.gd-sec'));
}
function inQuestion(e){return !!(e.target.closest&&e.target.closest(QSEL))}
['copy','cut','selectstart','dragstart'].forEach(function(ev){
  document.addEventListener(ev,function(e){
    if(exempt(e)||!inQuestion(e))return;
    e.preventDefault();warn('🛡 প্রশ্ন copy করা বন্ধ আছে। পড়ে শিখুন, copy নয়।');
  },true);
});
document.addEventListener('contextmenu',function(e){
  if(exempt(e))return;
  e.preventDefault();warn('🛡 এখানে right-click বন্ধ আছে।');
},true);
document.addEventListener('keydown',function(e){
  var k=(e.key||'').toLowerCase();
  var dev=(k==='f12')||((e.ctrlKey||e.metaKey)&&e.shiftKey&&['i','j','c'].indexOf(k)>-1)||((e.ctrlKey||e.metaKey)&&k==='u');
  if(dev){e.preventDefault();warn('🛡 Developer tools দিয়ে প্রশ্ন নেওয়া যাবে না।');return}
  if((e.ctrlKey||e.metaKey)&&k==='c'&&!exempt(e)&&inQuestion(e)){e.preventDefault();warn('🛡 প্রশ্ন copy করা বন্ধ আছে।')}
},true);
/* আকার দেখে devtools আন্দাজ বাদ: browser sidebar/split-screen-এ আসল user-কেও ভুল warning দিত। */
window.addEventListener('turing-abnormal-download',function(){
  warn('একই প্রশ্ন বারবার download হচ্ছে। পড়া cache থেকে চলবে, চিন্তা নেই।');
});
window.TuringDataGuard={warn:warn};
})();
