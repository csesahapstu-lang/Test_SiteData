/* ===== ডেটা সোর্স + Firebase কনফিগ =====
   ITQA_DATA_SOURCE বদলালেই পুরো সাইটের ডেটা সোর্স বদলে যাবে:
   - 'github'   : এখনকার মতোই। Login বন্ধ, JSON GitHub থেকে আসে,
                  সব save শুধু localStorage-এ।
   - 'firebase' : Login চালু। JSON তোমার নিজের Firebase (Firestore)
                  থেকে আসে, login ছাড়া কেউ প্রশ্ন পাবে না।
                  (আগে admin-upload.html দিয়ে JSON Firestore-এ
                  তুলতে হবে, আর firestore.rules publish করতে হবে।) */
window.ITQA_DATA_SOURCE = 'firebase';

/* তোমার নিজের Firebase project (turing-83b2b)।
   এই config গোপন নয়, site-এর code-এই থাকে; আসল সুরক্ষা
   firestore.rules দিয়ে হয়। */
var ITQA_FIREBASE_FULL = {
  apiKey: "AIzaSyBARgdotD27hrFV20Iru79fq0YOoQPWN28",
  authDomain: "turing-83b2b.firebaseapp.com",
  projectId: "turing-83b2b",
  storageBucket: "turing-83b2b.firebasestorage.app",
  messagingSenderId: "618423845316",
  appId: "1:618423845316:web:b547fd0756500b35ef6491"
};

/* github মোডে apiKey খালি রাখা হয়, তাই auth-cloud-sync.js
   login-এর পর্দা সরিয়ে দেয় এবং Firebase একদমই চালু হয় না। */
window.ITQA_FIREBASE = (window.ITQA_DATA_SOURCE === 'firebase')
  ? ITQA_FIREBASE_FULL
  : Object.assign({}, ITQA_FIREBASE_FULL, { apiKey: "" });

/* অ্যাডমিন প্যানেল + Firestore-এ JSON লেখার অধিকার শুধু এই
   (যাচাই করা) ইমেইলের জন্য। এখানে তোমার নিজের admin email বসাও,
   আর firestore.rules-এও ঠিক একই email বসাতে হবে। */
window.ITQA_ADMINS = ['cse.saha.pstu@gmail.com'];

/* github মোডে login অপশন পুরোপুরি লুকিয়ে রাখা */
if (window.ITQA_DATA_SOURCE !== 'firebase') {
  document.addEventListener('DOMContentLoaded', function () {
    var gate = document.getElementById('authGate');
    if (gate) gate.remove();
    document.querySelectorAll('[data-go="account"]').forEach(function (el) { el.style.display = 'none'; });
    var row = document.getElementById('acctRow');
    if (row) row.hidden = true;
  });
}
