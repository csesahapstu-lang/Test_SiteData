/* সিলেবাস এক্সপ্লোরার ভিউয়ার। window.SylExplorer আগে থেকে থাকলে কিছু করে না। */
(function(){
 'use strict';
 if(window.SylExplorer)return;
 var root,box,data,prevOverflow='';
 function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
 function btn(cls,text,fn){var b=el('button',cls,text);b.type='button';b.onclick=fn;return b}
 function build(){
  var st=el('style');
  st.textContent='#sxRoot{position:fixed;inset:0;z-index:92;overflow:auto;background:var(--bg,#fff);color:var(--fg,#111);padding:env(safe-area-inset-top,0px) 12px 80px}#sxRoot *{box-sizing:border-box}.sx-in{max-width:860px;margin:0 auto}.sx-top{display:flex;justify-content:space-between;align-items:center;padding:10px 0}.sx-b{display:block;width:100%;text-align:left;margin:6px 0;padding:11px 12px;border:1px solid rgba(128,128,128,.35);border-radius:10px;background:transparent;color:inherit;font:inherit;cursor:pointer}.sx-s{display:inline-block;width:auto;margin-right:6px}.sx-on{border-color:#6366f1;background:rgba(99,102,241,.15)}.sx-ok{border-color:#16a34a;background:rgba(22,163,74,.15)}.sx-no{border-color:#dc2626;background:rgba(220,38,38,.15)}#sxRoot details{border:1px solid rgba(128,128,128,.35);border-radius:10px;padding:10px 12px;margin:8px 0;overflow-wrap:anywhere}#sxRoot summary{cursor:pointer;font-weight:600}#sxRoot .tw,#sxRoot pre{overflow-x:auto}';
  document.head.appendChild(st);
  root=el('div');root.id='sxRoot';root.hidden=true;
  var inn=el('div','sx-in'),top=el('div','sx-top'),x=btn('sx-b sx-s','×',close);
  x.setAttribute('aria-label','close');
  top.appendChild(el('strong',null,'🧭 সিলেবাস এক্সপ্লোরার'));top.appendChild(x);
  box=el('div');inn.appendChild(top);inn.appendChild(box);root.appendChild(inn);document.body.appendChild(root);
 }
 function clear(){box.innerHTML='';root.scrollTop=0}
 function home(){
  clear();
  data.forEach(function(s){box.appendChild(btn('sx-b',s.h+' ('+s.t.length+')',function(){subject(s)}))});
 }
 function subject(s){
  clear();
  box.appendChild(btn('sx-b sx-s','‹ সব বিষয়',home));
  box.appendChild(el('h3',null,s.h));
  s.t.forEach(function(t){box.appendChild(btn('sx-b',t.t,function(){topic(s,t)}))});
 }
 function topic(s,t){
  clear();
  box.appendChild(btn('sx-b sx-s','‹ '+s.h,function(){subject(s)}));
  box.appendChild(el('h3',null,t.t));
  var bar=el('div'),list=el('div');
  var tabs=[['w','Written',t.w||[]],['m','MCQ',t.m||[]],['k','মূল পয়েন্ট',t.k||[]]].filter(function(a){return a[2].length});
  tabs.forEach(function(a){
   var b=btn('sx-b sx-s',a[1]+' ('+a[2].length+')',function(){
    Array.prototype.forEach.call(bar.children,function(c){c.classList.toggle('sx-on',c===b)});
    show(list,a[0],a[2]);
   });
   bar.appendChild(b);
  });
  box.appendChild(bar);box.appendChild(list);
  if(bar.firstChild)bar.firstChild.click();else list.textContent='এই টপিকে এখনো কিছু নেই।';
 }
 function show(list,type,items){
  list.innerHTML='';
  items.forEach(function(it,i){
   var d;
   if(type==='k'){d=el('p',null,'• ');var sp=el('span');sp.innerHTML=it;d.appendChild(sp)}
   else if(type==='w'){
    d=el('details');d.appendChild(el('summary',null,(i+1)+'. '+it[0]));
    var a=el('div');a.innerHTML=it[1]||'উত্তর যোগ করা হয়নি।';d.appendChild(a);
   }else{
    d=el('div');d.appendChild(el('p',null,(i+1)+'. '+it[0]));
    var why=el('p');why.hidden=true;why.textContent=it[3]||'';
    var opts=it[1].map(function(o,k){
     var b=btn('sx-b',o,function(){
      opts[it[2]].classList.add('sx-ok');
      if(k!==it[2])b.classList.add('sx-no');
      why.hidden=false;
     });
     d.appendChild(b);return b;
    });
    d.appendChild(why);
   }
   list.appendChild(d);
  });
 }
 function load(){
  box.textContent='লোড হচ্ছে…';
  /* Private: data শুধু login-এর পর Firebase থেকে (data-source.js, encrypted cache) */
  if(!window.ITQA_DATA_LOADER){box.textContent='আগে login করো, তারপর সিলেবাস এক্সপ্লোরার খুলবে।';return}
  window.ITQA_DATA_LOADER('syllabus-explorer.json').then(function(t){
   if(!t)throw new Error('no-data');
   data=JSON.parse(t);
   if(!Array.isArray(data)||!data.length)throw new Error('empty');
   home();
  }).catch(function(){
   box.textContent='ডেটা আসেনি। login করা আছে কিনা দেখো; admin-কে admin-upload.html দিয়ে syllabus-explorer.json Firebase-এ তুলতে হবে।';
  });
 }
 function close(){if(!root||root.hidden)return;root.hidden=true;document.body.style.overflow=prevOverflow}
 function open(){
  if(!root)build();
  if(root.hidden){prevOverflow=document.body.style.overflow;root.hidden=false;document.body.style.overflow='hidden'}
  if(!data)load();
 }
 document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
 window.SylExplorer={open:open,close:close};
})();
