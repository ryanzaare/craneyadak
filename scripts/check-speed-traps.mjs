#!/usr/bin/env node
// scripts/check-speed-traps.mjs  [dist-dir] | --self-test
// ---------------------------------------------------------------------------
// دو دامی که امتیاز زنده را انداخت ولی گیت Lighthouse روی localhost ندید (۲۳ آذر ۱۴۰۵). اجرا در postbuild.
//
// ۱) منبع خودکار از مبدأ دیگر (عکس gravatar، iframe نقشه). Lighthouse تأخیر مبدأها را با هم می‌سنجد؛ یک CDN سریع در صفحه
//    سرور خودمان را ~۲۰۰ms کند نشان می‌دهد و در ایران هم خیلی از این مبدأها بسته‌اند. پیوند (<a>) آزاد است.
// ۲) عرض با واحد ch: با رسیدن فونت عوض می‌شود و ستون متن می‌پرد. em بنویسید (۱ch ≈ ۰٫۵۶۲em در Vazirmatn).
// ۴) عکس preload‌شده (LCP صفحه‌ی محصول) در نسخه‌ای که Lighthouse موبایل می‌گیرد بالای ۲۴KiB (۲۴ آذر ۱۴۰۵). LCP موبایل با حجم
//    همین فایل پله‌ای عوض می‌شود: ≤۲۵٫۴KB ⇒ ۲۱۰۵ms و ۰٫۹۹، ≥۲۷٫۳KB ⇒ ۲۲۵۴ms و ۰٫۹۸ (SAGA1-L12 و L10 با q72). گیت Lighthouse
//    فقط ۸ صفحه را می‌سنجد، پس عکس سنگین محصول تازه را نمی‌دید. چاره: GALLERY_QUALITY یا عکس ساده‌تر، نه بالا بردن سقف.
// ۵) صفحه‌ی 404.html بالای ۲۸KiB (۳۰ آذر ۱۴۰۵، backlog O89). CDN پارس‌پک بدنه‌ی پاسخ‌های خطا را پس از ۳۲ تا ۶۵KB قطع می‌کند؛
//    نسخه‌ی ۱۸۲KB با قالب مشترک همیشه نصفه می‌رسید. چاره: محتوای کمتر، نه بالا بردن سقف.
// ---------------------------------------------------------------------------
import { readFileSync, globSync, statSync } from 'node:fs';

const OWN = /^https?:\/\/(www\.)?craneyadak\.com(\/|$)/;

// Lighthouse موبایل: عرض ۴۱۲px، DPR ۱٫۷۵، قاب calc(100vw - 2rem) ⇒ ۳۸۰ × ۱٫۷۵ = ۶۶۵ پیکسل دستگاه؛ کوچک‌ترین نسخه‌ی ≥ آن.
const MOBILE_DEVICE_PX = 665;
export const LCP_IMAGE_BUDGET = 24 * 1024;
// بدهی، فقط کوتاه می‌شود. ۲۵ آذر ۱۴۰۵: L6B ست کارت استودیویی گرفت و از فهرست رفت؛ فهرست خالی است و نباید دوباره پر شود —
// چاره‌ی عکس اول سنگین کارت استودیویی تازه است (backlog O54)، نه افزودن صفحه به این فهرست.
const LCP_IMAGE_DEBT = [];

export const ERROR_PAGE_BUDGET = 28 * 1024;
/** حجم خام صفحه‌ی خطا؛ null = سالم. */
export const errorPageTrap = (bytes) => (bytes > 0 && bytes <= ERROR_PAGE_BUDGET ? null : `404.html ${bytes ? `${(bytes / 1024).toFixed(1)}KiB > ${ERROR_PAGE_BUDGET / 1024}KiB` : 'نیست'} — CDN آن را نصفه می‌فرستد`);

