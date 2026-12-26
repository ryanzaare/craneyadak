#!/usr/bin/env node
// scripts/video-script/check.mjs
// ---------------------------------------------------------------------------
// نگهبان سبک متن ویدیو. راهنما و جدول «ایده‌های مصرف‌شده»: docs/video-script-style.md
//
// ⚠️ چرا (۴ دی ۱۴۰۵): متن اول ویدیوی دسته‌ی L8B خوش‌ساخت بود ولی به کار مشتری نمی‌آمد؛ متن دوم کاربردی بود ولی
// خشک، و هر دو را کارفرما رد کرد. متن سوم را پسندید و خواست همه‌ی متن‌های بعدی همین سبک را داشته باشند.
// قول و یادداشت حافظه این را تضمین نمی‌کند.
//
// ⚠️ این ابزار نمی‌فهمد متن بامزه یا مفید است. فقط می‌سنجد که نویسنده زیر «---» برگه‌ی سبک را پر کرده و هر جمله‌ی
// بامزه‌ای که نام برده واقعاً در همان خط هست. داوری خنده و سودمندی با «خواننده‌ی تازه» (راهنما، بخش ۴) و کارفرماست.
//
//   node scripts/video-script/check.mjs              همه‌ی متن‌هایی که یک GEMINI-TASK.md نامشان را برده
//   node scripts/video-script/check.mjs <فایل>       یک متن
//   node scripts/video-script/check.mjs --self-test  آزمون روی متن پسندیده، متن‌های ردشده و ورودی خراب
// ---------------------------------------------------------------------------
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const GUIDE = join(ROOT, 'docs/video-script-style.md');
const MEDIA = process.env.CYH_MEDIA_DIR || resolve(ROOT, '../gemini/photos');

/** متن‌هایی که پیش از این قاعده ضبط شدند. فقط کوتاه می‌شود؛ متن تازه هرگز اینجا نمی‌آید. */
const BEFORE_RULE = new Set([
  'demag-voiceover-script-v1.txt', 'crane-brake-voiceover-script.txt', 'hbc-voiceover-script-v1.txt',
  'saga-troubleshooting-voiceover-script-v2.txt', 'saga-pairing-voiceover-script-v2.txt', 'chain-wear-voiceover-script-v1.txt',
  'wire-rope-voiceover-script-v2.txt', 'electric-chain-hoist-voiceover-script-v2.txt', 'saga1-l6b-voiceover-script-v4.txt',
  'saga1-l10-voiceover-script-v1.txt', 'saga1-l8b-voiceover-script-v1.txt',
]);

// سقف‌ها با متن پسندیده سنجیده شده‌اند (۱۶۶ واژه برای محصول)، نه با حدس.
const MAX_WORDS = { product: 170, category: 190, brand: 190, article: 225 };
const MIN_WORDS = 90;
const OFTEN = ['daily', 'weekly', 'monthly'];
const BANNED = ['دستک', 'نمایندگی رسمی', 'نمایندگی مجاز', 'نماینده‌ی رسمی', 'نماینده رسمی'];
const JARGON = ['کنتاکتور', 'رله', 'اینورتر', 'فرکانس', 'کریستال', 'کانال', 'ترمینال', 'بوبین', 'لیمیت', 'گروه کاری', 'کددهی', 'انکودر', 'فاز'];

