/* Turing chunk gate — Vercel serverless (test, এখনো চালু নয়)
   কাজ: login করা user-এর Firebase ID token যাচাই করে, per-user rate limit
   মেনে, Firestore থেকে একটা content doc/part এনে দেয়। Client সরাসরি
   Firestore পড়তে পারবে না — তবে সেটা সত্যি হতে Firestore rules-এ
   content read বন্ধ করতে হবে (admin/server ছাড়া)।
   Vercel Environment Variables লাগবে (কোডে/চ্যাটে key নয়):
   - FIREBASE_SERVICE_ACCOUNT : service account JSON পুরোটা
   - FIREBASE_API_KEY         : web apiKey (firebase-config.js-এরটা)
   - FIREBASE_PROJECT_ID      : turing-83b2b (না দিলে এটাই ধরা হবে) */
import crypto from 'crypto';

const PROJECT = process.env.FIREBASE_PROJECT_ID || 'turing-83b2b';
const FILES = ['questions_json','questions-py_json','questions-cm_json','mcqs_json','flashcards_json'];
let hits = {}; // uid -> [timestamps] (instance-ভিত্তিক, best-effort)
let accessToken = '', accessExp = 0;

function b64url(x){return Buffer.from(x).toString('base64url')}
async function serviceToken(){
  if(accessToken && Date.now()<accessExp-60000) return accessToken;
  const sa=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT||'{}');
  if(!sa.client_email||!sa.private_key) throw new Error('FIREBASE_SERVICE_ACCOUNT বসানো হয়নি');
  const now=Math.floor(Date.now()/1000);
  const head=b64url(JSON.stringify({alg:'RS256',typ:'JWT'}));
  const body=b64url(JSON.stringify({iss:sa.client_email,sub:sa.client_email,
    aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600,
    scope:'https://www.googleapis.com/auth/datastore'}));
  const sig=crypto.createSign('RSA-SHA256').update(head+'.'+body).sign(sa.private_key,'base64url');
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',
    headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:head+'.'+body+'.'+sig})});
  if(!r.ok) throw new Error('service token '+r.status);
  const j=await r.json(); accessToken=j.access_token; accessExp=Date.now()+(j.expires_in||3600)*1000;
  return accessToken;
}
async function verifyUser(idToken){
  if(!process.env.FIREBASE_API_KEY) throw new Error('FIREBASE_API_KEY বসানো হয়নি');
  const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+process.env.FIREBASE_API_KEY,
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken})});
  if(!r.ok) return null;
  const j=await r.json(); const u=(j.users||[])[0];
  if(!u||!u.emailVerified) return null;
  return u.localId;
}
function decode(v){
  if(!v||typeof v!=='object') return null;
  if('stringValue' in v) return v.stringValue;
  if('integerValue' in v) return Number(v.integerValue);
  if('doubleValue' in v) return v.doubleValue;
  if('booleanValue' in v) return v.booleanValue;
  if('nullValue' in v) return null;
  if('arrayValue' in v) return (v.arrayValue.values||[]).map(decode);
  if('mapValue' in v){const o={};for(const k in (v.mapValue.fields||{}))o[k]=decode(v.mapValue.fields[k]);return o}
  return null;
}
export default async function handler(req,res){
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization');
  if(req.method==='OPTIONS') return res.status(204).end();
  if(req.method!=='POST') return res.status(405).json({error:'POST only'});
  try{
    const tok=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
    if(!tok) return res.status(401).json({error:'login token নেই'});
    const uid=await verifyUser(tok);
    if(!uid) return res.status(401).json({error:'login যাচাই হয়নি'});
    const now=Date.now();
    hits[uid]=(hits[uid]||[]).filter(t=>now-t<600000);
    if(hits[uid].length>=4000) return res.status(429) /* স্বাভাবিক প্রথম load-এই শত শত part; 180 হলে আসল user আটকাত */.json({error:'অস্বাভাবিক download — ১০ মিনিট পরে আবার'});
    hits[uid].push(now);
    const body=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
    const parts=String(body.path||'').split('/');
    // content/{file} অথবা content/{file}/parts/{gid} ছাড়া কিছু নয়
    if(parts[0]!=='content'||!FILES.includes(parts[1])||
       !(parts.length===2||(parts.length===4&&parts[2]==='parts'&&/^[A-Za-z0-9_-]{1,80}$/.test(parts[3]))))
      return res.status(400).json({error:'ভুল path'});
    const at=await serviceToken();
    const url='https://firestore.googleapis.com/v1/projects/'+PROJECT+'/databases/(default)/documents/'+parts.map(encodeURIComponent).join('/');
    const r=await fetch(url,{headers:{Authorization:'Bearer '+at}});
    if(r.status===404) return res.status(200).json({data:null});
    if(!r.ok) return res.status(502).json({error:'Firestore '+r.status});
    const doc=await r.json(); const data={};
    for(const k in (doc.fields||{})) data[k]=decode(doc.fields[k]);
    return res.status(200).json({data});
  }catch(e){ return res.status(500).json({error:String(e.message||e)}) }
}