/** sizeOf(url) = حجم فایل روی دیسک (بایت)؛ پیش‌فرض: بی سنجش حجم. */
export function speedTraps(html, sizeOf = () => 0) {
  const out = [];
  for (const [tag, name] of html.matchAll(/<(img|iframe|script|source|video|audio|embed|link)\b[^>]*>/gi)) {
    if (name.toLowerCase() === 'link' && !/rel="[^"]*(stylesheet|preload|modulepreload|preconnect|icon|manifest)/i.test(tag)) continue;
    for (const [, , v] of tag.matchAll(/\s(src|srcset|href|poster)="([^"]*)"/gi)) {
      for (const part of v.split(/,\s+/)) if (/^(https?:)?\/\//i.test(part.trim()) && !OWN.test(part.trim())) out.push(`مبدأ بیرونی: <${name}> ${part.trim().slice(0, 70)}`);
    }
  }
  // ۳) preload عکسی که هیچ <img> صفحه همان srcset را ندارد: عکس دو بار دانلود می‌شود (gallery-preload.ts).
  for (const [, set] of html.matchAll(/<link\b[^>]*rel="preload"[^>]*imagesrcset="([^"]+)"/gi)) {
    if (!html.includes(` srcset="${set}"`)) out.push(`preload عکس بی <img> هم‌نشان: ${set.slice(0, 60)}`);
    const pick = set.split(/,\s+/).map((c) => c.trim().split(/\s+/)).map(([url, w]) => ({ url, w: parseInt(w, 10) }))
      .filter((c) => c.w >= MOBILE_DEVICE_PX).sort((a, b) => a.w - b.w)[0];
    const bytes = pick ? sizeOf(pick.url) : 0;
    if (bytes > LCP_IMAGE_BUDGET) out.push(`عکس LCP موبایل ${(bytes / 1024).toFixed(1)}KiB > ${LCP_IMAGE_BUDGET / 1024}KiB: ${pick.url}`);
  }
  for (const [c] of html.matchAll(/(?:max-w|w|grid-cols)-\[[^\]"\s]*\dch\b[^\]"\s]*\]/g)) out.push(`عرض با ch: ${c}`);
  return [...new Set(out)];
}

if (process.argv.includes('--self-test')) {
  const cases = [
    ['<img src="https://secure.gravatar.com/avatar/x">', 1], ['<iframe src="https://www.google.com/maps?q=x"></iframe>', 1],
    ['<article class="max-w-[68ch]">', 1], ['<div class="lg:grid-cols-[minmax(0,70ch)_18rem]">', 1], ['<link rel="stylesheet" href="//cdn.x.com/a.css">', 1],
    ['<a href="https://www.google.com/maps">نقشه</a>', 0], ['<img src="/a.avif" srcset="/a.avif 300w, /b.avif 600w">', 0],
    ['<link rel="preload" as="image" imagesrcset="/a.avif 450w"><img srcset="/b.avif 450w">', 1],
    ['<link rel="preload" as="image" imagesrcset="/a.avif 450w"><img srcset="/a.avif 450w">', 0],
    ['<link rel="preload" as="image" imagesrcset="/s.avif 450w, /big.avif 675w"><img srcset="/s.avif 450w, /big.avif 675w">', 1],
    ['<link rel="preload" as="image" imagesrcset="/big.avif 450w, /ok.avif 675w"><img srcset="/big.avif 450w, /ok.avif 675w">', 0],
    ['<link rel="canonical" href="https://craneyadak.com/">', 0], ['<article class="max-w-[38.2em]">', 0], ['<img src="data:image/png;base64,AA">', 0],
  ];
  // حجم ساختگی: big = ۳۰KiB (سنگین)، بقیه ۲۰KiB. نسخه‌ی ۴۵۰w سنگین مهم نیست؛ موبایل ۶۷۵w را می‌گیرد.
  const fakeSize = (u) => (u.includes('big') ? 30 : 20) * 1024;
  const bad = cases.filter(([h, n]) => speedTraps(h, fakeSize).length !== n);
  if (bad.length) { console.error('❌ خودآزمون دام سرعت:', bad); process.exit(1); }
  if (!errorPageTrap(181973) || !errorPageTrap(0) || errorPageTrap(12000)) { console.error('❌ خودآزمون حجم 404.html'); process.exit(1); }
  console.log(`✅ خودآزمون دام سرعت گذشت (${cases.length} ورودی، ۷ خراب).`);
} else {
  const files = globSync(`${process.argv[2] || 'dist'}/**/*.html`);
  if (!files.length) { console.error('❌ dist خالی است.'); process.exit(1); }
  const root = process.argv[2] || 'dist';
  const sizeOf = (url) => { try { return statSync(`${root}${decodeURI(url.split('?')[0])}`).size; } catch { return 0; } };
  const isDebt = (f, p) => p.startsWith('عکس LCP') && LCP_IMAGE_DEBT.some((d) => f.endsWith(d));
  const all = files.flatMap((f) => speedTraps(readFileSync(f, 'utf8'), sizeOf).map((p) => ({ f, p })));
  for (const { f, p } of all.filter(({ f, p }) => isDebt(f, p))) console.log(`⚠️ بدهی (O54): ${f}: ${p}`);
  const bad = all.filter(({ f, p }) => !isDebt(f, p)).map(({ f, p }) => `${f}: ${p}`);
  const e404 = errorPageTrap(sizeOf('/404.html'));
  if (e404) bad.push(e404);
  if (bad.length) { console.error(`❌ ${bad.length} دام سرعت:\n${bad.slice(0, 20).join('\n')}`); process.exit(1); }
  console.log(`✅ دام سرعت: ${files.length} صفحه، بی منبع بیرونی، بی عرض ch و عکس LCP موبایل ≤ ${LCP_IMAGE_BUDGET / 1024}KiB.`);
}
