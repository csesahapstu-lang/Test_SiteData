// Website splash. Put turing-splash.html next to this file.
(function(){
  try{ if(sessionStorage.getItem('turingSplashZ224'))return; sessionStorage.setItem('turingSplashZ224','1'); }catch(e){}
  var f=document.createElement('iframe'), src=document.currentScript.src;
  f.src=new URL('turing-splash.html',src).href;
  f.title='Turing IT Job Solution';
  f.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:#020b17;transition:opacity .4s';
  function close(){ var o=document.getElementById('tsp'); if(o)o.style.display=''; f.style.opacity=0; setTimeout(function(){f.remove()},400); removeEventListener('message',onMsg); }
  function onMsg(e){ if(e.source===f.contentWindow && e.data==='turing-splash-done')close(); }
  addEventListener('message',onMsg);
  setTimeout(close,7000); // safety: never block the site
  document.body.appendChild(f);
  // Old #tsp splash is parsed after this script with the same max z-index, so it painted over this iframe. Remove it as soon as it appears.
  function killOld(){ var o=document.getElementById('tsp'); if(o){o.style.display='none'; return true;} return false; }
  if(!killOld()){ var mo=new MutationObserver(function(){ if(killOld())mo.disconnect(); }); mo.observe(document.documentElement,{childList:true,subtree:true}); setTimeout(function(){mo.disconnect();killOld();},3000); }
})();
