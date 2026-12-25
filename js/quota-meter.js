/* Admin Firestore meter (estimate, this browser): reads/writes/deletes
   vs free limits 50k/20k/20k. Exact total only in Firebase console. */
(function(){try{
 var KEY='turingFsMeter';
 function today(){return new Date(Date.now()+6*3600e3).toISOString().slice(0,10)}
 function load(){try{var o=JSON.parse(localStorage.getItem(KEY)||'{}');if(o.d!==today())o={d:today(),r:0,w:0,x:0};return o}catch(e){return{d:today(),r:0,w:0,x:0}}}
 function bump(u,m){if(!u||String(u).indexOf('firestore.googleapis.com')<0)return;var o=load();
  m=(m||'GET').toUpperCase();if(m==='DELETE')o.x++;else if(m==='GET')o.r++;else o.w++;
  try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}render()}
 var of=window.fetch;if(of&&!window.__rmHook){window.__rmHook=1;window.fetch=function(a,b){bump(a&&(a.url||a),(b&&b.method)||(a&&a.method));return of.apply(this,arguments)}}
 function line(label,n,lim){var p=Math.min(100,Math.round(n/lim*100));return label+' '+n.toLocaleString()+'/'+lim.toLocaleString()+' ('+p+'%)'+(p>=90?' 🔴':p>=70?' 🟠':'')}
 function render(){var host=document.querySelector('.apov');if(!host)return;var el=document.getElementById('readMeter');
  if(!el){el=document.createElement('div');el.id='readMeter';el.style.cssText='margin:8px;padding:10px;border-radius:10px;background:#10162e;color:#e8ecff;font-size:14px;line-height:1.7';host.insertBefore(el,host.firstChild)}
  var o=load();
  el.textContent='📊 Firestore (আনুমানিক, এই browser) · '+line('Read',o.r,50000)+' · '+line('Write',o.w,20000)+' · '+line('Delete',o.x,20000)+' · Reset দুপুর ~২টা (ঢাকা) · Exact হিসাব Firebase console-এ';}
 setInterval(render,3000);
}catch(e){}})();
