/* ===== Firebase কনফিগ =====
   আপাতত Firebase save / login / cloud sync বন্ধ রাখা হয়েছে।
   apiKey খালি থাকলে লগইন সিস্টেম বন্ধ থাকে এবং অ্যাপ localStorage দিয়েই চলে।
   পরে আবার চালু করতে চাইলে আগের apiKey বসালেই হবে। */
window.ITQA_FIREBASE={apiKey:"",authDomain:"titjobsolution.firebaseapp.com",projectId:"titjobsolution",storageBucket:"titjobsolution.firebasestorage.app",messagingSenderId:"698879588445",appId:"1:698879588445:web:230a3a2a1f315fb181f5b4"};
window.ITQA_ADMINS=['ssaha917@gmail.com'];

/* লগইন অপশন আপাতত পুরোপুরি লুকিয়ে রাখা */
document.addEventListener('DOMContentLoaded',function(){
  var gate=document.getElementById('authGate');
  if(gate) gate.remove();
  document.querySelectorAll('[data-go="account"]').forEach(function(el){ el.style.display='none'; });
  var row=document.getElementById('acctRow');
  if(row) row.hidden=true;
});
