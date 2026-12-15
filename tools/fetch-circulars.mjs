// সাম্প্রতিক সার্কুলার ও পরীক্ষা — auto fetch
// Source: board.akibh.dev/notices.json (public JSON feed; Teletalk Alljobs +
// Bangladesh Bank e-Recruitment-এর notice, প্রতিটা official link সহ।
// Terms: credit দিয়ে republish করা যায়, automated request hammer করা যাবে না —
// তাই দিনে মাত্র ২ বার চলে।)
// Output: repo root-এ circulars.json (শুধু headline/তারিখ/link — পুরো লেখা নয়)
// Firestore read/write: শূন্য।
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const FEED = 'https://board.akibh.dev/notices.json';
const OUT = new URL('../circulars.json', import.meta.url);
const MAX = 80;
const KEEP_PAST_DAYS = 14; // মেয়াদ শেষের ১৪ দিন পর্যন্ত greyed দেখাবে

const IT_RE = /\b(computer|programmer|programming|ict|software|system analyst|network|data entry|database|it officer|information technology|maintenance engineer|assistant director \(ict\)|senior officer \(it\))/i;

function typeOf(n) {
  const t = String(n.title || '').toLowerCase();
  if (/admit|প্রবেশপত্র/.test(t)) return 'admit';
  if (n.category === 'result' || /result|ফলাফল/.test(t)) return 'result';
  if (n.category === 'viva' || /viva/.test(t)) return 'viva';
  if (n.category === 'exam' || /exam|mcq test|written test|পরীক্ষা/.test(t)) return 'exam';
  if (n.category === 'job') return 'circular';
  return 'exam';
}
function cleanOrg(s) {
  return String(s || '').replace(/\s+/g, ' ').replace(/\s*\([A-Z0-9][A-Z0-9 ]{1,}\)\s*$/, '').trim().slice(0, 90);
}
function validDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }

const res = await fetch(FEED, {
  headers: { 'user-agent': 'TuringITJobSolution circulars fetch (2x/day; contact via app)' },
  signal: AbortSignal.timeout(30000),
});
if (!res.ok) throw new Error('feed HTTP ' + res.status);
const data = await res.json();
if (!data || !Array.isArray(data.notices) || !data.notices.length) throw new Error('feed empty/invalid');

const today = new Date(); today.setHours(0, 0, 0, 0);
const cutoff = new Date(today.getTime() - KEEP_PAST_DAYS * 86400000).toISOString().slice(0, 10);

const seen = new Set();
const items = [];
for (const n of data.notices) {
  const title = String(n.title || '').replace(/\s+/g, ' ').trim().slice(0, 180);
  const url = String(n.url || '').trim();
  if (title.length < 3 || !/^https?:\/\/[^\s]+$/.test(url)) continue;
  let date = validDate(n.deadline) ? n.deadline : (validDate(n.publishedAt) ? n.publishedAt : '');
  // feed-এ মাঝে মাঝে অবাস্তব দূরের তারিখ থাকে — তখন প্রকাশের তারিখই ধরা হয়
  const far = new Date(today.getTime() + 270 * 86400000).toISOString().slice(0, 10);
  if (date > far) date = validDate(n.publishedAt) ? n.publishedAt : '';
  if (!date || date < cutoff) continue;
  const key = (n.id || url + '|' + title).toLowerCase();
  if (seen.has(key)) continue;
  seen.add(key);
  const jobs = Array.isArray(n.jobTitles) ? n.jobTitles.slice(0, 6) : [];
  const hay = title + ' ' + jobs.join(' ') + ' ' + (n.organization || '');
  items.push({
    id: String(n.id || key).slice(0, 60),
    type: typeOf(n),
    title,
    org: cleanOrg(n.organization) || (n.sourceId === 'bb-erecruitment' ? 'Bangladesh Bank' : ''),
    date,
    publishedAt: validDate(n.publishedAt) ? n.publishedAt : '',
    link: url.replace(/^http:\/\//, 'https://'),
    vacancies: Number.isFinite(+n.vacancies) && +n.vacancies > 0 ? +n.vacancies : null,
    jobs,
    it: IT_RE.test(hay),
    source: n.sourceId === 'bb-erecruitment' ? 'Bangladesh Bank e-Recruitment' : 'Teletalk Alljobs',
  });
}
// আসন্ন deadline আগে, তারপর নতুন
items.sort((a, b) => {
  const ua = a.date >= today.toISOString().slice(0, 10), ub = b.date >= today.toISOString().slice(0, 10);
  if (ua !== ub) return ua ? -1 : 1;
  if (ua && a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (!ua && a.date !== b.date) return a.date > b.date ? -1 : 1;
  return (b.publishedAt || '') < (a.publishedAt || '') ? -1 : 1;
});

const out = {
  updatedAt: new Date().toISOString(),
  feedGeneratedAt: data.generatedAt || null,
  credit: 'তথ্যসূত্র: Teletalk Alljobs ও Bangladesh Bank e-Recruitment (board.akibh.dev-এর public feed থেকে সংগৃহীত)। আবেদনের আগে official notice-এ যাচাই করুন।',
  items: items.slice(0, MAX),
};
const text = JSON.stringify(out, null, 1) + '\n';
// updatedAt ছাড়া বদল না থাকলে file ছোঁয়া নয় (অকারণ commit এড়াতে)
if (existsSync(OUT)) {
  try {
    const old = JSON.parse(readFileSync(OUT, 'utf8'));
    if (JSON.stringify(old.items) === JSON.stringify(out.items)) {
      console.log('no change:', out.items.length, 'items');
      process.exit(0);
    }
  } catch {}
}
writeFileSync(OUT, text);
console.log('wrote circulars.json:', out.items.length, 'items,',
  out.items.filter(i => i.type === 'circular').length, 'circulars,',
  out.items.filter(i => i.type !== 'circular').length, 'exam/result,',
  out.items.filter(i => i.it).length, 'IT-related');
