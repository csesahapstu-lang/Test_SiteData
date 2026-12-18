// সাম্প্রতিক সার্কুলার ও পরীক্ষা — auto fetch
// Primary source: Teletalk Alljobs-এর নিজস্ব public API থেকে সরাসরি
//   (alljobs.teletalk.com.bd/api/v1/govt-jobs/list) — অন্য কারো feed-এর ওপর
//   নির্ভর নয়। দিনে মাত্র ২ বার চলে, একটাই request।
// Bangladesh Bank e-Recruitment automated access-এ bot-protection challenge
//   দেয়, তাই BB notice এখনো board.akibh.dev-এর public feed থেকে আসে
//   (credit সহ, hammer করা হয় না)।
// তৃতীয় উৎস: BPSC (bpsc.gov.bd/pages/notices) সরাসরি — BCS/non-cadre
//   পরীক্ষা ও ফলাফলের notice, যেগুলো Alljobs-এ আসে না। একই circular
//   Alljobs-এ থাকলে duplicate বাদ। BPSC আনা ব্যর্থ হলে বাকি flow অপরিবর্তিত।
// Teletalk সরাসরি আনা ব্যর্থ/অবিশ্বাস্য হলে
//   পুরো feed-টাই fallback; দুটোই ব্যর্থ হলে আগের circulars.json অক্ষত থাকে
//   (ভালো data কখনো খালি/ভাঙা data দিয়ে overwrite হয় না)।
// তারিখের অর্থ (dateKind): 'deadline' = আবেদনের শেষ তারিখ,
//   'event' = notice-এর ভিতরের আসল পরীক্ষা/ভাইভার তারিখ,
//   'published' = শুধু notice প্রকাশের তারিখ (ভিতরের তারিখ পাওয়া যায়নি)।
// Feed-এর deadline exam/result/viva-র ক্ষেত্রে পরীক্ষার তারিখ নয়
//   (প্রকাশের ~৩০ দিন পরের কৃত্রিম মেয়াদ) — ওটা কখনো event date নয়।
// Verification (SUBRATA 2026-12-18): fetch-এর পর প্রতিটা item যাচাই হয় —
//   তারিখের অর্থ (deadline/event/published), notice-এর ভিতরের যাচাই করা
//   তারিখের সঙ্গে মিল, অবাস্তব/দূরের তারিখ, duplicate, আর source অনুযায়ী
//   item সংখ্যা হঠাৎ কমে যাওয়া। যাচাই না হলে item পরীক্ষার তারিখ হিসেবে
//   দেখায় না (প্রকাশের তারিখে নামিয়ে দেওয়া হয় বা বাদ যায়); কোনো
//   source-এর সংখ্যা অর্ধেকের নিচে নেমে গেলে আগের ভালো item ফিরিয়ে
//   আনা হয়। Verification ব্যর্থ হলেও আগের circulars.json অক্ষত থাকে।
// Output: repo root-এ circulars.json (শুধু headline/তারিখ/link — পুরো লেখা নয়)
// Firestore read/write: শূন্য।
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const TELETALK_API = process.env.CIRCULARS_TELETALK_URL
  || 'https://alljobs.teletalk.com.bd/api/v1/govt-jobs/list?skipLimit=YES';
const FEED = process.env.CIRCULARS_FEED_URL || 'https://board.akibh.dev/notices.json';
const BPSC_NOTICES = process.env.CIRCULARS_BPSC_URL || 'https://bpsc.gov.bd/pages/notices';
const OUT = process.env.CIRCULARS_OUT
  ? new URL('file://' + process.env.CIRCULARS_OUT)
  : new URL('../circulars.json', import.meta.url);
const MAX = 80;
const KEEP_PAST_DAYS = 14; // মেয়াদ শেষের ১৪ দিন পর্যন্ত greyed দেখাবে
const UA = 'TuringITJobSolution circulars fetch (2x/day; contact via app)';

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
// একটা circular-এর সব পদের published_date থেকে প্রকাশের তারিখ বাছাই।
// Teletalk API-তে মাঝে মাঝে একটা row-তে বহু পুরনো ভুল তারিখ থাকে
// (যেমন PMGCC-র এক পদে 2001-01-30) — শুধু সবচেয়ে আগেরটা নিলে সেটাই
// publishedAt হয়ে যায়। তাই অবাস্তব পুরনো (2020-এর আগে, deadline-এর
// ২ বছরেরও বেশি আগে, বা deadline-এর পরে) তারিখ বাদ, তারপর দলের
// median তারিখ থেকে ১৮০ দিনের বেশি দূরের outlier-ও বাদ; বাকিগুলোর
// মধ্যে সবচেয়ে আগেরটাই প্রকাশের তারিখ।
function pickPublishedAt(dates, deadline) {
  const dl = Date.parse(deadline + 'T00:00:00Z');
  const plausible = dates.filter(d => {
    if (!validDate(d)) return false;
    const t = Date.parse(d + 'T00:00:00Z');
    return d >= '2020-01-01' && t <= dl && t >= dl - 730 * 86400000;
  }).sort();
  if (!plausible.length) return '';
  const median = Date.parse(plausible[Math.floor(plausible.length / 2)] + 'T00:00:00Z');
  const near = plausible.filter(d => Math.abs(Date.parse(d + 'T00:00:00Z') - median) <= 180 * 86400000);
  return near.length ? near[0] : plausible[0];
}
function hash12(s) {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    h1 = Math.imul(h1 ^ s.charCodeAt(i), 0x01000193) >>> 0;
    h2 = Math.imul(h2 + s.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).slice(0, 12);
}

