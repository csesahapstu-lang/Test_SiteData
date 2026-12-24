(function(){if(window.__logoGuard208)return;window.__logoGuard208=1;
var V='?v=2026.12.25z208',LOGO='logo.svg'+V;
var st=document.createElement('style');st.id='logoGuard208Style';
st.textContent=[
 'img.applogo{content:url('+LOGO+')!important}',
 '#appRail img,#appRail .rail-brand img,.rail-brand img{content:url('+LOGO+')!important;object-fit:cover!important}',
 '#appRail .rail-brand{background-image:url('+LOGO+')!important;background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important;color:transparent!important}',
 '#appRail .rail-brand::before,#appRail .rail-brand::after{content:url('+LOGO+')!important}',
 'header img.applogo,header .brand img,.brand img{content:url('+LOGO+')!important}'
].join('\n');
document.head.appendChild(st);
function isNew(el){var src=el.getAttribute&&el.getAttribute('src')||'';return /logo\.svg|connect-logo-animated\.svg|favicon\.svg/.test(src)}
function fixImg(el){el.src=LOGO;try{el.style.setProperty('content','url('+LOGO+')','important')}catch(e){}
 el.alt='Turing IT Job Solution';el.dataset.newlogo=1}
function checkRule(r,extra){
 if(!r.selectorText||!r.style)return;
 var sel=r.selectorText;
 if(/avatar|profile|photo|user-?pic|thumb/i.test(sel))return;
 if(!/logo|brand|rail|applogo|header|h1|tsp|splash|auth/i.test(sel))return;
 var c=(r.style.content||'')+(r.style.backgroundImage||'')+(r.style.background||'');
 if(/data:image|logo-anim|golden|brain/i.test(c)&&!/logo\.svg/.test(c)){
  extra.push(sel+'{content:url('+LOGO+')!important;background-image:url('+LOGO+')!important;background-size:cover!important;background-position:center!important}')}
}
function auditCss(){
 var extra=[];
 try{for(var i=0;i<document.styleSheets.length;i++){var sh=document.styleSheets[i],rules;
  try{rules=sh.cssRules}catch(e){continue}
  if(!rules)continue;
  for(var j=0;j<rules.length;j++){var r=rules[j];
   if(r.cssRules){for(var k=0;k<r.cssRules.length;k++)checkRule(r.cssRules[k],extra);continue}
   checkRule(r,extra)}}}catch(e){}
 if(extra.length){var s2=document.createElement('style');
  s2.textContent=extra.join('\n');document.head.appendChild(s2)}
}

function authImg(el){
 if(el.tagName!=='IMG'||el.dataset.newlogo||el.dataset.anim||isNew(el))return false;
 var src=el.getAttribute('src')||'',alt=el.alt||'',cls=(el.className||'')+' '+(el.id||'');
 if(/avatar|profile|photo|user-?pic/i.test(cls+' '+alt))return false;
 var embedded=/^data:image\//i.test(src)||/brain|golden|turing[-_ ]?icon|logo/i.test(src);
 if(!embedded&&!/turing|logo/i.test(alt+' '+cls))return false;
 var n=el;
 for(var i=0;i<7&&n;i++){n=n.parentElement;if(!n)break;
  var tag=(n.tagName||'')+' '+(n.className||'')+' '+(n.id||'');
  if(/auth|login|signup|sign-up|forgot|register/i.test(tag))return true;
  var t=n.textContent||'';
  if(t.length<800&&/(লগইন|নতুন অ্যাকাউন্ট|পাসওয়ার্ড ভুলে|অ্যাকাউন্ট খুলুন)/.test(t))return true;}
 return false}
function fixAuth(el){var A='connect-logo-animated.svg'+V;el.dataset.newlogo=1;el.dataset.anim=1;el.src=A;
 try{el.style.setProperty('content','url('+A+')','important')}catch(e){}
 el.style.width='min(200px,55vw)';el.style.height='auto';el.style.aspectRatio='1/1';
 el.style.display='block';el.style.margin='0 auto 14px';el.style.borderRadius='24px';
 el.alt='Turing IT Job Solution'}
function scan(){
 document.querySelectorAll('img').forEach(function(el){if(authImg(el))fixAuth(el)});
 document.querySelectorAll('img.applogo,img[class*="logo" i],img[id*="logo" i],#appRail img,.rail-brand img,header img').forEach(function(el){
  if(el.id==='agLogo'||el.dataset.anim||el.classList.contains('tsplogo'))return;
  if(/avatar|profile|photo/i.test((el.className||'')+(el.id||'')))return;
  if(!isNew(el)||!/logo\.svg/.test(el.style.content||''))fixImg(el)});
 document.querySelectorAll('#appRail .rail-brand,.rail-brand').forEach(function(el){
  try{el.style.setProperty('background-image','url('+LOGO+')','important');
  el.style.setProperty('background-size','cover','important');
  el.style.setProperty('background-position','center','important');
  el.style.setProperty('color','transparent','important')}catch(e){}});
 document.querySelectorAll('canvas.turing-anim,canvas[class*="logo" i]').forEach(function(c){
  if(c.dataset.newlogo)return;c.dataset.newlogo=1;
  var i=document.createElement('img');i.className=c.className;i.id=c.id;
  i.style.cssText=c.style.cssText||'';fixImg(i);
  if(c.replaceWith)c.replaceWith(i)});
}
scan();auditCss();
new MutationObserver(function(){scan()}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src','class','style']});
setInterval(function(){scan();auditCss()},3000);
})();
