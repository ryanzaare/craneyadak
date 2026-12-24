// scripts/verify-deploy.test.mjs — node scripts/verify-deploy.test.mjs
// هر بررسی هم با پاسخ درست (باید null) و هم با پاسخ خراب شناخته‌شده (باید خطا) آزموده می‌شود
// (قاعده‌ی ۶): بررسیِ کور «سبز» می‌شود در حالی که سرور خراب است.
import { readFileSync } from 'node:fs';
import { buildChecks, readBody, NOT_FOUND_TEXT } from './verify-deploy.mjs';
import { LEGACY_REDIRECTS } from '../src/data/legacy-redirects.mjs';

const O = 'https://craneyadak.com';
const checks = buildChecks(O);
const by = (part) => checks.filter((c) => c.name.includes(part));
let failed = 0;
const t = (name, got, wantError) => {
  const ok = wantError ? typeof got === 'string' && got.length > 0 : got === null;
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → ${JSON.stringify(got)}`}`);
  if (!ok) failed++;
};
const res = (status, location = '', body = '') => ({ status, location, body });

const enamad = by('اینماد')[0];
const seal = `<a referrerpolicy="origin" target="_blank" href="https://trustseal.enamad.ir/?id=8029676&amp;Code=abc123"><img referrerpolicy="origin" src="https://trustseal.enamad.ir/logo.aspx?id=8029676&Code=abc123" code="abc123"></a>`;
t('اینماد سالم', enamad.check(res(200, '', seal)), false);
t('اینماد: نبودن قطعه‌کد', enamad.check(res(200, '', '<html>')), true);
t('اینماد: بدون referrerpolicy', enamad.check(res(200, '', seal.replaceAll('referrerpolicy="origin"', ''))), true);
t('اینماد: بدون code', enamad.check(res(200, '', seal.replace(' code="abc123"', ''))), true);
const fontCache = by('فونت')[0];
t('کش فونت سالم', fontCache.check({ status: 200, location: '', body: '', cacheControl: 'public, max-age=31536000, immutable' }), false);
t('کش فونت: ۷ روزه', fontCache.check({ status: 200, location: '', body: '', cacheControl: 'max-age=604800' }), true);
t('کش فونت: بدون هدر', fontCache.check({ status: 200, location: '', body: '' }), true);
const home = by('صفحه‌ی اصلی')[0];
t('اصلی سالم', home.check(res(200, '', `<link rel="canonical" href="${O}/">`)), false);
t('اصلی ۵۰۰', home.check(res(500)), true);
t('اصلی با canonical بدون اسلش', home.check(res(200, '', `<link rel="canonical" href="${O}">`)), true);

for (const [from, to] of Object.entries(LEGACY_REDIRECTS)) {
  const c = by(`ریدایرکت ۳۰۱ ${from}`)[0];
  t(`301 ${from}`, c.check(res(301, `${O}${to}`)), false);
  t(`meta-refresh (۲۰۰) ${from} رد می‌شود`, c.check(res(200, '', '<meta http-equiv="refresh">')), true);
}
const first = by('ریدایرکت ۳۰۱')[0];
t('۳۰۲ به‌جای ۳۰۱', first.check(res(302, `${O}/x/`)), true);
t('مقصد اشتباه', first.check(res(301, `${O}/wrong/`)), true);

const slash = by('بدون اسلش پایانی')[0];
t('اسلش سالم', slash.check(res(301, `${O}/about/`)), false);
t('اسلش: ۲۰۰ (ریدایرکت ندارد)', slash.check(res(200)), true);

const https = by('HTTP → HTTPS')[0];
t('https سالم', https.check(res(301, `${O}/about/`)), false);
t('https: زنجیره‌ی دو مرحله‌ای (www میانی)', https.check(res(301, `https://www.craneyadak.com/about/`)), true);
t('https: ریدایرکت نشد', https.check(res(200)), true);

const www = by('www →')[0];
t('www سالم', www.check(res(301, `${O}/about/`)), false);
t('www: ۲۰۰', www.check(res(200)), true);

