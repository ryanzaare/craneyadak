#!/usr/bin/env node
// scripts/check-internal-links.mjs  [dist-dir]   — postbuild؛ خودآزمون: --self-test
// ---------------------------------------------------------------------------
// ⚠️ چرا (۳۰ آذر ۱۴۰۵، خزش زنده): سایت در همه‌ی بررسی‌ها سبز بود و هم‌زمان ۷۶ پیوند داخلی ۳۰۱ می‌خورد (هر ۱۵ محصول در
// /products/ و سه دسته‌ی ریموت) و دو PDF صفحه‌ی اشتال ۴۰۴ بود، چون سقف ۱۰۰ وردپرس ۲۷ کاتالوگ را بی‌صدا حذف کرده بود.
// گوگل روزی ۰ تا ۵ صفحه‌ی این سایت را می‌خزد (O51)؛ هر ۳۰۱ و ۴۰۴ یکی از همان چند تاست.
//
// قاعده: هر <a href> داخلی (نسبی یا با دامنه‌ی خودمان) در HTML ساخته‌شده باید *مستقیم* به فایلی در dist برسد:
// صفحه با «/» پایانی و index.html، یا فایل با پسوند. پس نشانی بی «/»، نشانی قدیمی (صفحه‌ی meta-refresh) و مقصد غایب خطاست.
// پس از normalize-links اجرا شود (آن اصلاح‌پذیرها را اصلاح می‌کند؛ این آنچه مانده را می‌گیرد).
// ---------------------------------------------------------------------------
import { readFileSync, globSync, existsSync } from 'node:fs';
import { LEGACY_REDIRECTS, SITE_ORIGIN } from '../src/data/legacy-redirects.mjs';
import { allRedirects } from './variant-redirects.mjs';

/** @param {(path: string) => boolean} exists مسیر فایل نسبت به dist */
export function badLinks(html, exists, redirects = LEGACY_REDIRECTS) {
  const out = new Set();
  for (const [, raw] of html.matchAll(/<a\s[^>]*?\bhref=["']([^"']+)["']/gi)) {
    let href = raw.replace(/&amp;/g, '&');
    if (href === SITE_ORIGIN || href.startsWith(`${SITE_ORIGIN}/`)) href = href.slice(SITE_ORIGIN.length) || '/';
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    const path = decodeURI(href.replace(/[?#].*$/, ''));
    if (redirects[path.replace(/\/$/, '')]) out.add(`${raw} — نشانی قدیمی (۳۰۱)`);
    else if (path.endsWith('/')) { if (!exists(`${path}index.html`)) out.add(`${raw} — چنین صفحه‌ای ساخته نشده (۴۰۴)`); }
    else if (!/\.[a-z0-9]+$/i.test(path)) out.add(`${raw} — بی «/» پایانی (۳۰۱)`);
    else if (!exists(path)) out.add(`${raw} — چنین فایلی در خروجی نیست (۴۰۴)`);
  }
  return [...out];
}

if (process.argv.includes('--self-test')) {
  const has = (p) => ['/index.html', '/about/index.html', '/catalogs/files/a.pdf'].includes(p);
  const old = Object.keys(LEGACY_REDIRECTS)[0];
  const cases = [
    ['/about/', 0], ['/', 0], [SITE_ORIGIN, 0], ['/about/#team', 0], ['/catalogs/files/a.pdf', 0], ['https://admin.craneyadak.com/x', 0], ['tel:021', 0], ['//cdn.ir/x', 0],
    ['/about', 1], [`${SITE_ORIGIN}/about`, 1], ['/missing/', 1], ['/catalogs/files/gone.pdf', 1], [`${old}/`, 1], [old, 1],
  ];
  // مدل صفحه‌ی مشترک: پیوند به نشانی قدیمی‌اش خطاست، حتی اگر فایلش مانده باشد.
  cases.push(['/about/', 1, { '/about': '/' }]);
  const wrong = cases.filter(([href, want, map]) => badLinks(`<a class="x" href="${href}">x</a>`, has, map).length !== want);
  if (wrong.length) { console.error('✗ خودآزمون پیوند داخلی:', wrong); process.exit(1); }
  console.log(`✅ خودآزمون پیوند داخلی گذشت (${cases.length} ورودی، ۷ خراب).`);
  process.exit(0);
}

const dist = process.argv[2] || 'dist';
const pages = globSync(`${dist}/**/*.html`);
if (!pages.length) { console.error(`❌ در ${dist} هیچ HTML نیست — پس از build اجرا شود.`); process.exit(1); }
const redirects = allRedirects(dist);
const seen = new Map();
const exists = (p) => { if (!seen.has(p)) seen.set(p, existsSync(dist + p)); return seen.get(p); };
const problems = new Map();
for (const f of pages) for (const b of badLinks(readFileSync(f, 'utf8'), exists, redirects)) problems.set(b, [...(problems.get(b) ?? []), f.slice(dist.length)]);
if (problems.size) {
  console.error(`❌ ${problems.size} پیوند داخلی به ۳۰۱ یا ۴۰۴ می‌رسد:`);
  for (const [b, where] of [...problems].slice(0, 30)) console.error(`   • ${b} — در ${where.slice(0, 3).join('، ')}${where.length > 3 ? ` و ${where.length - 3} صفحه‌ی دیگر` : ''}`);
  process.exit(1);
}
console.log(`✅ پیوندهای داخلی ${pages.length} صفحه همه مستقیم به صفحه یا فایل موجود می‌رسند.`);
