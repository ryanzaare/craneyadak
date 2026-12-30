// scripts/content/lint.mjs
// ---------------------------------------------------------------------------
// سیستم محتوا — مرحله‌ی ۲: هر فایل محتوا پیش از انتشار سنجیده می‌شود. خطا = انتشار نمی‌شود.
//
// قواعد از چهار منبع می‌آیند و هر کدام کنار قاعده نوشته شده:
//   • CLAUDE.md: قاعده‌ی ۲ (هیچ عدد/ادعای بی‌منبع)، قاعده‌ی ۳ (هرگز «نمایندگی رسمی»)، نشانی با «/» پایانی.
//   • src/lib/seo-meta.ts: سقف عنوان ۶۰ و توضیح ۱۵۸ نویسه — همان سقفی که Layout می‌برد.
//   • خواسته‌های کارفرما (۲۷ آبان ۱۴۰۵): عناصر بصری، ساختار بلوکی، پرهیز از هم‌نوع‌خواری (cannibalization)،
//     مقاله‌های آموزشی با لینک داخلی.
//   • پیامدهای دیده‌شده: ⚠️ تصویر بی alt، عنوان H1 تکراری در متن، Ni-MH/ادعای بی‌منبع در متن قبلی SAGA1-L12.
//
// ⚠️ «هم‌نوع‌خواری» این‌جا فقط یک چیز را می‌سنجد که از فایل قابل‌سنجش است: دو صفحه با یک کلیدواژه‌ی اصلی. هم‌پوشانی
// معنایی بین نیت‌ها (مثلاً «قیمت» و «خرید») را ماشین نمی‌فهمد — آن تصمیم نویسنده است و در frontmatter (`intent`) ثبت می‌شود.
// ---------------------------------------------------------------------------
import { brandNoun } from '../../src/lib/brand-heading.mjs';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { KINDS, plainText } from './compile.mjs';
import { lintCatalog } from './catalog.mjs';

/* ───────── «هرگز تکرار» (کارفرما، ۲۹ آبان ۱۴۰۵) ─────────
   «هیچ چیز تکرار نشود؛ عکس‌هایی که داخل متن آمده‌اند از گالری محصول بروند» و «اگر تضمین کنی تکراری نباشد، ریموت،
   فرستنده و گیرنده را جدا می‌فروشم». تضمین = آزمون، نه قول. سه قاعده (هر سه خطا):
   ۱) image-dup: یک تصویر (همان فایل یا همان بایت‌ها) دو بار در یک صفحه — گالری + متن، یا دو بار در متن.
   ۲) cover-dup: تصویر اول گالری (og:image و تنها image در JSON-LD) دو محصول یکی است — گوگل دو صفحه را یک کالا می‌بیند.
   ۳) text-dup: ≥ ۱۵٪ از عبارت‌های ۸ واژه‌ای یک صفحه عیناً در صفحه‌ی دیگر — محتوای تکراری بین فرستنده/گیرنده/ست.
      ⚠️ چرا ۸ واژه و ۱۵٪: عبارت کوتاه («ریموت کنترل ساگا L12») ناگزیر تکرار می‌شود؛ ۸ واژه‌ی پشت سر هم یعنی جمله‌ی
      کپی‌شده. آستانه روی دو متن مستقل واقعی (محصول L12 و مقاله‌ی جفت کردن) صفر است. */
export function shingles(text, n = 8) {
  const w = norm(text).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  const out = new Set();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(' '));
  return out;
}
/** سهم عبارت‌های مشترک نسبت به متن کوتاه‌تر (۰ تا ۱). */
export function overlap(a, b) {
  if (!a.size || !b.size) return 0;
  const [small, big] = a.size <= b.size ? [a, b] : [b, a];
  let n = 0;
  for (const s of small) if (big.has(s)) n++;
  return n / small.size;
}
export const TEXT_DUP_MAX = 0.15;
/** اثر انگشت فایل تصویر (یا نام، اگر فایل نیست — نبودش را قاعده‌ی asset-missing جدا می‌گیرد). */
export function assetKey(a) {
  return a.abs && existsSync(a.abs) ? createHash('sha256').update(readFileSync(a.abs)).digest('hex') : `name:${a.file}`;
}

/* ───────── قاعده‌های ۱۳ و ۱۴ CLAUDE.md (کارفرما، ۱۸ آذر ۱۴۰۵) ─────────
   «هر صفحه عکس، نمودار و جدول» و «همه‌ی عبارت‌هایی که خریدار جستجو می‌کند».
   ⚠️ صفحه‌های منتشرشده پیش از این دو قاعده ناقص‌اند. به‌جای خاموش کردن قاعده،
   همان‌ها نام‌به‌نام اینجا هستند و برایشان فقط هشدار است. فهرست فقط کوتاه
   می‌شود: content.test.mjs اگر صفحه‌ای درست شده و هنوز اینجاست، می‌افتد. */
export const VISUAL_DEBT = new Set([
  // ۳۰ آذر ۱۴۰۵: عکس جلد این چهار مقاله ساخته شد؛ بدهی عکس‌وجدول‌ونمودار تمام شد.
]);
export const KEYWORD_DEBT = new Set([]); // ۱۸ آذر: عبارت‌های هر ۱۱ صفحه‌ی قدیمی در متن مرئی آمد.
/* ───────── قاعده‌ی ۱۵ CLAUDE.md (کارفرما، ۱۷ آذر ۱۴۰۵؛ نگهبان: ۱۸ آذر، backlog O46) ─────────
   «دست‌کم دو عکس در گالری، دو عکس میان متن (نمودار یکی از دو)، و یک عکس تبلیغاتی ویژه‌ی صفحه پس از پایان محتوا».
   ⚠️ تا امروز فقط در متن CLAUDE.md بود و هیچ نگهبانی نداشت؛ نتیجه: هیچ‌کدام از ۱۱ صفحه‌ی موجود کامل نبود (backlog O46
   می‌گوید «نگهبان پیش از انتشار L8B ساخته شود»). صفحه‌های قدیمی نام‌به‌نام اینجا هستند و فقط هشدار می‌گیرند؛ فهرست فقط
   کوتاه می‌شود (content.test.mjs). صفحه‌ی تازه بی این سه = خطا.
   «عکس پایانی» = تصویر غیرنمودار در *آخرین* بخش ## که لینک /contact/ هم دارد؛ زیرش یک خط متن واقعی می‌آید. */