/** نیم‌فاصله، اعراب و نشانه‌ها در مقایسه‌ی عبارت‌ها اثری ندارند. */
export const norm = (s) => s.replace(/[\u064B-\u0652]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک')
  .replace(/[\u200c\u200f\u200e]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const has = (text, part) => norm(part) !== '' && ` ${norm(text)} `.includes(` ${norm(part)} `);
const words = (s) => s.split(/\s+/).filter(Boolean).length;

/** جدول «ایده‌های مصرف‌شده» در راهنما: | نام | عبارت‌های ممنوع | فایل | */
export function usedIdeas(md) {
  const part = md.split('<!-- used-ideas -->')[1] ?? '';
  return part.split('\n').filter((l) => /^\| `/.test(l)).map((l) => {
    const c = l.split('|').map((x) => x.trim());
    return { id: c[1].replace(/`/g, ''), phrases: c[2].split('؛').map((x) => x.trim()).filter(Boolean), file: c[3].replace(/`/g, '') };
  });
}

/** نسخه‌ی v3 و v4 یک متن، همان ویدیوست. */
const stem = (f) => f.replace(/(-v\d+)?\.txt$/, '');

export function checkScript(raw, file, used) {
  const errs = [];
  const cut = raw.search(/^---\s*$/m);
  const spoken = cut < 0 ? raw : raw.slice(0, cut);
  const notes = cut < 0 ? '' : raw.slice(cut);
  const lines = [];
  for (const l of spoken.split('\n')) {
    const m = l.match(/^(\d+)\.\s+(.+)$/);
    if (m) lines[Number(m[1])] = m[2];
    else if (l.trim()) errs.push(`متن بی شماره بالای «---»: «${l.trim().slice(0, 40)}»؛ Gemini آن را می‌خواند`);
  }
  const last = lines.length - 1;
  if (last < 6 || Array.from({ length: Math.max(last, 0) }, (_, i) => lines[i + 1]).some((l) => !l)) return [...errs, 'خط‌ها باید از 1 پشت سر هم و دست‌کم ۶ تا باشند'];
  const all = lines.slice(1);

  // --- برگه‌ی سبک
  const card = {};
  const flavour = {};
  const screen = {};
  const explained = {};
  for (const l of (notes.split(/^STYLE CARD\s*$/m)[1] ?? '').split('\n')) {
    const m = l.match(/^([a-z ]+?)(?:\s+(\d+|[آ-ی][آ-ی\u200c ]*))?:\s*(.+)$/);
    if (!m) continue;
    const [, k, n, v] = m;
    if (k === 'flavour') (flavour[n] ??= []).push(v);
    else if (k === 'screen') screen[n] = v;
    else if (k === 'explained') explained[norm(n ?? '')] = v;
    else card[k] = v;
  }
  if (!/^STYLE CARD\s*$/m.test(notes)) return [...errs, 'زیر «---» بخش «STYLE CARD» نیست؛ الگو در docs/video-script-style.md'];

  const max = MAX_WORDS[card.type];
  const n = words(all.join(' '));
  if (!max) errs.push(`type باید یکی از این‌ها باشد: ${Object.keys(MAX_WORDS).join('، ')}`);
  else if (n > max) errs.push(`${n} واژه؛ سقف ${card.type} ${max} است`);
  if (n < MIN_WORDS) errs.push(`${n} واژه؛ کمتر از ${MIN_WORDS}`);

  if (!/[؟?]\s*$/.test(card.question ?? '')) errs.push('question: پرسش روزمره‌ی مشتری، از زبان خودش و با علامت سؤال');
  if (!OFTEN.includes(card['how often'])) errs.push(`how often: «${card['how often'] ?? ''}»؛ موضوع باید روزمره باشد (${OFTEN.join('، ')})، نه نادر`);
  if (words(card.action ?? '') < 3) errs.push('action: بیننده پس از دیدن چه کاری می‌تواند بکند؟');

  // --- نام موضوع در خط ۱ یا ۲
  if (!card.subject) errs.push('subject: نام کامل موضوع، همان عبارت اصلی صفحه');
  else if (!has(`${lines[1]} ${lines[2]}`, card.subject)) errs.push(`نام موضوع «${card.subject}» در خط ۱ یا ۲ نیست`);

  // --- طنز و خلاقیت: قلاب، میان متن، خط آخر
  for (const [k, vs] of Object.entries(flavour)) for (const v of vs) {
    if (!lines[k] || !has(lines[k], v)) errs.push(`flavour ${k}: «${v}» در خط ${k} نیست`);
    else if (words(v) < 3) errs.push(`flavour ${k}: «${v}» کوتاه‌تر از آن است که یک جمله‌ی خلاق باشد`);
  }
  const mid = Object.keys(flavour).map(Number).filter((k) => k > 1 && k < last);
  if (!flavour[1]) errs.push('خط ۱ قلاب ندارد (flavour 1)');
  if (mid.length < 3) errs.push(`فقط ${mid.length} خط میانی جمله‌ی بامزه یا خلاق دارد؛ دست‌کم ۳. متن خشک است`);
  if (!flavour[last]) errs.push(`خط آخر جمله‌ی به‌یادماندنی ندارد (flavour ${last})`);
  for (const k of mid) if (!screen[k]) errs.push(`screen ${k}: معنی ساده‌ی شوخی خط ${k} که روی تصویر می‌آید نوشته نشده`);
  if (!card.callback) errs.push('callback: واژه‌ای از قلاب که در خط آخر برمی‌گردد');
  else if (!has(lines[1], card.callback) || !has(lines[last], card.callback)) errs.push(`callback «${card.callback}» باید هم در خط ۱ باشد هم در خط ${last}`);

  // --- ایده‌ی تازه
  if (!card.idea) errs.push('idea: نام کوتاه ایده‌ی این ویدیو');
  for (const u of used.filter((x) => x.file !== stem(file))) {
    if (card.idea === u.id) errs.push(`ایده‌ی «${u.id}» قبلاً در ${u.file} مصرف شده است`);
    for (const p of u.phrases) if (has(all.join(' '), p)) errs.push(`«${p}» از ویدیوی ${u.file} است؛ سبک تکرار می‌شود، شوخی نه`);
  }

  // --- برای همه قابل‌فهم
  for (const [i, l] of all.entries()) {
    if (/[0-9۰-۹A-Za-z]/.test(l)) errs.push(`خط ${i + 1}: عدد یا حرف لاتین؛ برای صدا با حروف فارسی بنویسید`);
    for (const j of JARGON) if (has(l, j) && !(explained[norm(j)] && has(l, explained[norm(j)]))) errs.push(`خط ${i + 1}: «${j}» بی توضیح؛ «explained ${j}: <توضیح همان خط>»`);
  }
  for (const b of BANNED) if (has(all.join(' '), b)) errs.push(`واژه‌ی ممنوع: «${b}»`);

  if (!/^PASS, \d{4}-\d{2}-\d{2}$/.test(card['fresh reader'] ?? '')) errs.push('fresh reader: نتیجه‌ی خواننده‌ی تازه به شکل «PASS, 2026-12-25» (راهنما، بخش ۴)');
  return errs;
}

/** هر متنی که یک GEMINI-TASK.md نامش را برده، یعنی قرار است ضبط شود. پیش‌نویس بی task بررسی نمی‌شود. */
function tasks(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules') tasks(join(dir, e.name), out);
    else if (e.name === 'GEMINI-TASK.md') out.push(join(dir, e.name));
  }
  return out;
}

function selfTest(used) {
  const fx = (f) => readFileSync(join(HERE, 'fixtures', f), 'utf8');
  const NAME = 'saga1-l8b-tx-voiceover-script-v3.txt';
  const good = fx('approved-wink.txt');
  const cases = [];
  const expect = (label, raw, want, file = NAME) => {
    const e = checkScript(raw, file, used);
    const ok = want === null ? e.length === 0 : e.some((x) => x.includes(want));
    cases.push(ok);
    if (!ok) console.error(`❌ ${label}\n   انتظار: ${want ?? 'بی خطا'}\n   نتیجه: ${e.join(' | ') || 'بی خطا'}`);
  };
  const swap = (a, b) => {
    if (!good.includes(a)) throw new Error(`آزمون کهنه است: «${a}» در متن نمونه نیست`);
    return good.replace(a, b);
  };
  expect('متن پسندیده‌ی کارفرما', good, null);
  expect('متن ردشده: موضوع نادر', fx('rejected-rare-topic.txt'), 'نه نادر', 'x.txt');
  expect('متن ردشده: خشک', fx('rejected-dry.txt'), 'متن خشک است', 'x.txt');
  expect('شوخی تکراری در ویدیوی بعد', good, 'سبک تکرار می‌شود، شوخی نه', 'next-video.txt');
  expect('ایده‌ی تکراری', good, 'قبلاً در', 'next-video.txt');
  expect('بی برگه', good.split('---')[0], 'STYLE CARD');
  expect('شوخی ادعایی که در متن نیست', swap('flavour 3: سیرم', 'flavour 3: خوابم میاد'), 'در خط 3 نیست');
  expect('خط آخر بی بازگشت به قلاب', swap('دفعه‌ی بعد که بهتون چشمک زد', 'دفعه‌ی بعد که روشن شد'), 'callback');
  expect('بی معنی ساده روی تصویر', good.replace(/^screen 4: .*\n/m, ''), 'screen 4');
  expect('واژه‌ی فنی بی توضیح', swap('باتری خوبه.', 'باتری و رله خوبه.'), '«رله» بی توضیح');
  expect('عدد لاتین', swap('ال هشت بی', 'L8B'), 'حرف لاتین');
  expect('واژه‌ی ممنوع', swap('پیچ‌گوشتی', 'دستک'), 'ممنوع');
  expect('موضوع گفته نشده', swap('فرستنده ریموت ساگا', 'دستگاه ساگا'), 'در خط ۱ یا ۲ نیست');
  expect('زیادی بلند', swap('باتری خوبه.', 'باتری خوبه. ' + 'خیلی '.repeat(20)), 'سقف');
  expect('خواننده‌ی تازه ندیده', good.replace(/^fresh reader: .*$/m, 'fresh reader: later'), 'fresh reader');
  if (cases.includes(false)) process.exit(1);
  console.log(`✅ نگهبان سبک متن ویدیو: ${cases.length} آزمون (متن پسندیده، دو متن ردشده، ورودی خراب).`);
}

const arg = process.argv[2];
const used = usedIdeas(readFileSync(GUIDE, 'utf8'));
if (used.length < 10) { console.error('⛔ جدول «ایده‌های مصرف‌شده» در docs/video-script-style.md خوانده نشد.'); process.exit(1); }
if (arg === '--self-test') selfTest(used);
else {
  const files = arg ? [resolve(arg)] : [];
  let bad = 0;
  let old = 0;
  if (!arg) {
    // ⚠️ پوشه‌ی رسانه بیرون از مخزن است و در CI و worktree نیست؛ آنجا فقط --self-test معنی دارد. این را می‌گوییم تا سبز بودن گمراه نکند.
    if (!existsSync(MEDIA)) { console.log('⏭ متن ویدیوها بررسی نشد: پوشه‌ی رسانه روی این ماشین نیست.'); process.exit(0); }
    for (const t of tasks(MEDIA)) for (const [, f] of readFileSync(t, 'utf8').matchAll(/`([^`]*script[^`]*\.txt)`/g)) {
      if (BEFORE_RULE.has(basename(f))) { old++; continue; }
      const p = join(dirname(t), basename(f));
      if (!existsSync(p)) { console.error(`⛔ ${t}\n   متن «${basename(f)}» کنارش نیست.`); bad++; } else if (!files.includes(p)) files.push(p);
    }
  }
  for (const p of files) {
    const e = checkScript(readFileSync(p, 'utf8'), basename(p), used);
    if (e.length) { bad++; console.error(`⛔ ${p}\n${e.map((x) => `   • ${x}`).join('\n')}`); }
  }
  if (bad) { console.error('راهنما: docs/video-script-style.md. متن مال نشست دیگری است؟ همان نشست باید درستش کند.'); process.exit(1); }
  console.log(`✅ سبک متن ویدیو: ${files.length} متن درست${old ? `، ${old} متن قدیمی پیش از قاعده` : ''}.`);
}
