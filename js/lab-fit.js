/* Algorithm Lab: whole process on one screen, side by side, with zoom */
(function(){
var css='\
#fitbar{display:flex;gap:6px;justify-content:flex-end;align-items:center;padding:4px 8px;height:40px;position:sticky;top:0;z-index:20;background:var(--ink)}\
#fitbar button{min-height:32px;padding:2px 12px;font-size:14px}\
#fitbar span{margin-right:auto;font-size:13px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\
html.fit body{overflow:auto}\
html.fit .wrap{display:grid;grid-template-columns:540px 420px minmax(0,1fr);gap:0 12px;align-content:start;max-width:none;padding:0 10px 8px;margin:0 auto}\
html.fit h1,html.fit .sub,html.fit .kb{display:none}\
html.fit #categories,html.fit #tabs{grid-column:1/-1}\
html.fit #tabs{flex-wrap:wrap;overflow:visible;padding:0}\
html.fit #left{grid-column:1;min-width:0;align-self:start;padding-top:8px}\
html.fit #left>.card{margin:0 0 10px;padding:12px}\
html.fit #mid{grid-column:2;min-width:0;align-self:start;padding-top:8px}\
html.fit #mid>.card{margin:0 0 10px;padding:12px}\
html.fit #ctrl .cnt{margin-top:0}\
#ctrl{display:none}\
html.fit #ctrl{display:block}\
html.fit #side{grid-column:3;min-width:0;columns:310px;column-gap:12px;padding-top:8px}\
html.fit #side>.card{margin:0 0 10px;padding:12px;break-inside:avoid}\
html.fit #mq,html.fit #qz{break-inside:avoid}\
html.fit #info p{margin-bottom:8px}\
html.fit .cw-cols{display:block}\
html.fit .cw-box{margin-bottom:8px;break-inside:avoid}\
html.noinfo #info{display:none}\
#stage.g,#stage.hs{height:auto;min-height:0;overflow:visible}\
html.fit.short #stage.g svg{height:200px;width:100%}\
html.fit.short #stage:not(.net):not(.ex):not(.g):not(.hs){height:160px}\
html.fit.short{--bh:120px}\
html.fit.short #meter,html.fit.short .leg,html.fit.short #err:empty{display:none}\
html.fit.short #err{min-height:0}\
html.fit.short #note{margin:6px 0;min-height:40px}\
html.fit.short #tabs,html.fit.short #categories{margin:0 0 3px}';
function run(){
 var D=document,R=D.documentElement,W=D.querySelector('.wrap'),stage=D.getElementById('stage');
 if(!W||!stage)return;
 var anim=stage.closest('.card');anim.id='anim';
 /* three parallel columns: left = graph + video save under it, mid = pseudocode + controls, side = complexity */
 var left=D.createElement('div');left.id='left';W.insertBefore(left,anim);left.appendChild(anim);
 function placeVid(){var v=D.getElementById('vidcard');if(v&&v.parentNode!==left)left.appendChild(v);return !!v}
 if(!placeVid()){var vo=new MutationObserver(function(){if(placeVid())vo.disconnect()});vo.observe(W,{childList:true})}
 var side=D.createElement('div');side.id='side';W.appendChild(side);
 var mid=D.createElement('div');mid.id='mid';W.insertBefore(mid,side);
 var $=function(id){return D.getElementById(id)},pc=$('pcard'),mq=$('mq'),note=$('note');
 if(pc)mid.appendChild(pc);
 var ctrl=D.createElement('div');ctrl.className='card';ctrl.id='ctrl';mid.appendChild(ctrl);
 ['info','race','qz'].forEach(function(id){if($(id))side.appendChild($(id))});
 /* counters, slider, play buttons and legend: beside the animation in one-screen view, under it in scroll view */
 var tools=[$('cnt'),$('meter'),$('scrub'),$('rst').parentNode,$('leg'),anim.querySelector('.kb')];
 function place(a){
  tools.forEach(function(e){if(e&&e.parentNode!==(a?ctrl:anim))(a?ctrl:anim).appendChild(e)});
  if(mq){if(a){if(mq.parentNode!==side)side.insertBefore(mq,side.firstChild)}else if(mq.parentNode!==W)W.insertBefore(mq,$('categories'))}
 }
 var bar=D.createElement('div');bar.id='fitbar';D.body.insertBefore(bar,W);
 var hint=D.createElement('span');bar.appendChild(hint);
 function mk(t,label,fn){var b=D.createElement('button');b.type='button';b.textContent=t;b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;bar.appendChild(b);return b}
 var on=true,info=innerHeight>=520,zoom=1,scale=1,width=0,t=0;
 function active(){return on&&(innerWidth>=900||innerWidth>innerHeight)}
 function apply(){W.style.zoom=scale*zoom;pct.textContent=Math.round(scale*zoom*100)+'%'}
 function fit(){
  var a=active();R.classList.toggle('fit',a);place(a);
  R.classList.toggle('short',a&&innerHeight<520);R.classList.toggle('noinfo',a&&!info);
  book.hidden=!a;book.textContent=info?'📖 বিবরণ লুকাও':'📖 বিবরণ';
  hint.textContent=on&&!a?'📱 ফোন আড়াআড়ি করলে সব এক স্ক্রিনে দেখা যাবে':'';
  [minus,pct,plus].forEach(function(b){b.hidden=!a});
  mode.textContent=on?'↕ স্ক্রল ভিউ':'▦ এক স্ক্রিন';
  if(!a){W.style.zoom='';W.style.width='';return}
  var vw=D.documentElement.clientWidth,vh=innerHeight-bar.offsetHeight,best=0,w,s;
  W.style.zoom=1;
  for(w=info?1300:980;w<=3600;w+=110){W.style.width=w+'px';s=Math.min(vw/w,(vh-8)/W.offsetHeight*.98,1.6);if(s>best){best=s;width=w}}
  W.style.width=width+'px';scale=Math.floor(best*1000)/1000;apply();
 }
 function later(){clearTimeout(t);t=setTimeout(fit,80)}
 function zoomBy(k){zoom=Math.min(3,Math.max(.5,zoom*k));apply()}
 var minus=mk('−','জুম আউট',function(){zoomBy(1/1.2)});
 var pct=mk('100%','স্ক্রিনে ফিট করো',function(){zoom=1;fit()});
 var plus=mk('+','জুম ইন',function(){zoomBy(1.2)});
 var book=mk('','বিবরণ দেখাও বা লুকাও',function(){info=!info;zoom=1;fit()});
 var mode=mk('','ভিউ বদলাও',function(){on=!on;zoom=1;fit();scrollTo(0,0)});
 var app=false;try{app=!!parent.AndroidApp}catch(e){}
 if(D.fullscreenEnabled&&!app)mk('⛶','ফুল স্ক্রিন',function(){D.fullscreenElement?D.exitFullscreen():R.requestFullscreen()});
 addEventListener('resize',later);
 /* new topic, question or extra panel: fit again */
 new MutationObserver(later).observe(D.getElementById('tabs'),{childList:true});
 W.addEventListener('click',function(e){if(e.target.closest('button'))later()});
 addEventListener('message',later);
 /* a step that grows taller than the screen shrinks the view; it never bounces back mid-animation */
 if(window.ResizeObserver)new ResizeObserver(function(){
  if(active()&&W.offsetHeight*scale>innerHeight-bar.offsetHeight+4)later()}).observe(W);
 D.addEventListener('keydown',function(e){if(e.target.tagName==='INPUT')return;
  if(e.key==='+'||e.key==='=')zoomBy(1.2);else if(e.key==='-')zoomBy(1/1.2);else if(e.key==='0'){zoom=1;fit()}});
 fit();if(D.fonts)D.fonts.ready.then(later);
}
window.LAB_FIT='<style>'+css+'</style><script>('+run+')()</'+'script>';
})();