export const PHOTO_DEBT = new Set([
  'article/saga-remote-battery-led', 'article/saga-remote-frequency-crystal',
]);
/* ───────── قاعده‌ی ۱۹ CLAUDE.md (کارفرما، ۲۵ آذر ۱۴۰۵؛ backlog O79) ─────────
   «هر صفحه ویدیو (موشن یا فیلم؛ فرقی ندارند) و هر برند همه‌ی کاتالوگ‌های مفید». ⚠️ ویدیو فقط *هشدار* است، نه خطا: کارفرما
   همان روز گفت «لازم نیست انتشار را برای ویدیو ببندید؛ ساختن ویدیو وقت می‌برد، فقط یادمان باشد کدام صفحه ندارد». هر اجرای
   lint صفحه‌های بی ویدیو را چاپ می‌کند؛ همین یادآور است. کاتالوگ برند خطاست (جستجو و انتشارش در همان روز شدنی است). */
/** برندهایی که پیش از قاعده‌ی ۱۹ (و قاعده‌ی ۱۸) بی هیچ کاتالوگی در content/catalogs/ منتشر شدند. */
export const BRAND_CATALOG_DEBT = new Set([]); // ۲۵ آذر ۱۴۰۵: کونه‌کرین و بریما کاتالوگ گرفتند. فهرست فقط کوتاه می‌شود.

/* ───────── قاعده‌ی ۲۲ CLAUDE.md (کارفرما، ۳ دی ۱۴۰۵؛ backlog O103) ─────────
   «هر محتوا باید چیزی تازه بگوید که پیش از آن هیچ‌کس نگفته است». قاعده‌ی ۱۲ همین را از ۱۸ آذر می‌خواست و چون نگهبان نداشت
   فقط به حافظه‌ی نشست‌ها وابسته بود. حالا هر صفحه حرف تازه‌اش را در newInsights نام می‌برد. ⚠️ lint فقط می‌بیند که نوشته شده؛
   راستی و تازگی‌اش (مقایسه با رقبا، منبع) کار نویسنده است. صفحه‌های پیش از این قاعده اینجا هستند؛ فهرست فقط کوتاه می‌شود. */
export const INSIGHT_DEBT = new Set([
  'article/chain-wear-replacement', 'article/hoist-nameplate',
  'article/saga-remote-battery-led', 'article/saga-remote-frequency-crystal',
  'article/saga-remote-troubleshooting', 'article/wire-rope-wear-signs', 'brand/balkancar',
  'brand/brima', 'brand/demag', 'brand/hbc',
  'brand/ikusi', 'brand/kito', 'brand/konecranes',
  'brand/podem', 'brand/rexon', 'brand/stahl',
  'brand/telecrane', 'category/control-switch', 'category/electric-chain-hoist',
  'category/gearbox-motor', 'category/remote-receiver', 'category/remote-transmitter',
  'category/wire-rope-hoist', 'product/kito-er2', 'product/saga-saga1-l10-receiver',
  'product/saga-saga1-l10-transmitter', 'product/saga-saga1-l10', 'product/saga-saga1-l12-receiver',
  'product/saga-saga1-l12-transmitter', 'product/saga-saga1-l12', 'product/saga-saga1-l4',
  'product/saga-saga1-l6', 'product/saga-saga1-l6b-transmitter',
  'product/saga-saga1-l6b', 'product/saga-saga1-l8',
  'product/saga-saga1-l8b-transmitter', 'product/saga-saga1-l8b',
]);

/** نمودار را از نام فایل می‌شناسیم: …-chart، -diagram، -map، -vs-، -comparison. */
const CHART_FILE = /[-_](chart|diagram|map|vs|comparison)(?=[-_.])/i;

export const SITE_SUFFIX = ' | کرین یدک';
/** فیلدهای هویت برند که فایل محتوا حق نوشتنشان را دارد (گروه ACF «هویت برند»؛ publish.mjs گام ۴). */
export const BRAND_CLEARABLE = ['founded_year', 'headquarters', 'official_url'];
export const BRAND_FIELDS = ['name_en', 'seo_anchor', 'seo_desc', 'country', 'founded_year', 'headquarters', 'official_url'];
export const TITLE_MAX = 60;
export const DESC_MIN = 70;
export const DESC_MAX = 158;
const INTENTS = ['transactional', 'informational', 'commercial', 'navigational'];
/** برچسب‌های هم‌معنای مشخصات ریموت ← برچسب یگانه (قاعده‌ی spec-label). */
const REMOTE_SPEC_SYNONYMS = { 'تعداد نقاط فرمان': 'کلیدهای حرکت', 'برد': 'برد موثر', 'برد مؤثر': 'برد موثر', 'استارت و توقف': 'روشن و استارت', 'روشن و خاموش': 'روشن و استارت' };
const FORBIDDEN = [/نمایند(?:گی|ه|ه‌ی)\s*(?:رسمی|مجاز|انحصاری)/, /official\s+(?:dealer|distributor|representative)/i];

