(function(){
'use strict';
var B=null,loading=false,cur=-1,q='',root,KD='itqa_explorer_done',done={};
try{done=JSON.parse(localStorage.getItem(KD))||{}}catch(e){}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function bn(n){return String(n).replace(/\d/g,function(d){return '০১২৩৪৫৬৭৮৯'[d]})}
var css='#sxp{position:fixed;inset:0;z-index:2147483000;overflow:auto;line-height:1.7;padding-bottom:env(safe-area-inset-bottom)}#sxp[hidden]{display:none}#sxp .bar{position:sticky;top:0;background:inherit;border-bottom:1px solid #8884;padding:8px 14px;display:flex;gap:8px;z-index:2}#sxp button,#sxp input{font:inherit;color:inherit;background:transparent;border:1px solid #8886;border-radius:8px;padding:6px 12px}#sxp input{flex:1;min-width:0}#sxp .pg{max-width:760px;margin:auto;padding:16px}#sxp h1,#sxp h2,#sxp h3{line-height:1.35}#sxp h2{border-bottom:3px solid var(--acc,#2563eb);padding-bottom:6px}#sxp h3{margin-top:30px;color:var(--acc,#2563eb)}#sxp .toc button{display:flex;justify-content:space-between;width:100%;text-align:left;margin:6px 0}#sxp details{border-bottom:1px solid #8884;padding:8px 0}#sxp summary{cursor:pointer;font-weight:600}#sxp .a{padding:8px 0 8px 12px;border-left:3px solid var(--acc,#2563eb);overflow-x:auto}#sxp table{border-collapse:collapse}#sxp td,#sxp th{border:1px solid #8886;padding:4px 8px;vertical-align:top}#sxp pre{white-space:pre-wrap}';
function topics(s,i){return s.t.map(function(t,j){
 if(q&&(s.h+' '+t.t).toLowerCase().indexOf(q)<0)return '';
 var id=i+'.'+j,h='<h3 id="sx'+i+'-'+j+'">'+bn(i+1)+'.'+bn(j+1)+' '+esc(t.t)+'</h3><label><input type="checkbox" data-d="'+id+'"'+(done[id]?' checked':'')+'> পড়া শেষ</label>';
 if(t.k.length)h+='<p><b>মূল কথা</b></p><ul>'+t.k.map(function(k){return '<li>'+esc(k)+'</li>'}).join('')+'</ul>';
 if(t.w.length)h+='<p><b>রিটেন প্রশ্নোত্তর ('+bn(t.w.length)+'টি)</b></p>'+t.w.map(function(w,n){return '<details data-w="'+id+'.'+n+'"><summary>'+esc(w[0])+'</summary><div class="a"></div></details>'}).join('');
 if(t.m.length)h+='<p><b>এমসিকিউ</b></p>'+t.m.map(function(m){return '<details><summary>'+esc(m[0])+'</summary><ol type="A">'+m[1].map(function(o){return '<li>'+esc(o)+'</li>'}).join('')+'</ol><div class="a"><b>উত্তর: '+'ABCDEF'[m[2]]+'. '+esc(m[1][m[2]])+'</b><br>'+esc(m[3])+'</div></details>'}).join('');
 if(!t.w.length&&!t.m.length)h+='<p>এই টপিকের কোনো প্রশ্ন ডেটা ফাইলে পাওয়া যায়নি।</p>';
 return h}).join('')}
function render(){
 var p=root.querySelector('.pg'),h='';
 if(q){B.forEach(function(s,i){var x=topics(s,i);if(x)h+='<h2>'+esc(s.h)+'</h2>'+x});h=h||'<p>কিছু পাওয়া যায়নি। অন্য শব্দ দিয়ে খোঁজো।</p>'}
 else if(cur<0)h='<h1>সিলেবাস এক্সপ্লোরার</h1><p>ব্যাংক ও আইটি চাকরির প্রস্তুতি বই</p><h2>সূচিপত্র</h2><div class="toc">'+B.map(function(s,i){var d=s.t.filter(function(t,j){return done[i+'.'+j]}).length;return '<button data-c="'+i+'"><span>'+bn(i+1)+'. '+esc(s.h)+'</span><span>'+bn(d)+'/'+bn(s.t.length)+'</span></button>'}).join('')+'</div>';
 else{var s=B[cur];h='<h2>অধ্যায় '+bn(cur+1)+': '+esc(s.h)+'</h2><ul>'+s.t.map(function(t,j){return '<li><a href="#" data-j="'+j+'" style="color:inherit">'+esc(t.t)+'</a></li>'}).join('')+'</ul>'+topics(s,cur)+'<p style="display:flex;justify-content:space-between;margin-top:30px">'+(cur?'<button data-c="'+(cur-1)+'">আগের অধ্যায়</button>':'<span></span>')+(cur<B.length-1?'<button data-c="'+(cur+1)+'">পরের অধ্যায়</button>':'')+'</p>'}
 p.innerHTML=h}
function open(){
 if(!B){if(loading)return;loading=true;/* Private: login-এর পর Firebase থেকে */if(!window.ITQA_DATA_LOADER){loading=false;alert('আগে login করো।');return}window.ITQA_DATA_LOADER('syllabus-explorer.json').then(function(t){loading=false;if(!t)throw 0;B=JSON.parse(t);open()}).catch(function(){loading=false;alert('ডেটা আসেনি। login দেখো; admin-কে syllabus-explorer.json Firebase-এ তুলতে হবে।')});return}
 if(!root){var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  root=document.createElement('div');root.id='sxp';root.innerHTML='<div class="bar"><button data-c="-1">সূচিপত্র</button><input type="search" placeholder="টপিক খুঁজুন"><button data-x>বন্ধ</button></div><div class="pg"></div>';document.body.appendChild(root);
  root.addEventListener('click',function(e){var t=e.target.closest('[data-c],[data-x],[data-j]');if(!t)return;
   if(t.hasAttribute('data-x')){root.hidden=true;return}
   if(t.dataset.j!==undefined){e.preventDefault();document.getElementById('sx'+cur+'-'+t.dataset.j).scrollIntoView();window.requestAnimationFrame(function(){root.scrollTop-=60});return}
   cur=+t.dataset.c;q='';root.querySelector('input[type=search]').value='';render();root.scrollTop=0});
  root.addEventListener('toggle',function(e){var d=e.target,k=d.dataset&&d.dataset.w;if(!k||!d.open)return;var a=k.split('.'),x=d.querySelector('.a');if(!x.innerHTML)x.innerHTML=B[a[0]].t[a[1]].w[a[2]][1]},true);
  root.addEventListener('input',function(e){if(e.target.type==='search'){q=e.target.value.trim().toLowerCase();render()}});
  root.addEventListener('change',function(e){var d=e.target.dataset.d;if(!d)return;if(e.target.checked)done[d]=1;else delete done[d];try{localStorage.setItem(KD,JSON.stringify(done))}catch(x){}})}
 var cs=getComputedStyle(document.body),bg=cs.backgroundColor;
 root.style.background=/rgba\(.*, 0\)|transparent/.test(bg)?'Canvas':bg;root.style.color=cs.color;root.style.fontFamily=cs.fontFamily;
 root.hidden=false;render()}
window.SylExplorer={open:open};
document.addEventListener('click',function(e){
 if(!e.target.closest||!e.target.closest('[data-go="explorer"]'))return;
 e.preventDefault();e.stopPropagation();var sc=document.getElementById('scrim');if(sc)sc.click();open()},true);
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&root)root.hidden=true});
})()