// Notice-এর ভিতর থেকে যাচাই করা আসল তারিখ (official notice অনুযায়ী)।
// Bangladesh Bank-এর PDF bot-protection-এ আটকায়, feed-এ ভিতরের তারিখ
// থাকে না — তাই যেগুলো official notice থেকে যাচাই করা গেছে শুধু সেগুলোই
// এখানে। অনুমান করে তারিখ বসানো হয় না।
const KNOWN_DATES = [
  // Officer (General) Job ID 26102 MCQ: 18 Dec 2026, 10:00-11:00
  // (BSCS notice 387/2026, 15 Dec 2026 — seat plan/schedule)
  { match: /job id:?\s*26102/i, date: '2026-12-18', dateKind: 'event', endTime: '11:00' },
  // Bangladesh Bank Assistant Director circular 90/2026 (26 Nov 2026):
  // online application last date 27 Dec 2026 (30 Dec = fee payment close,
  // feed-এর deadline ওটাই — আবেদনের শেষ তারিখ নয়)
  { match: /circular for the post of assistant director of bangladesh bank/i, date: '2026-12-27', dateKind: 'deadline' },
  // Senior Officer (Inspection) Grade-09, Job ID 25118 viva: 27 Dec 2026,
  // Bangladesh Bank head office, Motijheel (slots 8:00 AM / 2:00 PM /
  // 3:30 PM, 47 candidates; BSCS notice dated 17 Dec 2026, official
  // notice image cross-checked 18 Dec 2026). Feed-এ item-টা এখনো আসেনি
  // বলে নিচে VERIFIED_EXTRA_ITEMS-এও আছে; feed-এ এলে এই তারিখটাই বসবে।
  { match: /senior officer \(inspection\)|job id:?\s*25118/i, date: '2026-12-27', dateKind: 'event' },
  // Senior Officer (ANE/ANSE) viva: 14-15 Dec 2026 (BSCS schedule
  // notice published 6 Dec 2026; শেষ দিন 15 Dec ধরে হয়ে-যাওয়া অংশে
  // সর্বোচ্চ ১৫ দিন থাকবে)।
  { match: /senior officer \(ane\/anse\)/i, date: '2026-12-15', dateKind: 'event' },
  // BPSC Senior Computer Operator (MIS, DGHS) 9th grade written:
  // 12 Jan 2027, 12:00-16:00, BPSC building Agargaon, 509 candidates
  // (BPSC notice 15 Dec 2026; একাধিক source-এ একই তারিখ যাচাই করা)।
  { match: /এমআইএস[^।]*কম্পিউটার অপারেটর/, date: '2027-01-12', dateKind: 'event', endTime: '16:00' },
  // BPSC Assistant Architect (সহকারী স্থপতি) 9th grade written:
  // 11 Jan 2027, 12:00-16:00, BPSC building Agargaon
  // (BPSC notice 15 Dec 2026; যাচাই করা)।
  { match: /স্বাস্থ্য প্রকৌশল অধিদপ্তরের[^।]*সহকারী স্থপতি/, date: '2027-01-11', dateKind: 'event', endTime: '16:00' },
];
// যাচাই করা আসন্ন পরীক্ষা যেগুলো কোনো source-এ এখনো আসেনি (feed lag)।
// Official notice থেকে তারিখ যাচাই করা; source-এ একই item এলে এটা
// আর যোগ হয় না (duplicate নয়), মেয়াদ (পরীক্ষা + ১৫ দিন) শেষ হলে
// নিজে থেকে সরে যায়। অনুমান করে এখানে কিছু বসানো হয় না।
const VERIFIED_EXTRA_ITEMS = [
  {
    id: 'verified:bb-25118-viva',
    match: /senior officer \(inspection\)|job id:?\s*25118/i,
    type: 'viva',
    title: 'List of primarily selected candidates For Viva Voce & Schedule of Viva Voce for the post of Senior Officer (Inspection) (Grade-09, Job ID: 25118)',
    org: 'Bangladesh Bank',
    date: '2026-12-27',
    dateKind: 'event',
    publishedAt: '2026-12-17',
    link: 'https://erecruitment.bb.org.bd/',
    vacancies: 15,
    jobs: [],
    it: false,
    source: 'Bangladesh Bank e-Recruitment',
  },
];
const BN_MONTHS = { 'জানুয়ারি':1,'ফেব্রুয়ারি':2,'মার্চ':3,'এপ্রিল':4,'মে':5,'জুন':6,'জুলাই':7,'আগস্ট':8,'সেপ্টেম্বর':9,'অক্টোবর':10,'নভেম্বর':11,'ডিসেম্বর':12 };
const EN_MONTHS = { january:1,february:2,march:3,april:4,may:5,june:6,july:7,august:8,september:9,october:10,november:11,december:12 };
const BN_DIGITS_ALL = { '০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9' };
// Title-এর ভিতরে স্পষ্ট করে লেখা তারিখ থাকলে সেটাই আসল event date।
// শুধু exam/viva/admit ধরনের notice-এ, প্রকাশের তারিখের আগে নয় এমন
// তারিখই নেওয়া হয় — সন্দেহ হলে null (তখন প্রকাশের তারিখ দেখাবে)।
function titleEventDate(title, type, publishedAt) {
  if (!['exam','viva','admit'].includes(type)) return null;
  const t = String(title || '').replace(/[০-৯]/g, c => BN_DIGITS_ALL[c]);
  let m = t.match(/(\d{1,2})\s+(জানুয়ারি|ফেব্রুয়ারি|মার্চ|এপ্রিল|মে|জুন|জুলাই|আগস্ট|সেপ্টেম্বর|অক্টোবর|নভেম্বর|ডিসেম্বর)\s+(\d{4})/);
  let iso = m ? m[3] + '-' + String(BN_MONTHS[m[2]]).padStart(2,'0') + '-' + m[1].padStart(2,'0') : '';
  if (!iso) {
    m = t.match(/(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/i);
    if (m) iso = m[3] + '-' + String(EN_MONTHS[m[2].toLowerCase()]).padStart(2,'0') + '-' + m[1].padStart(2,'0');
  }
  if (!iso) {
    m = t.match(/\b(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})\b/);
    if (m) iso = m[3] + '-' + m[2].padStart(2,'0') + '-' + m[1].padStart(2,'0');
  }
  if (!validDate(iso)) return null;
  if (validDate(publishedAt) && iso < publishedAt) return null;
  return iso;
}
function knownDate(title) {
  for (const k of KNOWN_DATES) if (k.match.test(String(title || ''))) return k;
  return null;
}