/** یکسان‌سازی برای مقایسه: ی/ک عربی، نیم‌فاصله، فاصله‌ی چندگانه، حروف لاتین کوچک، ارقام فارسی ← لاتین. */
export function norm(s) {
  return String(s ?? '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[‌‏‎]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const includesKw = (hay, kw) => norm(hay).includes(norm(kw));

/**
 * @param {ReturnType<import('./compile.mjs').compileContent>} doc
 * @param {{ registry?: {slug:string, kind:string, primaryKeyword:string, file:string, products?: string[]}[], routes?: Set<string> }} [ctx]
 * @returns {{ level: 'error'|'warn', rule: string, msg: string }[]}
 */
export function lintDoc(doc, ctx = {}) {
  // کاتالوگ PDF صفحه و متن ندارد؛ قاعده‌های سئو و عکس برایش بی‌معناست (catalog.mjs).
  if (doc.meta?.kind === 'catalog') return lintCatalog(doc, ctx);
  const out = [];
  const err = (rule, msg) => out.push({ level: 'error', rule, msg });
  const warn = (rule, msg) => out.push({ level: 'warn', rule, msg });
  const m = doc.meta ?? {};

  for (const e of doc.errors ?? []) err('syntax', e);

  // ── هویت ──
  if (!KINDS.includes(m.kind)) err('kind', `kind باید یکی از ${KINDS.join('، ')} باشد (است: «${m.kind ?? ''}»)`);
  if (!m.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(m.slug)) err('slug', `slug لاتین کوچک با خط تیره لازم است (است: «${m.slug ?? ''}»)`);
  if (!m.title) err('title', 'title ندارد');
  if (m.intent && !INTENTS.includes(m.intent)) err('intent', `intent باید یکی از ${INTENTS.join('، ')} باشد`);
  if (!m.intent) err('intent', 'intent (نیت جستجو) ثبت نشده — بدون آن هم‌نوع‌خواری قابل‌بررسی نیست');

  // ── عنوان و توضیح (seo-meta.ts) ──
  const fullTitle = `${m.title ?? ''}${SITE_SUFFIX}`;
  if (m.title && fullTitle.length > TITLE_MAX) warn('title-length', `عنوان با «${SITE_SUFFIX.trim()}» ${fullTitle.length} نویسه است (> ${TITLE_MAX}) — نام سایت از نتیجه‌ی گوگل حذف می‌شود`);
  const desc = m.excerpt ?? '';
  if (!desc) err('excerpt', 'excerpt (توضیح متا) ندارد');
  else if (desc.length > DESC_MAX) err('excerpt-length', `excerpt ${desc.length} نویسه است (> ${DESC_MAX}) — گوگل می‌بُرد`);
  else if (desc.length < DESC_MIN) warn('excerpt-length', `excerpt ${desc.length} نویسه است (< ${DESC_MIN}) — فضای نتیجه‌ی جستجو هدر می‌رود`);

  // ── کلیدواژه ──
  const kw = m.primaryKeyword;
  if (!kw) err('keyword', 'primaryKeyword ندارد');
  else {
    // ⚠️ برند: title فایل = *نام* برند در وردپرس (کارت، منو و نان‌ریزه همان را نشان می‌دهند)، ولی H1 و <title> صفحه
    // «{brandNoun} {نام} (EN)» است (src/lib/brand-heading.mjs). پس کلیدواژه با H1 ساخته‌شده سنجیده می‌شود، نه با نام تنها.
    const heading = m.kind === 'brand' && m.title ? `${brandNoun(m.slug)} ${m.title}` : m.title;
    if (heading && !includesKw(heading, kw)) err('keyword-title', `کلیدواژه‌ی اصلی «${kw}» در title نیست`);
    if (desc && !includesKw(desc, kw)) warn('keyword-excerpt', `کلیدواژه‌ی اصلی «${kw}» در excerpt نیست`);
    const firstText = doc.blocks.find((b) => b.type === 'text' && b.body)?.body.replace(/<[^>]+>/g, ' ') ?? '';
    const first100 = firstText.split(/\s+/).filter(Boolean).slice(0, 100).join(' ');
    if (!includesKw(first100, kw)) err('keyword-intro', `کلیدواژه‌ی اصلی «${kw}» در ۱۰۰ واژه‌ی اول متن نیست`);
    if (!doc.blocks.some((b) => b.heading && includesKw(b.heading, kw))) warn('keyword-heading', `کلیدواژه‌ی اصلی در هیچ عنوان ## نیامده`);
  }

  // ── هم‌نوع‌خواری ──
  for (const other of ctx.registry ?? []) {
    if (other.file === doc.file || !kw || !other.primaryKeyword) continue;
    if (norm(other.primaryKeyword) === norm(kw)) err('cannibalization', `کلیدواژه‌ی اصلی «${kw}» از قبل مال ${other.kind}:${other.slug} است — دو صفحه برای یک جستجو با هم رقابت می‌کنند`);
  }
  if (m.slug && (ctx.registry ?? []).some((o) => o.file !== doc.file && o.slug === m.slug && o.kind === m.kind)) err('slug-dup', `slug «${m.slug}» تکراری است`);

  // ── عنوان‌ها ──
  const heads = doc.blocks.map((b) => b.heading).filter(Boolean);
  const seen = new Set();
  for (const h of heads) {
    if (seen.has(norm(h))) err('heading-dup', `عنوان «${h}» تکراری است`);
    seen.add(norm(h));
    if (h.length > 80) warn('heading-length', `عنوان «${h.slice(0, 30)}…» ${h.length} نویسه است — برای ناوبری {nav="…"} بدهید`);
  }
  // کادر بزرگ بالای نتیجه‌ی گوگل (featured snippet) از پاسخ مستقیم زیر سرتیتر ساخته می‌شود؛ جدول یا عکس بی جمله‌ی پاسخ شانس کمتری دارد (O122).
  for (const b of doc.blocks) {
    if (/[؟?]/.test(b.heading ?? '') && /^\s*<(figure|table|img)\b/.test(b.body ?? '')) warn('answer-first', `«${b.heading}» با جدول یا عکس شروع می‌شود — اول یک جمله‌ی پاسخ بنویسید`);
  }
  if (heads.length < 2) warn('structure', 'کمتر از ۲ بخش ## — ساختار بلوکی ندارد');

  // ── بلوک‌ها ──
  doc.blocks.forEach((b, i) => {
    const where = `بلوک ${i + 1}${b.heading ? ` «${b.heading}»` : ''}`;
    if (b.type === 'text' && !b.body) err('empty-block', `${where} خالی است`);
    if (b.type === 'faq') {
      if (!b.faqs.length) err('faq', `${where}: هیچ پرسشی ندارد`);
      for (const f of b.faqs) {
        if (!f.a) err('faq', `${where}: پرسش «${f.q}» پاسخ ندارد (FAQ بی‌پاسخ نقض راهنمای گوگل است)`);
        if (!/[؟?]$/.test(f.q)) warn('faq', `${where}: پرسش «${f.q}» با علامت سؤال تمام نمی‌شود`);
      }
    }
    if (b.type === 'media') {
      for (const md of b.media) if (md.kind === 'video' && !/^https:\/\/(www\.)?(aparat\.com|youtube\.com|youtu\.be)\//.test(md.video_url)) err('video', `${where}: نشانی ویدیو باید آپارات یا یوتیوب با https باشد`);
    }
    if (b.type === 'parts' && !b.parts.length) err('parts', `${where}: قطعه‌ای ندارد`);
  });

  // ── تصاویر ──
  const inline = doc.assets.filter((a) => a.role === 'inline');
  const gallery = doc.assets.filter((a) => a.role === 'gallery');
  for (const a of doc.assets) {
    if (!a.alt) err('alt', `تصویر ${a.file} متن جایگزین (alt) ندارد`);
    else if (norm(a.alt) === norm(a.file.split('/').pop().replace(/\.\w+$/, ''))) err('alt', `alt تصویر ${a.file} همان نام فایل است`);
    else if (a.alt.length > 125) warn('alt', `alt تصویر ${a.file} بیش از ۱۲۵ نویسه است`);
    if (!/\.(jpe?g|png|webp|avif)$/i.test(a.file)) err('asset-type', `${a.file}: فقط jpg/png/webp/avif`);
    // visual-identity-guide.md §1: ضلع بلند حداکثر ۱۶۰۰px پیش از بارگذاری (build خودش AVIF می‌سازد).
    if (a.width && Math.max(a.width, a.height) > 1600) warn('asset-size', `${a.file} ${a.width}×${a.height} — ضلع بلند بیش از ۱۶۰۰px`);
  }
  for (const f of doc.missingAssets ?? []) err('asset-missing', `فایل تصویر ${f} کنار محتوا نیست`);
  {
    const seen = new Map();
    for (const a of doc.assets) {
      const k = assetKey(a);
      const prev = seen.get(k);
      if (prev)
        err('image-dup', `تصویر ${a.file} (${a.role === 'gallery' ? 'گالری' : 'متن'}) تکرار ${prev.file} (${prev.role === 'gallery' ? 'گالری' : 'متن'}) است — هر تصویر یک بار در صفحه؛ تصویر داخل متن از گالری برود`);
      else seen.set(k, a);
    }
  }
  const hasTable = doc.blocks.some((b) => /<table/.test(b.body ?? '') || b.type === 'table');
  if (!inline.length && !hasTable && !doc.blocks.some((b) => b.type === 'media')) err('visual', 'هیچ تصویر، جدول یا ویدیویی در متن نیست (قاعده‌ی کارفرما: عناصر بصری)');

  // ── عکس + نمودار + جدول (قاعده‌ی ۱۴) ──
  const page = `${m.kind}/${m.slug}`;
  const missing = [
    !gallery.length && !inline.some((a) => !CHART_FILE.test(a.file)) && 'عکس',
    !inline.some((a) => CHART_FILE.test(a.file)) && 'نمودار (نام فایل با -chart، -diagram، -map، -vs- یا -comparison)',
    !hasTable && 'جدول',
  ].filter(Boolean);
  if (missing.length) (VISUAL_DEBT.has(page) ? warn : err)('visuals', `صفحه این‌ها را ندارد: ${missing.join('، ')} — قاعده‌ی ۱۴`);

  // ── عکس‌های هر صفحه (قاعده‌ی ۱۵) ──
  if (['product', 'article', 'brand'].includes(m.kind)) {
    const lastBlock = doc.blocks[doc.blocks.length - 1];
    const lastBody = lastBlock?.body ?? '';
    const endAd = [...lastBody.matchAll(/<img [^>]*src="\{\{asset:([^}]+)\}\}"/g)].map((x) => x[1]).filter((f) => !CHART_FILE.test(f));
    const photoMissing = [
      m.kind === 'product' && gallery.length < 2 && `گالری ${gallery.length} عکس دارد (دست‌کم ۲)`,
      inline.length < 2 && `میان متن ${inline.length} عکس یا نمودار دارد (دست‌کم ۲)`,
      !(endAd.length && /href="\/contact\/"/.test(lastBody)) && 'عکس تبلیغاتیِ پایانی با لینک /contact/ در آخرین بخش ## ندارد',
    ].filter(Boolean);
    if (photoMissing.length) (PHOTO_DEBT.has(page) ? warn : err)('photos', `${photoMissing.join('؛ ')} — قاعده‌ی ۱۵`);
  }

  // ── ویدیو در هر صفحه، کاتالوگ برای هر برند (قاعده‌ی ۱۹) ──
  if (['product', 'article', 'brand', 'category'].includes(m.kind) && !(doc.videos ?? []).some((v) => v.url))
    warn('media', 'صفحه هیچ ویدیویی (:::video) ندارد — موشن‌گرافیک یا فیلم، هر کدام — قاعده‌ی ۱۹ (یادآور، نه مانع انتشار)');
  // ⚠️ برخی PDFها مستقیم در پنل بارگذاری شدند (fccid.io به رانر GitHub ۴۰۳ می‌دهد؛ backlog O77/O78) و در content/ نیستند؛
  // نامک آن‌ها در panelCatalogs فایل برند نوشته می‌شود، وگرنه این قاعده برند دارای کاتالوگ را بی‌کاتالوگ می‌شمرد.
  const panelCats = Array.isArray(m.panelCatalogs) ? m.panelCatalogs.filter((x) => typeof x === 'string' && /^[a-z0-9-]+$/.test(x)) : [];
  if (m.kind === 'brand' && ctx.registry && !panelCats.length && !ctx.registry.some((o) => o.kind === 'catalog' && o.brand === m.slug) && String(m.noCatalog ?? '').trim().length < 10)
    (BRAND_CATALOG_DEBT.has(page) ? warn : err)('brand-catalog', 'برند هیچ کاتالوگی در content/catalogs/ ندارد — کاتالوگ‌های رسمی سازنده را بیابید و با اجازه‌ی کارفرما منتشر کنید، یا با noCatalog بنویسید چرا ندارد — قاعده‌ی ۱۹');

  // ── حرف تازه‌ی هر صفحه (قاعده‌ی ۲۲) ──
  const insights = (Array.isArray(m.newInsights) ? m.newInsights : []).filter((x) => typeof x === 'string' && x.trim().length >= 25);
  if (['product', 'article', 'brand', 'category'].includes(m.kind) && !insights.length)
    (INSIGHT_DEBT.has(page) ? warn : err)('insight', 'newInsights ندارد — دست‌کم یک حرف تازه‌ی منبع‌دار که هیچ رقیبی نگفته و در متن همین صفحه هست (هر مورد ≥ ۲۵ نویسه) — قاعده‌ی ۲۲');

  // ── هر عبارت هدف در متن مرئی (قاعده‌ی ۱۳) ──
  const visible = norm([m.title, desc, ...(Array.isArray(m.aka) ? m.aka : []), plainText(doc)].join(' \n '));
  const unseen = (m.secondaryKeywords ?? []).filter((k) => !visible.includes(norm(k)));
  if (unseen.length) (KEYWORD_DEBT.has(page) ? warn : err)('keyword-visible', `در متن مرئی نیست: ${unseen.join(' | ')} — قاعده‌ی ۱۳`);

  // ── لینک‌های داخلی ──
  const html = doc.blocks.map((b) => `${b.body ?? ''}${b.aside ?? ''}`).join('');
  const internal = [...html.matchAll(/href="(\/[^"]*)"/g)].map((x) => x[1]);
  for (const href of internal) {
    const p = href.split(/[?#]/)[0];
    // ⚠️ فایل PDF کاتالوگ (۲۵ آذر ۱۴۰۵) تنها استثناست: نشانی فایل با «/» پایانی ۴۰۴ می‌شود. فقط /catalogs/files/*.pdf که
    // src/pages/catalogs/files/[slug].pdf.ts می‌سازد؛ هر پسوند دیگری (صفحه با .html، عکس) همچنان خطاست.
    if (/^\/catalogs\/files\/[a-z0-9-]+\.pdf$/.test(p)) continue;
    if (!p.endsWith('/')) err('link-slash', `لینک ${href} «/» پایانی ندارد (CLAUDE.md: همه‌ی نشانی‌ها با «/»)`);
    else if (ctx.routes && !ctx.routes.has(p)) warn('link-target', `لینک ${href} به صفحه‌ای که در سایت یا مخزن محتوا نیست`);
  }
  // ⚠️ سرستون جدول زمینه‌ی تیره دارد و رنگ لینک روی آن کنتراست 2.27 می‌دهد (حداقل 4.5). گیرنده‌ی L12 در ۲۳ آذر ۱۴۰۵ با
  // همین یک لینک دسترس‌پذیری دسکتاپ را به 97 رساند (قاعده‌ی ۱۷). لینک در متن یا خانه‌ی عادی جدول می‌آید.
  if (/<th\b[^>]*>(?:(?!<\/th>)[\s\S])*<a /.test(html)) err('link-in-th', 'لینک در سرستون جدول خوانا نیست (کنتراست کم) — به متن یا خانه‌ی عادی ببرید');
  // ── نویسنده (۳۰ آذر ۱۴۰۵) ── author = نامک کاربر وردپرس که «نقش در کرین یدک» و عکس دارد. lint نقش و عکس را نمی‌بیند
  // (در وردپرس‌اند)؛ افزونه هنگام انتشار می‌سنجد و بی‌عکس را رد می‌کند. اینجا فقط شکل مقدار و جایش.
  if (m.author != null) {
    if (m.kind !== 'article') err('author', 'author فقط برای مقاله است');
    else if (typeof m.author !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(m.author)) err('author', `author «${m.author}» نامک کاربر وردپرس نیست (حروف لاتین کوچک، رقم و خط تیره)`);
  }
  // ── دسته، تصویر شاخص و بازبین مقاله (۳۰ آذر ۱۴۰۵، کارفرما: «هر مقاله دسته و عکس دارد؛ مقاله‌ها بازبینی هم بگیرند») ──
  // blogCategory = نام دسته‌ی نوشته‌ی وردپرس (افزونه وجودش را می‌سنجد)؛ featured = یکی از تصویرهای همین مقاله (در متن آمده،
  // پس بارگذاری می‌شود)؛ reviewer = نامک کاربر وردپرس با نقش و عکس، غیر از نویسنده. بازبین اختیاری است.
  if (m.kind === 'article') {
    if (typeof m.blogCategory !== 'string' || !m.blogCategory.trim()) err('blog-category', 'blogCategory (دسته‌ی مقاله در وردپرس، مثلاً «آموزش فنی») ندارد');
    if (typeof m.featured !== 'string' || !m.featured.trim()) err('featured', 'featured (تصویر شاخص مقاله، مثلاً images/hero-01.webp) ندارد');
    else if (!doc.assets.some((a) => a.file === path.posix.normalize(m.featured))) err('featured', `featured «${m.featured}» جزو تصویرهای متن این مقاله نیست`);
    /* ⚠️ reviewer اختیاری است (کارفرما، ۱ دی ۱۴۰۵): «بازبینی مقاله» که او خواسته بود دیدگاه خود خوانندگان زیر مقاله است، نه
       بازبین فنی اجباری. اگر نوشته شود، شکلش سنجیده می‌شود. */
    if (m.reviewer != null) {
      if (typeof m.reviewer !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(m.reviewer)) err('reviewer', `reviewer «${m.reviewer}» نامک کاربر وردپرس نیست`);
      else if (m.reviewer === m.author) err('reviewer', 'بازبین با نویسنده یکی است؛ بازبینی باید از دیگری باشد');
    }
  }
  if (m.kind === 'article') {
    if (internal.length < 3) err('internal-links', `مقاله ${internal.length} لینک داخلی دارد — دست‌کم ۳ (به محصول، دسته یا مقاله‌ی دیگر)`);
    if (!internal.some((h) => /^\/(products|categories)\//.test(h))) err('internal-links', 'مقاله به هیچ محصول یا دسته‌ای لینک نمی‌دهد');
  }

  // ── راستی (قاعده‌ی ۲ و ۳) ──
  const text = plainText(doc);
  if (/🔶/.test(text)) err('unverified', 'نشان 🔶 (مورد تأییدنشده) در متن مانده — پیش از انتشار تأیید یا حذف شود');
  for (const re of FORBIDDEN) if (re.test(text) || re.test(m.title ?? '') || re.test(desc)) err('dealer-claim', 'ادعای نمایندگی رسمی/مجاز (CLAUDE.md قاعده‌ی ۳)');
  if (['product', 'article', 'brand'].includes(m.kind) && !(Array.isArray(m.sources) && m.sources.length)) err('sources', 'sources (منبع اعداد و ادعاها) خالی است — قاعده‌ی ۲');

  // ── برند ──
  // seo_desc برند هم متن زیر H1 است و هم توضیح متا؛ excerpt برند در سایت نشان داده نمی‌شود. پس همان سقف و همان راستی.
  if (m.kind === 'brand' && m.brandFields !== undefined) {
    const bf = m.brandFields && typeof m.brandFields === 'object' && !Array.isArray(m.brandFields) ? m.brandFields : null;
    if (!bf) err('brand-fields', 'brandFields باید فهرست کلید: مقدار باشد');
    for (const [k, v] of Object.entries(bf ?? {})) {
      if (!BRAND_FIELDS.includes(k)) err('brand-fields', `brandFields.${k} شناخته نیست — مجاز: ${BRAND_FIELDS.join('، ')}`);
      // null = پاک‌کردن آگاهانه‌ی مقدار بی‌منبع قدیمی؛ فقط برای حقیقت‌های اختیاری. نام، توضیح متا و کشور هرگز خالی نمی‌شوند.
      else if (v === null && BRAND_CLEARABLE.includes(k)) continue;
      else if (typeof v !== 'string' || !v.trim()) err('brand-fields', `brandFields.${k} باید متن پر باشد (عدد را در گیومه بنویسید؛ مقدار خالی = فیلد وردپرس پاک می‌شد؛ پاک‌کردن آگاهانه = null، فقط سال، دفتر و سایت)`);
      for (const re of FORBIDDEN) if (re.test(String(v))) err('dealer-claim', `brandFields.${k}: ادعای نمایندگی رسمی/مجاز (CLAUDE.md قاعده‌ی ۳)`);
    }
    const sd = String(bf?.seo_desc ?? '');
    if (sd.length > DESC_MAX) err('brand-fields', `brandFields.seo_desc ${sd.length} نویسه است (> ${DESC_MAX}) — گوگل می‌بُرد`);
    if (bf?.official_url && !/^https:\/\//.test(bf.official_url)) err('brand-fields', 'brandFields.official_url باید با https:// شروع شود');
  }

  // ── محصول ──
  if (m.kind === 'product') {
    // ── متن نباید بگوید قیمت هست یا نیست (کارفرما، ۲۲ آذر ۱۴۰۵) ──
    // ⚠️ شکست واقعی: پنج صفحه نوشته بودند «قیمتی روی صفحه نمی‌گذاریم» و بخشی به نام «استعلام» داشتند. کارفرما در پنل قیمت
    // گذاشت و همان صفحه هم قیمت را نشان داد و هم گفت قیمت ندارد. قیمت و حالت خرید فیلد وردپرس‌اند و هر روز عوض می‌شوند؛
    // فقط جعبه‌ی خرید (BuyBox) حق گفتنشان را دارد. متن به همان جعبه ارجاع می‌دهد.
    const navs = doc.blocks.map((b) => b.nav_label ?? '').join(' ');
    if (/استعلام/.test(`${text} ${desc} ${navs}`)) err('price-state', 'واژه‌ی «استعلام» در متن محصول — قیمت و حالت خرید از وردپرس می‌آید و عوض می‌شود؛ بنویسید «قیمت در جعبه‌ی خرید بالای صفحه» یا «پیش از سفارش بپرسید»');
    if (/قیمت[^.؛؟\n]{0,40}(?:روی صفحه نیست|نمی ?گذاریم|ندارد)/.test(norm(text))) err('price-state', 'متن می‌گوید صفحه قیمت ندارد — با اولین قیمت وردپرس دروغ می‌شود');
    // ── مدل‌های صفحه‌ی مشترک (O86) ── نام و کد هر مدل باید در متن دیده شود؛ گوگل همان را در ProductGroup می‌خواند.
    if (m.variants !== undefined) {
      const list = Array.isArray(m.variants) ? m.variants : [];
      if (list.length < 2) err('variant-list', 'variants دست‌کم دو مدل می‌خواهد؛ یک مدل یعنی محصول معمولی');
      if (m.sku) err('variant-list', 'صفحه‌ی مشترک sku ندارد — کد فنی مال هر مدل است');
      const body = norm(text);
      for (const v of list) {
        const id = v?.label ?? v?.slug ?? '؟';
        for (const k of ['slug', 'label', 'title']) if (typeof v?.[k] !== 'string' || !v[k].trim()) err('variant-list', `مدل «${id}»: ${k} ندارد`);
        if (v?.slug && !/^[a-z0-9-]+$/.test(v.slug)) err('variant-list', `مدل «${id}»: نامک «${v.slug}» فقط حرف کوچک لاتین، رقم و خط تیره`);
        if (v?.label && !/^[A-Za-z0-9-]+$/.test(v.label)) err('variant-list', `مدل «${id}»: label همان نام لاتین روی پلاک است`);
        for (const k of ['price', 'stock', 'stock_status']) if (v?.[k] !== undefined) err('variant-list', `مدل «${id}»: ${k} در فایل نوشته نمی‌شود — قیمت و موجودی مال پنل وردپرس است (قاعده‌ی ۱۰)`);
        if (!Array.isArray(v?.aka) || v.aka.length < 2) err('variant-list', `مدل «${id}»: aka دست‌کم دو گونه‌ی نوشتاری (قاعده‌ی ۱۱)`);
        if (v?.label && !body.includes(norm(v.label))) err('variant-list', `مدل «${id}» در متن صفحه نام برده نشده است`);
      }
      // عکس هر مدل از همان گالری صفحه است (انتخابگر، عکس بزرگ را با آن پیدا می‌کند). نیمه‌کاره بدتر از نبودن است: خریدار مدل بی عکس را با
      // عکس مشترک می‌بیند و گمان می‌کند همان مدل است.
      const pics = new Set(gallery.map((a) => a.file));
      for (const v of list) if (v?.image !== undefined && !pics.has(v.image)) err('variant-list', `مدل «${v.label}»: عکس «${v.image}» در gallery همین صفحه نیست`);
      const without = list.filter((v) => !v?.image).map((v) => v?.label);
      if (without.length && without.length < list.length) err('variant-list', `این مدل‌ها image ندارند و بقیه دارند: ${without.join('، ')}`);
      for (const k of ['slug', 'label']) if (new Set(list.map((v) => String(v?.[k]).toLowerCase())).size !== list.length) err('variant-list', `${k} دو مدل یکی است`);
      if (list.some((v) => v?.slug === m.slug)) err('variant-list', 'نامک یک مدل با خود صفحه یکی است');
      // ⚠️ فایل جدا برای همان نامک = دو منبع: هر انتشار یکی دیگری را بازنویسی می‌کند و متن صفحه‌ی قدیمی برمی‌گردد.
      for (const v of list) if (ctx.registry?.some((o) => o.kind === 'product' && o.slug === v?.slug)) err('variant-list', `«${v.slug}» هنوز فایل محتوای جدا دارد — پوشه‌اش را حذف کنید`);
    } else if (!m.sku) warn('product', 'sku ندارد');
    // برچسب اصالت (۲۹ آبان ۱۴۰۵): ادعای تجاری کارفرما؛ فقط دو مقدار افزونه (cyh_authenticity_choices). نبودش = هشدار، چون
    // کارت و صفحه‌ی محصول بی برچسب «اصلی» منتشر می‌شود (فرستنده و گیرنده‌ی L12).
    if (m.authenticity === undefined) warn('authenticity', 'authenticity (original یا non_original) ندارد — برچسب «اصلی» نمایش داده نمی‌شود');
    else if (!['original', 'non_original'].includes(m.authenticity)) err('authenticity', `authenticity «${m.authenticity}» مجاز نیست — original یا non_original`);
    // گونه‌های نوشتاری (CLAUDE.md قاعده‌ی ۱۱، کارفرما ۶ آذر ۱۴۰۵ — دائمی): خریدار «ال ۱۰»، «ریسیور»، «ساگا» یا «SAGA»
    // می‌نویسد. aka روی صفحه دیده می‌شود («نام‌های دیگر») و در جستجوی سایت هست. بی aka = منتشر نمی‌شود. حرف لاتین مدل
    // (L10) در عنوان ⇒ دست‌کم یک aka با شکل فارسی آن (ال ۱۰).
    const aka = Array.isArray(m.aka) ? m.aka.filter((v) => typeof v === 'string' && v.trim()) : [];
    if (aka.length < 2) err('variants', 'aka (نام‌های دیگر / گونه‌های نوشتاری) دست‌کم ۲ گونه لازم است — قاعده‌ی ۱۱');
    // ⚠️ مدل‌های پسوندحرف (L8B، L40A): با \b پایانی دیده نمی‌شدند و این قاعده برایشان بی‌صدا خاموش بود.
    const model = /\b([A-Za-z])-?(\d{1,4}[A-Za-z]?)(?![A-Za-z0-9])/.exec(String(m.title ?? '').replace(/SAGA1-/i, ''));
    if (model && model[1].toUpperCase() === 'L' && !aka.some((v) => /ال ?[0-9۰-۹]/.test(v))) err('variants', `مدل ${model[0]} در عنوان هست ولی هیچ aka‌ای شکل فارسی «ال …» را ندارد — قاعده‌ی ۱۱`);
    // ── برچسب یکسان مشخصات ریموت (۳۰ آذر ۱۴۰۵) ──
    // ⚠️ انتخاب‌گر ست صفحه‌ی اصلی، فیلتر دسته و /compare/ مشخصه را با *نام برچسب* پیدا می‌کنند. L4 و L8 کلیدها را زیر
    // «دکمه‌های دسته» داشتند و L10/L12 زیر «تعداد نقاط فرمان»: صفحه‌ی اصلی به‌جای تعداد کلید «—» نشان داد، برد سه ست
    // ناپدید شد و فیلتر «کلیدهای حرکت» چهار ست را گم کرد. مقدار هم یک شکل دارد (تک/دو سرعته با فاصله، مثل عنوان‌ها)،
    // وگرنه «دو پله» و «دو سرعته» دو گزینه‌ی جدا در همان فیلتر می‌شوند. سقف ۶۰ نویسه: autoFacets در src/data/filters.ts.
    if ((m.categories ?? []).some((c) => /^remote-/.test(c))) {
      const specs = Array.isArray(m.specs) ? m.specs : [];
      const row = (l) => String(specs.find((x) => x?.label === l)?.value ?? '');
      for (const x of specs) if (REMOTE_SPEC_SYNONYMS[x?.label]) err('spec-label', `برچسب «${x.label}» با ریموت‌های دیگر نمی‌خواند — بنویسید «${REMOTE_SPEC_SYNONYMS[x.label]}»`);
      if (/^ست کامل/.test(row('نوع'))) for (const l of ['کلیدهای حرکت', 'برد موثر', 'درجه حفاظت']) if (!row(l)) err('spec-label', `ست ریموت مشخصه‌ی «${l}» ندارد — انتخاب‌گر صفحه‌ی اصلی آن را نشان می‌دهد`);
      const keys = row('کلیدهای حرکت');
      if (keys && (!/^[۰-۹]+ کلید (?:تک|دو) سرعته(?:؛|$)/.test(keys) || keys.length > 60)) err('spec-label', `«کلیدهای حرکت» باید «N کلید تک سرعته» یا «N کلید دو سرعته» باشد، سپس «؛» و نام کلیدها، حداکثر ۶۰ نویسه (است: «${keys}»)`);
    }
    if (!m.brand) err('product', 'brand (اسلاگ برند) ندارد');
    if (!Array.isArray(m.categories) || !m.categories.length) err('product', 'categories (اسلاگ دسته) ندارد');
    if (!gallery.length) err('gallery', 'gallery خالی است — محصول بی‌تصویر noindex می‌ماند');
    // ⚠️ کارفرما (۲ آذر ۱۴۰۵): «گفته بودم هر محصول باید عکس، نمودار و جدول داخل متن داشته باشد؛ چرا برای L10 نه؟». L10
    // با چند جدول ولی بی هیچ تصویر داخل متن منتشر شد — قاعده فقط «یک عنصر بصری» می‌خواست. حالا محصول هر دو را لازم دارد.
    if (!inline.length) err('product-visual', 'محصول هیچ تصویر یا نمودار داخل متن ندارد — دست‌کم یکی کنار بخش مربوط');
    if (!hasTable) err('product-visual', 'محصول هیچ جدولی در متن ندارد — دست‌کم یک جدول (مقایسه، سازگاری، ترمینال…)');
    // ── کاتالوگ سازنده (کارفرما، ۲۲ آذر ۱۴۰۵: «چرا کاتالوگ محصولات را فراموش کردی؟») ──
    // هر محصول یا در products یک کاتالوگ (content/catalogs/) هست یا دلیل نبودنش در frontmatter نوشته شده. سکوت = خطا.
    if (ctx.registry && !ctx.registry.some((o) => o.kind === 'catalog' && (o.products ?? []).includes(m.slug)) && String(m.noCatalog ?? '').trim().length < 10)
      err('catalog', 'به هیچ کاتالوگ یا دفترچه‌ای وصل نیست — slug را به products یک فایل در content/catalogs/ بیفزایید، یا با noCatalog بنویسید چرا ندارد');
    for (const s of m.specs ?? []) if (!s?.label || !s?.value) err('specs', `ردیف مشخصه‌ی ناقص: ${JSON.stringify(s)}`);
  }

  // ── تکرار بین صفحه‌ها ──
  const mine = shingles(text);
  const cover = m.kind === 'product' ? gallery[0] && assetKey(gallery[0]) : null;
  for (const o of ctx.registry ?? []) {
    if (o.file === doc.file) continue;
    if (o.shingles) {
      const r = overlap(mine, o.shingles);
      if (r >= TEXT_DUP_MAX) err('text-dup', `${Math.round(r * 100)}٪ عبارت‌های ۸ واژه‌ای با ${o.file} یکی است (سقف ${TEXT_DUP_MAX * 100}٪) — متن هر صفحه باید خودش باشد`);
    }
    if (cover && o.cover && o.cover === cover) err('cover-dup', `تصویر اول گالری با ${o.file} یکی است — og:image و image در JSON-LD هر محصول باید یکتا باشد`);
  }

  const words = text.split(/\s+/).filter(Boolean).length;
  if (m.kind === 'article' && words < 600) warn('length', `مقاله ${words} واژه است — برای راهنمای آموزشی کوتاه است`);

  return out;
}