const nf = by('مسیر ناموجود')[0];
t('۴۰۴ سالم', nf.check(res(404, '', `<html><h1>${NOT_FOUND_TEXT} (۴۰۴)</h1></html>`)), false);
t('۴۰۴ با HTML بیگانه', nf.check(res(404, '', '<html><body>404</body></html>')), true);
t('۴۰۴ با صفحه‌ی خطای CDN = خطا', nf.check(res(404, '', '<html><title>Upstream Error - Not Found</title>')), true);
t('صفحه‌ی 404.astro همان متن را دارد', readFileSync('src/pages/404.astro', 'utf8').includes(NOT_FOUND_TEXT) ? null : 'متن نیست', false);
{
  const broken = { body: (async function* () { yield Buffer.from('<html>Upstream Error'); throw new Error('terminated'); })() };
  const r = await readBody(broken);
  t('بدنه‌ی قطع‌شده: بخش رسیده می‌ماند و ناقص‌بودن گزارش می‌شود', r.body.includes('Upstream Error') && r.cut === 'terminated' ? null : JSON.stringify(r), false);
}
t('soft-404 (۲۰۰)', nf.check(res(200, '', '<html>')), true);
t('۴۰۴ با بدنه‌ی خام آپاچی', nf.check(res(404, '', 'Not Found')), true);

const H = { 'x-content-type-options': 'nosniff', 'strict-transport-security': 'max-age=15552000', 'x-frame-options': 'SAMEORIGIN', 'referrer-policy': 'strict-origin-when-cross-origin' };
const sec = by('هدرهای امنیتی')[0];
t('هدرهای امنیتی سالم', sec.check({ status: 200, location: '', body: '', headers: H }), false);
for (const k of Object.keys(H)) {
  t(`هدر امنیتی: بدون ${k}`, sec.check({ status: 200, location: '', body: '', headers: { ...H, [k]: undefined } }), true);
}
t('هدر امنیتی: HSTS کوتاه (یک ساعت)', sec.check({ status: 200, location: '', body: '', headers: { ...H, 'strict-transport-security': 'max-age=3600' } }), true);
t('هدرهای امنیتی: پاسخ بدون هیچ هدر', sec.check({ status: 200, location: '', body: '' }), true);
const htmlCache = by('کش HTML')[0];
t('کش HTML سالم', htmlCache.check({ status: 200, location: '', body: '', cacheControl: 'max-age=600' }), false);
t('کش HTML: بدون هدر (کش اکتشافی مرورگر)', htmlCache.check({ status: 200, location: '', body: '', cacheControl: '' }), true);
t('کش HTML: یک‌ساله', htmlCache.check({ status: 200, location: '', body: '', cacheControl: 'public, max-age=31536000, immutable' }), true);
for (const file of ['/sitemap-0.xml', '/search-index.json']) {
  const c = by(`کش کوتاه ${file}`)[0];
  t(`${file} کش ۱۰ دقیقه`, c.check({ status: 200, location: '', body: '', cacheControl: 'max-age=600' }), false);
  t(`${file} بی هدر (CDN کهنه نگه می‌دارد)`, c.check({ status: 200, location: '', body: '', cacheControl: '' }), true);
  t(`${file} یک‌ساله`, c.check({ status: 200, location: '', body: '', cacheControl: 'max-age=31536000' }), true);
}
for (const dir of ['/fonts/', '/_astro/', '/pagefind/']) {
  const c = by(`فهرست پوشه‌ی ${dir}`)[0];
  t(`${dir} بسته (۴۱۰)`, c.check(res(410)), false);
  t(`${dir} بسته (۴۰۳)`, c.check(res(403)), false);
  t(`${dir} فهرست باز (۲۰۰)`, c.check(res(200, '', '<title>Index of /fonts/</title>')), true);
}

for (const path of ['/.htaccess', '/.ftp-deploy-sync-state.json']) {
  const c = by(path)[0];
  t(`${path} بسته`, c.check(res(403)), false);
  t(`${path} باز است`, c.check(res(200)), true);
}
for (const p of ['/robots.txt', '/sitemap-index.xml']) {
  const c = by(p)[0];
  t(`${p} ۲۰۰`, c.check(res(200)), false);
  t(`${p} ۴۰۴`, c.check(res(404)), true);
}

if (failed) {
  console.error(`\n❌ ${failed} مورد ناموفق`);
  process.exit(1);
}
console.log('\nهمه‌ی آزمون‌های verify-deploy گذشت.');