const today = new Date(); today.setHours(0, 0, 0, 0);
const todayStr = today.toISOString().slice(0, 10);
const cutoff = new Date(today.getTime() - KEEP_PAST_DAYS * 86400000).toISOString().slice(0, 10);
const far = new Date(today.getTime() + 270 * 86400000).toISOString().slice(0, 10);

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'application/json' },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(url + ' HTTP ' + res.status);
  return res.json();
}

// --- Primary: Teletalk Alljobs সরাসরি ---
// API প্রতিটা পদের আলাদা row দেয়; একই প্রতিষ্ঠান + একই deadline-এর পদগুলো
// একটা circular-এ জড়ো করা হয় (আগের feed-এর আকারের সঙ্গে হুবহু মিলিয়ে)।
async function fetchTeletalk() {
  const data = await fetchJson(TELETALK_API);
  const rows = data && Array.isArray(data.govtJobs) ? data.govtJobs : null;
  if (!rows || rows.length < 50) throw new Error('teletalk implausible: ' + (rows ? rows.length : 'no') + ' posts');
  const groups = new Map();
  for (const j of rows) {
    const orgName = String((j.job_utilities_govtorganization || {}).name || '').replace(/\s+/g, ' ').trim();
    const deadline = String(j.deadline_date || '').slice(0, 10);
    const post = String(j.job_title || '').replace(/\s+/g, ' ').trim();
    if (!orgName || !post || !validDate(deadline)) continue;
    const key = orgName.toLowerCase() + '|' + deadline;
    if (!groups.has(key)) groups.set(key, { orgName, deadline, posts: [], vacancies: 0, sites: new Map(), publishedDates: [] });
    const g = groups.get(key);
    if (!g.posts.includes(post)) g.posts.push(post);
    const vac = parseInt(j.vacancy, 10);
    if (Number.isFinite(vac) && vac > 0) g.vacancies += vac;
    const site = String(j.application_site || '').trim().replace(/^http:\/\//, 'https://');
    if (/^https:\/\/[^\s]+\.teletalk\.com\.bd(\/[^\s]*)?$/.test(site)) {
      g.sites.set(site, (g.sites.get(site) || 0) + 1);
    }
    const pub = String(j.published_date || '').slice(0, 10);
    if (validDate(pub)) g.publishedDates.push(pub);
  }
  const items = [];
  for (const g of groups.values()) {
    if (g.deadline < cutoff || g.deadline > far) continue;
    const link = [...g.sites.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (!link) continue; // official apply link ছাড়া item নয়
    const title = g.orgName.slice(0, 180);
    items.push({
      id: 'teletalk-alljobs:' + hash12(link + '|' + g.deadline),
      type: 'circular',
      title,
      org: cleanOrg(g.orgName),
      date: g.deadline,
      dateKind: 'deadline',
      keepUntil: g.deadline,
      publishedAt: pickPublishedAt(g.publishedDates, g.deadline),
      link,
      vacancies: g.vacancies > 0 ? g.vacancies : null,
      jobs: g.posts.slice(0, 6),
      it: IT_RE.test(title + ' ' + g.posts.join(' ')),
      source: 'Teletalk Alljobs',
    });
  }
  if (items.length < 15) throw new Error('teletalk implausible: ' + items.length + ' circulars');
  return items;
}

// --- Fallback / BB: board.akibh.dev public feed (আগের logic অপরিবর্তিত) ---
async function fetchFeed() {
  const data = await fetchJson(FEED);
  if (!data || !Array.isArray(data.notices) || !data.notices.length) throw new Error('feed empty/invalid');
  const seen = new Set();
  const items = [];
  for (const n of data.notices) {
    const title = String(n.title || '').replace(/\s+/g, ' ').trim().slice(0, 180);
    const url = String(n.url || '').trim();
    if (title.length < 3 || !/^https?:\/\/[^\s]+$/.test(url)) continue;
    const type = typeOf(n);
    const publishedAt = validDate(n.publishedAt) ? n.publishedAt : '';
    const feedDeadline = validDate(n.deadline) ? n.deadline : '';
    // feed-এর deadline শুধু Teletalk job circular-এ আবেদনের শেষ তারিখ;
    // exam/result/viva/admit আর Bangladesh Bank-এর সব notice-এ ওটা
    // পরীক্ষার/আবেদনের তারিখ নয়। ভিতরের যাচাই করা তারিখ থাকলে সেটা,
    // নাহলে প্রকাশের তারিখই date (dateKind 'published')।
    const known = knownDate(title);
    const titleDate = known ? null : titleEventDate(title, type, publishedAt);
    let date, dateKind;
    if (known) { date = known.date; dateKind = known.dateKind; }
    else if (titleDate) { date = titleDate; dateKind = 'event'; }
    else if (type === 'circular' && n.sourceId !== 'bb-erecruitment' && feedDeadline) { date = feedDeadline; dateKind = 'deadline'; }
    else { date = publishedAt; dateKind = 'published'; }
    if (!date) continue;
    // তালিকায় রাখার মেয়াদ: feed যতদিন প্রাসঙ্গিক মনে করে (deadline),
    // তবে অবাস্তব দূরের তারিখে প্রকাশের ৩০ দিন পর্যন্তই।
    let keepUntil = feedDeadline && feedDeadline <= far ? feedDeadline : '';
    if (!keepUntil) {
      const base = publishedAt || date;
      keepUntil = new Date(Date.parse(base + 'T00:00:00Z') + 30 * 86400000).toISOString().slice(0, 10);
    }
    // হয়ে যাওয়া পরীক্ষা সর্বোচ্চ পরীক্ষার ১৫ দিন পর্যন্ত তালিকায় থাকে
    if (dateKind === 'event') {
      keepUntil = new Date(Date.parse(date + 'T00:00:00Z') + 15 * 86400000).toISOString().slice(0, 10);
    }
    if (keepUntil < cutoff) continue;
    const key = (n.id || url + '|' + title).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const jobs = Array.isArray(n.jobTitles) ? n.jobTitles.slice(0, 6) : [];
    const hay = title + ' ' + jobs.join(' ') + ' ' + (n.organization || '');
    items.push({
      id: String(n.id || key).slice(0, 60),
      type,
      title,
      org: cleanOrg(n.organization) || (n.sourceId === 'bb-erecruitment' ? 'Bangladesh Bank' : ''),
      date,
      dateKind,
      ...(known && known.endTime ? { eventEndTime: known.endTime } : {}),
      keepUntil,
      publishedAt,
      link: url.replace(/^http:\/\//, 'https://'),
      vacancies: Number.isFinite(+n.vacancies) && +n.vacancies > 0 ? +n.vacancies : null,
      jobs,
      it: IT_RE.test(hay),
      source: n.sourceId === 'bb-erecruitment' ? 'Bangladesh Bank e-Recruitment' : 'Teletalk Alljobs',
    });
  }
  if (items.length < 15) throw new Error('feed implausible: ' + items.length + ' items');
  return { items, generatedAt: data.generatedAt || null };
}

// --- তৃতীয় উৎস: BPSC notice সরাসরি (bpsc.gov.bd) ---
// Table-এর প্রতিটা row: title, publish_date (বাংলা অঙ্কে DD-MM-YYYY), দেখুন link।
// শুধু সাম্প্রতিক (KEEP_PAST_DAYS-এর মধ্যে প্রকাশিত) notice নেওয়া হয় —
// পুরনো result/যোগদান notice দিয়ে list ভরানো হয় না।
const BN_DIGITS = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
function bnDateToIso(s) {
  const m = String(s || '').replace(/[০-৯]/g, c => BN_DIGITS[c]).match(/(\d{1,2})-(\d{1,2})-(\d{4})/);
  if (!m) return '';
  const iso = m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  return validDate(iso) ? iso : '';
}
function stripTags(s) {
  return String(s || '').replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
async function fetchBpsc() {
  const res = await fetch(BPSC_NOTICES, {
    headers: { 'user-agent': UA, accept: 'text/html' },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error('bpsc HTTP ' + res.status);
  const html = await res.text();
  const rows = html.match(/<tr class="table-tr">[\s\S]*?<\/tr>/g) || [];
  if (rows.length < 3) throw new Error('bpsc implausible: ' + rows.length + ' rows');
  const soon = new Date(today.getTime() + 2 * 86400000).toISOString().slice(0, 10);
  const items = [];
  for (const row of rows) {
    const titleM = row.match(/data-column="title">([\s\S]*?)<\/td>/);
    const dateM = row.match(/data-column="publish_date">[\s\S]*?<span>([\s\S]*?)<\/span>/);
    const linkM = row.match(/href="(\/pages\/notices\/[^"]+)"/);
    if (!titleM || !dateM || !linkM) continue;
    const title = stripTags(titleM[1]).slice(0, 180);
    const publishedAt = bnDateToIso(stripTags(dateM[1]));
    // ভিতরের যাচাই করা পরীক্ষার তারিখ সামনে থাকলে notice-টা প্রকাশের
    // ১৪ দিন পার হলেও পরীক্ষা + ১৫ দিন পর্যন্ত তালিকায় থাকবে — নাহলে
    // জানুয়ারির পরীক্ষার notice ডিসেম্বরেই তালিকা থেকে পড়ে যেত।
    const knownEarly = knownDate(title);
    const keepForEvent = knownEarly && knownEarly.dateKind === 'event'
      && addDaysStr(knownEarly.date, 15) >= todayStr;
    if (title.length < 3 || !publishedAt || publishedAt > soon) continue;
    if (publishedAt < cutoff && !keepForEvent) continue;
    const link = 'https://bpsc.gov.bd' + linkM[1];
    const type = typeOf({ title });
    // BPSC notice page-এ শুধু প্রকাশের তারিখ থাকে, আসল তারিখ PDF-এর
    // ভিতরে legacy font-এ — নির্ভরযোগ্যভাবে পড়া যায় না। Title-এ স্পষ্ট
    // তারিখ থাকলে সেটা event date, নাহলে প্রকাশের তারিখই দেখাবে।
    const known = knownEarly;
    const titleDate = known ? null : titleEventDate(title, type, publishedAt);
    items.push({
      id: 'bpsc:' + hash12(link),
      type,
      title,
      org: 'Bangladesh Public Service Commission',
      date: known ? known.date : (titleDate || publishedAt),
      dateKind: known ? known.dateKind : (titleDate ? 'event' : 'published'),
      ...(known && known.endTime ? { eventEndTime: known.endTime } : {}),
      keepUntil: (() => {
        let k = new Date(Date.parse(publishedAt + 'T00:00:00Z') + KEEP_PAST_DAYS * 86400000).toISOString().slice(0, 10);
        const d = known ? known.date : titleDate;
        if (d && (known ? known.dateKind : 'event') === 'event') {
          k = new Date(Date.parse(d + 'T00:00:00Z') + 15 * 86400000).toISOString().slice(0, 10);
        }
        return k;
      })(),
      publishedAt,
      link,
      vacancies: null,
      jobs: [],
      it: IT_RE.test(title),
      source: 'BPSC',
    });
  }
  return items;
}
// BPSC notice Alljobs/feed-এ একই circular হিসেবে থাকলে duplicate বাদ:
// normalized title হুবহু/অন্তর্ভুক্ত, অথবা শব্দ মিল (Jaccard) >= 0.65 হলে একই ধরা হয়।
function normTitle(s) {
  return String(s || '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
}
function isDuplicateOf(title, others) {
  const nt = normTitle(title);
  const words = new Set(nt.split(' ').filter(w => w.length > 2));
  if (!words.size) return false;
  for (const o of others) {
    const no = normTitle(o.title + ' ' + (o.jobs || []).join(' '));
    if (!no) continue;
    if (nt === no || (nt.length > 20 && no.includes(nt)) || (no.length > 20 && nt.includes(no))) return true;
    const ow = new Set(no.split(' ').filter(w => w.length > 2));
    let inter = 0;
    for (const w of words) if (ow.has(w)) inter++;
    const union = words.size + ow.size - inter;
    if (union > 0 && inter / union >= 0.65) return true;
  }
  return false;
}

// --- Verification: fetch-এর পর প্রতিটা item যাচাই ---
function realDate(s) {
  if (!validDate(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}
function addDaysStr(s, n) {
  return new Date(Date.parse(s + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
}
function verifyItems(items, prev) {
  const warnings = [];
  let corrected = 0, downgraded = 0, dropped = 0;
  const out = [];
  for (const raw of items) {
    const i = { ...raw };
    if (!realDate(i.date) || !/^https:\/\/[^\s]+$/.test(i.link || '') || String(i.title || '').length < 3) {
      dropped++; warnings.push('dropped invalid: ' + i.title); continue;
    }
    if (i.publishedAt && !realDate(i.publishedAt)) i.publishedAt = '';
    if (i.publishedAt && i.publishedAt > addDaysStr(todayStr, 2)) {
      warnings.push('future publishedAt cleared: ' + i.title); i.publishedAt = '';
    }
    if (!['deadline', 'event', 'published'].includes(i.dateKind)) {
      i.dateKind = i.type === 'circular' ? 'deadline' : 'published';
    }
    // notice-এর ভিতরের যাচাই করা তারিখের সঙ্গে cross-check:
    // feed/ভুল তারিখ এলে ভিতরের আসল তারিখেই ঠিক হয়ে যায়।
    const known = knownDate(i.title);
    if (known && (i.date !== known.date || i.dateKind !== known.dateKind)) {
      warnings.push('corrected to inside-notice date: ' + i.title + ' ' + i.date + ' -> ' + known.date);
      i.date = known.date; i.dateKind = known.dateKind; corrected++;
    }
    if (known && known.endTime) i.eventEndTime = known.endTime;
    if (!known) {
      const td = titleEventDate(i.title, i.type, i.publishedAt);
      if (td && i.dateKind === 'event' && i.date !== td) {
        warnings.push('corrected to title date: ' + i.title + ' ' + i.date + ' -> ' + td);
        i.date = td; corrected++;
      }
    }
    let drop = false;
    const downgrade = (why) => {
      if (i.publishedAt) {
        warnings.push('downgraded to published (' + why + '): ' + i.title);
        i.date = i.publishedAt; i.dateKind = 'published'; delete i.eventEndTime; downgraded++;
      } else {
        warnings.push('dropped unverified (' + why + '): ' + i.title);
        dropped++; drop = true;
      }
    };
    if (i.dateKind === 'deadline') {
      if (i.type !== 'circular') downgrade('deadline on non-circular');
      else if (i.publishedAt && i.date < i.publishedAt) downgrade('deadline before published');
      else if (i.date > far) downgrade('deadline implausibly far');
    } else if (i.dateKind === 'event') {
      if (!['exam', 'viva', 'admit', 'result'].includes(i.type)) downgrade('event on circular');
      else if (i.publishedAt && i.date < i.publishedAt) downgrade('event before notice published');
      else if (i.date > far) downgrade('event implausibly far');
    } else {
      // published: date মানেই প্রকাশের তারিখ, অন্য কিছু নয়
      if (i.publishedAt && i.date !== i.publishedAt) i.date = i.publishedAt;
      if (!i.publishedAt) {
        if (i.date > addDaysStr(todayStr, 2) || i.date < '2020-01-01') {
          dropped++; warnings.push('dropped implausible published date: ' + i.title); continue;
        }
        i.publishedAt = i.date;
      }
      delete i.eventEndTime;
    }
    if (drop) continue;
    if (i.eventEndTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(i.eventEndTime)) delete i.eventEndTime;
    if (i.dateKind === 'event') i.keepUntil = addDaysStr(i.date, 15);
    else if (!realDate(i.keepUntil || '')) i.keepUntil = addDaysStr(i.publishedAt || i.date, 30);
    out.push(i);
  }
  // duplicate: একই id বা একই link+title+date দুবার নয়
  const seen = new Set();
  const deduped = out.filter(i => {
    const k1 = 'id:' + i.id, k2 = (i.link + '|' + i.title + '|' + i.date).toLowerCase();
    if (seen.has(k1) || seen.has(k2)) { dropped++; warnings.push('dropped duplicate: ' + i.title); return false; }
    seen.add(k1); seen.add(k2); return true;
  });
  // source অনুযায়ী সংখ্যা হঠাৎ অর্ধেকের নিচে নামলে আগের ভালো item ফেরত
  const bySource = a => a.reduce((m, i) => (m[i.source] = (m[i.source] || 0) + 1, m), {});
  const prevC = bySource(prev), nowC = bySource(deduped);
  const restored = [];
  for (const src of Object.keys(prevC)) {
    if (prevC[src] >= 5 && (nowC[src] || 0) < prevC[src] / 2) {
      const back = prev.filter(i => i.source === src && realDate(i.date)
        && (i.keepUntil || i.date) >= cutoff && !deduped.some(o => o.id === i.id))
        .map(raw => {
          // ফিরিয়ে আনা আগের item-ও যাচাই হয়: ভিতরের তারিখের সঙ্গে না মিললে ঠিক হয়
          const i = { ...raw };
          const known = knownDate(i.title);
          if (known && (i.date !== known.date || i.dateKind !== known.dateKind)) {
            warnings.push('corrected restored item to inside-notice date: ' + i.title + ' ' + i.date + ' -> ' + known.date);
            i.date = known.date; i.dateKind = known.dateKind; corrected++;
          }
          if (known && known.endTime) i.eventEndTime = known.endTime;
          if (i.dateKind === 'event' && i.publishedAt && i.date < i.publishedAt) {
            i.date = i.publishedAt; i.dateKind = 'published'; delete i.eventEndTime; downgraded++;
          }
          if (i.dateKind === 'event') i.keepUntil = addDaysStr(i.date, 15);
          return i;
        });
      deduped.push(...back);
      restored.push(src + ':' + back.length);
      warnings.push('source count drop ' + src + ' ' + prevC[src] + '->' + (nowC[src] || 0)
        + '; restored ' + back.length + ' previous items');
    }
  }
  return {
    items: deduped,
    summary: {
      checked: items.length, kept: deduped.length, corrected, downgraded, dropped,
      restored, warnings: warnings.slice(0, 20),
    },
  };
}

function previousItems() {
  try {
    if (!existsSync(OUT)) return [];
    const old = JSON.parse(readFileSync(OUT, 'utf8'));
    return Array.isArray(old.items) ? old.items : [];
  } catch { return []; }
}

let items = null;
let feedGeneratedAt = null;
let mode = '';
let teletalkErr = null;
try {
  const teletalk = await fetchTeletalk();
  let bb = [];
  try {
    const feed = await fetchFeed();
    feedGeneratedAt = feed.generatedAt;
    bb = feed.items.filter(i => i.source === 'Bangladesh Bank e-Recruitment');
    mode = 'teletalk-direct + bb-feed';
  } catch (e) {
    // feed বন্ধ থাকলেও Teletalk সরাসরি চলবে; BB-র আগের item মেয়াদ থাকলে রাখা হয়
    bb = previousItems().filter(i => i.source === 'Bangladesh Bank e-Recruitment' && (i.keepUntil || i.date) >= cutoff);
    mode = 'teletalk-direct + bb-previous (feed failed: ' + e.message + ')';
  }
  items = [...teletalk, ...bb];
} catch (e) {
  teletalkErr = e;
}
if (!items) {
  try {
    const feed = await fetchFeed();
    feedGeneratedAt = feed.generatedAt;
    items = feed.items;
    mode = 'feed-fallback (teletalk failed: ' + teletalkErr.message + ')';
  } catch (e) {
    // দুটোই ব্যর্থ — আগের ভালো file অক্ষত, workflow লাল হবে যাতে চোখে পড়ে
    throw new Error('both sources failed; previous circulars.json kept. teletalk: '
      + teletalkErr.message + ' | feed: ' + e.message);
  }
}

// BPSC তৃতীয় উৎস: ব্যর্থ হলে আগের BPSC item (মেয়াদের মধ্যে থাকলে) রাখা হয়,
// বাকি flow কোনোভাবেই আটকায় না।
try {
  const bpsc = await fetchBpsc();
  const fresh = bpsc.filter(b => !isDuplicateOf(b.title, items));
  items = [...items, ...fresh];
  mode += ' + bpsc(' + fresh.length + '/' + bpsc.length + ')';
} catch (e) {
  const prev = previousItems().filter(i => i.source === 'BPSC' && (i.keepUntil || i.date) >= cutoff
    && !isDuplicateOf(i.title, items));
  items = [...items, ...prev];
  mode += ' + bpsc-previous(' + prev.length + ', fetch failed: ' + e.message + ')';
}

// যাচাই করা আসন্ন পরীক্ষা: source-এ এখনো না এলে যোগ হয়, এলে নয়।
for (const extra of VERIFIED_EXTRA_ITEMS) {
  const { match, ...item } = extra;
  if (addDaysStr(item.date, 15) < todayStr) continue;
  if (items.some(i => match.test(i.title))) continue;
  items.push({ ...item, keepUntil: addDaysStr(item.date, 15) });
  mode += ' + verified-extra(' + item.id + ')';
}

// dedupe + sanity
const seenKeys = new Set();
items = items.filter(i => {
  const k = (i.link + '|' + i.title + '|' + i.date).toLowerCase();
  if (seenKeys.has(k)) return false;
  seenKeys.add(k);
  return validDate(i.date) && /^https:\/\/[^\s]+$/.test(i.link) && i.title.length >= 3;
});
if (items.length < 20) throw new Error('merged implausible: ' + items.length + ' items; previous kept');

// Verification: যাচাই ছাড়া কোনো item display-তে যাবে না।
const verification = verifyItems(items, previousItems());
items = verification.items;
mode += ' + verify(checked ' + verification.summary.checked
  + ', corrected ' + verification.summary.corrected
  + ', downgraded ' + verification.summary.downgraded
  + ', dropped ' + verification.summary.dropped
  + (verification.summary.restored.length ? ', restored ' + verification.summary.restored.join(',') : '')
  + ')';
for (const w of verification.summary.warnings) console.log('verify warning:', w);
if (items.length < 20) throw new Error('after verification implausible: ' + items.length + ' items; previous kept');

// আসন্ন deadline/event আগে (কাছেরটা প্রথমে), তারপর প্রকাশের তারিখের
// notice (নতুন আগে), শেষে মেয়াদ শেষ deadline/event।
function dateGroup(i) {
  if (i.dateKind === 'published') return 1;
  return i.date >= todayStr ? 0 : 2;
}
items.sort((a, b) => {
  const ga = dateGroup(a), gb = dateGroup(b);
  if (ga !== gb) return ga - gb;
  if (ga === 0 && a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (ga !== 0 && a.date !== b.date) return a.date > b.date ? -1 : 1;
  return (b.publishedAt || '') < (a.publishedAt || '') ? -1 : 1;
});

const out = {
  updatedAt: new Date().toISOString(),
  feedGeneratedAt,
  credit: mode.startsWith('feed-fallback')
    ? 'তথ্যসূত্র: Teletalk Alljobs ও Bangladesh Bank e-Recruitment (board.akibh.dev-এর public feed থেকে সংগৃহীত), BPSC (bpsc.gov.bd থেকে সরাসরি)। আবেদনের আগে official notice-এ যাচাই করুন।'
    : 'তথ্যসূত্র: Teletalk Alljobs ও BPSC (bpsc.gov.bd) থেকে সরাসরি সংগৃহীত; Bangladesh Bank e-Recruitment-এর notice board.akibh.dev-এর public feed থেকে। আবেদনের আগে official notice-এ যাচাই করুন।',
  verification: verification.summary,
  items: items.slice(0, MAX),
};
const text = JSON.stringify(out, null, 1) + '\n';
// updatedAt ছাড়া বদল না থাকলে file ছোঁয়া নয় (অকারণ commit এড়াতে)
if (existsSync(OUT)) {
  try {
    const old = JSON.parse(readFileSync(OUT, 'utf8'));
    if (JSON.stringify(old.items) === JSON.stringify(out.items)) {
      console.log('no change:', out.items.length, 'items, mode:', mode);
      process.exit(0);
    }
  } catch {}
}
writeFileSync(OUT, text);
console.log('wrote circulars.json:', out.items.length, 'items,',
  out.items.filter(i => i.type === 'circular').length, 'circulars,',
  out.items.filter(i => i.type !== 'circular').length, 'exam/result,',
  out.items.filter(i => i.it).length, 'IT-related, mode:', mode);
