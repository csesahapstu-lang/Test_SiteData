/* Data guard (test): প্রশ্নের পর্দায় হালকা username watermark —
   screenshot ছড়ালে কার account থেকে এসেছে বোঝা যাবে।
   পড়ায় বাধা দেয় না: pointer-events none, খুব হালকা। */
(function(){'use strict';
 function name(){try{var p=JSON.parse(localStorage.getItem('turingProfile_v1')||'{}');return p.name||''}catch(e){return ''}}
 function draw(){
  var n=name(); if(!n){return}
  var el=document.getElementById('turingWatermark');
  if(!el){el=document.createElement('div');el.id='turingWatermark';document.body.appendChild(el)}
  var d=new Date(),ds=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
  el.textContent=(n+' · '+ds+' · TURING   ').repeat(24);
  el.setAttribute('aria-hidden','true');
  el.style.cssText='position:fixed;inset:-20%;z-index:2147483000;pointer-events:none;'
   +'display:flex;flex-wrap:wrap;align-content:space-around;justify-content:space-around;'
   +'transform:rotate(-24deg);font-size:15px;font-weight:600;letter-spacing:2px;'
   +'color:rgba(128,140,160,0.10);user-select:none;overflow:hidden;line-height:4.2';
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',draw);else draw();
 setInterval(draw,60000);
 window.TuringWatermark={refresh:draw};
})();
