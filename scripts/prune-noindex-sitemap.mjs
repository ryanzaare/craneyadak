#!/usr/bin/env node
// scripts/prune-noindex-sitemap.mjs  [dist-dir]
// ---------------------------------------------------------------------------
// نشانی صفحه‌هایی که متای robots آن‌ها noindex است از sitemap برداشته می‌شود.
//
// چرا: فیلتر sitemap در astro.config فقط نشانی را می‌بیند، نه اینکه صفحه
// «امروز» noindex شده (مثلاً دسته‌ی بدون محصول). با هر build همین‌جا از روی
// HTML واقعی تصمیم گرفته می‌شود؛ وقتی محصول اضافه شد و noindex برداشته شد،
// نشانی خودکار برمی‌گردد — هیچ فهرست دستی برای فراموش‌شدن نیست.
//
// ⚠️ فهرست برداشته‌شده‌ها *هر بار* چاپ می‌شود. عمداً: «دسته‌های خالی noindex‌اند»
// قراردادی موقت است (تصمیم کارفرما، ۷ مهر ۱۴۰۵) و پیش از انتشار عمومی باید
// دوباره سنجیده شود. `INDEX_EMPTY_CATEGORIES=1 npm run build` همه را ایندکس‌پذیر می‌کند.
// ---------------------------------------------------------------------------
import { readFileSync, writeFileSync, existsSync, globSync } from 'node:fs';
import path from 'node:path';
import { sitemapLastmod, addSitemapLastmod, pageLastmod, isHubPage } from './build-audit.mjs';

const dist = process.argv[2] || 'dist';
const maps = globSync(`${dist}/sitemap-*.xml`).filter((f) => !f.endsWith('sitemap-index.xml'));
if (!maps.length) {
  console.error(`❌ هیچ sitemap در ${dist} نیست — پس از build اجرا شود.`);
  process.exit(1);
}

const BLOCK = /<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g;
const pageOf = (loc) => {
  const rel = decodeURIComponent(new URL(loc).pathname).replace(/^\/+/, '');
  const file = rel === '' || rel.endsWith('/') ? path.join(dist, rel, 'index.html') : path.join(dist, rel);
  const target = existsSync(file) ? file : path.join(dist, rel, 'index.html');
  return { rel, html: existsSync(target) ? readFileSync(target, 'utf8') : '' };
};
const isNoindex = (html) => /<meta[^>]+name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html);

// گذر اول: تاریخ واقعی هر صفحه‌ی تاریخ‌دار (محصول/مقاله/حقوقی) که در sitemap می‌ماند. صفحه‌های فهرستی در
// گذر دوم از روی همین جدول تاریخ می‌گیرند؛ ترتیب نشانی‌ها در sitemap مهم نیست.
// ⚠️ صفحه‌ی فهرستی خودش در این جدول نمی‌آید: برند تاریخ دارد، و اگر شمرده می‌شد ویرایش متن یک برند همه‌ی صفحه‌هایی را که
// فقط نامش را لینک کرده‌اند «تازه» نشان می‌داد.
const datesByPath = new Map();
for (const map of maps) {
  for (const [, loc] of readFileSync(map, 'utf8').matchAll(BLOCK)) {
    const { rel, html } = pageOf(loc);
    const d = !isHubPage(rel) && !isNoindex(html) && sitemapLastmod(html);
    if (d) datesByPath.set(new URL(loc).pathname, d);
  }
}

const pruned = [];
let kept = 0;
let dated = 0;
let hubs = 0;
for (const map of maps) {
  const xml = readFileSync(map, 'utf8');
  const out = xml.replace(BLOCK, (block, loc) => {
    const { rel, html } = pageOf(loc);
    if (isNoindex(html)) {
      pruned.push(loc);
      return '';
    }
    kept++;
    // lastmod فقط از تاریخ واقعی: خود صفحه، و برای صفحه‌ی فهرستی تازه‌ترینِ خودش و محصول/مقاله‌ی پیوندشده در <main> آن. بقیه (درباره، تماس…) بی lastmod می‌مانند — دلیل در build-audit.mjs.
    const withDate = addSitemapLastmod(block, pageLastmod(rel, html, datesByPath));
    if (withDate !== block) dated++;
    if (isHubPage(rel) && withDate !== block) hubs++;
    return withDate;
  });
  if (out !== xml) writeFileSync(map, out);
}

console.log(`✅ sitemap: ${kept} نشانی ایندکس‌پذیر (${dated} با lastmod واقعی، ${hubs} از آن‌ها صفحه‌ی فهرستی)؛ ${pruned.length} نشانی noindex برداشته شد.`);
// ⚠️ هر نوع صفحه‌ی noindex جدا چاپ می‌شود تا «صفحه‌ی ناقص» دیده شود نه فراموش.
// دلیل ناقص‌بودن هر محصول در لاگ `[seo]` مرحله‌ی واکشی هست (src/lib/indexability.ts).
for (const [label, re] of [
  ['دسته', /\/categories\//],
  ['برند', /\/brands\/[^/]+\/$/],
  ['محصول', /\/products\/[^/]+\/$/],
]) {
  const list = pruned.filter((u) => re.test(u));
  if (!list.length) continue;
  console.log(`⚠️ ${list.length} ${label}ی ناقص/خالی noindex است (موقت؛ با کامل‌شدن خودکار ایندکس می‌شود):`);
  for (const u of list) console.log(`   • ${u}`);
}
