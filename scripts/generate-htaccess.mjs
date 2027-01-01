#!/usr/bin/env node
// scripts/generate-htaccess.mjs  [dist-dir]
// ---------------------------------------------------------------------------
// dist/.htaccess برای cPanel/Apache: 301 واقعی + HTTPS + www→بدون‌www + 404.
//
// ⚠️ خروجی استاتیک Astro برای ریدایرکت فقط meta-refresh (کد 200) می‌سازد و
// public/_redirects قالب Netlify است که Apache نمی‌خواند. این فایل تنها راه
// 301 واقعی روی هاست فعلی است. از src/data/legacy-redirects.mjs ساخته می‌شود
// (تنها منبع دستی)، نه از فهرست دستی دوم که واگرا شود. مدل‌های صفحه‌ی مشترک از وردپرس: variant-redirects.mjs.
//
// ⚠️ هر ریدایرکت مستقیم به نشانی نهایی کامل (https + بدون www + با «/») می‌رود:
// یک مرحله، نه زنجیره‌ی «http→https→www→بدون /→با /».
//
// ⚠️ شرط HTTPS به X-Forwarded-Proto هم نگاه می‌کند: پشت Cloudflare/پروکسی،
// %{HTTPS} همیشه off است و بدون این شرط حلقه‌ی ریدایرکت بی‌پایان می‌شود.
// ---------------------------------------------------------------------------
import { writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { LEGACY_REDIRECTS, LEGACY_WILDCARDS, SITE_ORIGIN } from '../src/data/legacy-redirects.mjs';
import { allRedirects } from './variant-redirects.mjs';

const escapeRe = (p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * فایل‌های کوچک .htaccess داخل پوشه‌ها: هدر کش بلندمدت. چرا فایل جدا داخل پوشه، نه
 * FilesMatch در فایل ریشه: پوشه‌ی /_astro/ نام‌هایش هش‌دار است (تغییر محتوا = نام تازه) پس
 * یک‌ساله و immutable امن است؛ ولی /fonts/ نام ثابت دارد و فایل ریشه نمی‌تواند این دو را
 * بدون <If> (که همه‌ی سرورها پشتیبانی نمی‌کنند) از هم جدا کند.
 */
export const CACHE_DIRS = {
  '_astro': 'public, max-age=31536000, immutable',
  fonts: 'public, max-age=31536000, immutable',
};

/**
 * هدرهای امنیتی همه‌ی پاسخ‌ها. تا ۱۹ آبان ۱۴۰۵ سایت زنده *هیچ‌کدام* را نمی‌فرستاد (سنجیده با fetch روی
 * craneyadak.com). هیچ‌کدام رفتار صفحه را عوض نمی‌کند:
 *  • HSTS شش‌ماهه، بدون includeSubDomains (admin.craneyadak.com جدا می‌ماند) و بدون preload (برگشت‌ناپذیر است).
 *  • nosniff: مرورگر نوع فایل را حدس نزند.
 *  • X-Frame-Options: سایت داخل iframe دامنه‌ی دیگر باز نشود (کلیک‌دزدی روی پرداخت/حساب). فاکتور خود سایت srcdoc
 *    است و نقشه‌ی تماس iframe *خروجی* — این هدر به هیچ‌کدام کاری ندارد.
 *  • Permissions-Policy: سایت دوربین/میکروفون/موقعیت نمی‌خواهد؛ iframe نقشه هم نگیرد.
 * ⚠️ `Header set` نه `Header always set`: همین شکل در .htaccess پوشه‌ی /fonts/ روی LiteSpeed هاست کار می‌کند
 * (verify-deploy آن را می‌سنجد)؛ شکل always روی این سرور آزموده نشده است.
 * ⚠️ CSP عمداً نیست: CSS و اسکریپت‌های inline (inlineStylesheets: 'always'، JSON-LD، نماد اینماد) بدون nonce
 * زیر CSP سخت‌گیر می‌شکنند و سایت استاتیک nonce ندارد.
 */
export const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=15552000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

/**
 * عمر کش HTML به ثانیه. ⚠️ چرا لازم است: سرور برای HTML هیچ Cache-Control نمی‌فرستاد، پس مرورگر «کش اکتشافی»
 * می‌کرد: ۱۰٪ از سنّ Last-Modified. صفحه‌ای که دو هفته دست نخورده بود ~۳۳ ساعت بدون پرسیدن از سرور از کش می‌آمد —
 * یعنی پس از انتشار، بازدیدکننده‌ی برگشتی (و خود کارفرما) تا یک روز و نیم نسخه‌ی قدیمی را می‌دید، با اسکریپت‌های
 * هش‌داری که دیگر روی سرور نیستند. ۱۰ دقیقه: prefetch «tap» هنوز ناوبری آنی می‌دهد و کهنگی سقف دارد.
 */
export const HTML_MAX_AGE = 600;

/**
 * فایل‌های متنی با نام ثابت که هر انتشار عوضشان می‌کند: sitemap، نمایه‌ی جستجو، robots و manifest.
 * ⚠️ ۳ دی ۱۴۰۵: این‌ها هیچ Cache-Control نداشتند و CDN نسخه‌ی کهنه را نگه می‌داشت؛ پس از ادغام گیرنده‌های ساگا، گوگل در
 * sitemap-0.xml دو نشانی ۳۰۱‌شده را می‌دید و صفحه‌ی تازه را نه، در حالی که فایل روی سرور درست بود.
 */
export const SHORT_CACHE_TYPES = ['text/html', 'application/xml', 'text/xml', 'application/json', 'text/plain'];

/** پارامترهای پرس‌وجوی سایت پیشین (ووکامرس/وردپرس) که ۴۱۰ می‌گیرند. فقط در شروع یا پس از & (نه زیررشته). */
export const LEGACY_QUERY_GONE = '(^|&)(add-to-cart|wc-ajax|page_id)=';

/** پوشه‌های دارایی که index ندارند: LiteSpeed فهرست فایل‌هایشان را نشان می‌داد («Index of /fonts/» روی سایت زنده). */
export const NO_LISTING_DIRS = ['_astro', 'fonts', 'pagefind'];

export function buildCacheHtaccess(value) {
  return `# تولیدشده توسط scripts/generate-htaccess.mjs — دستی ویرایش نکنید.
<IfModule mod_headers.c>
Header set Cache-Control "${value}"
</IfModule>
`;
}

export function buildHtaccess(redirects = LEGACY_REDIRECTS, wildcards = LEGACY_WILDCARDS, origin = SITE_ORIGIN) {
  const host = new URL(origin).host;
  const lines = [
    '# تولیدشده توسط scripts/generate-htaccess.mjs — دستی ویرایش نکنید.',
    '# منبع ریدایرکت‌ها: src/data/legacy-redirects.mjs',
    '',
    '<IfModule mod_rewrite.c>',
    'RewriteEngine On',
    '# HTTP → HTTPS (پشت پروکسی X-Forwarded-Proto را هم می‌خواند). /.well-known/ مستثناست:',
    '# تمدید خودکار SSL (AutoSSL/ACME) آن مسیر را روی HTTP می‌خواند و ریدایرکت ممکن است آن را بشکند.',
    'RewriteCond %{REQUEST_URI} !^/\\.well-known/ [NC]',
    'RewriteCond %{HTTPS} !=on',
    'RewriteCond %{HTTP:X-Forwarded-Proto} !https [NC]',
    `RewriteRule ^ ${origin}%{REQUEST_URI} [L,R=301]`,
    '# www → بدون www',
    `RewriteCond %{HTTP_HOST} ^www\\.${escapeRe(host)}$ [NC]`,
    `RewriteRule ^ ${origin}%{REQUEST_URI} [L,R=301]`,
    '# نشانی‌های پرس‌وجوی ووکامرس/وردپرسِ سایت پیشین → ۴۱۰ (Search Console، ۲۰ آذر ۱۴۰۵: /?add-to-cart=… «Duplicate without',
    '# user-selected canonical»، /?wc-ajax=… «Crawled - currently not indexed»، /?page_id=3334 «Not found»). سایت استاتیک',
    '# پرس‌وجو را نادیده می‌گیرد و همان صفحه‌ی اصلی را ۲۰۰ می‌داد — نسخه‌ی تکراری صفحه‌ی اصلی. هیچ‌کدام از این پارامترها',
    '# در سایت فعلی به کار نمی‌رود (فروشگاه زرین‌پال است، نه ووکامرس).',
    `RewriteCond %{QUERY_STRING} ${LEGACY_QUERY_GONE}`,
    'RewriteRule ^ - [G]',
    '# /index.html و /x/index.html → پوشه با «/» (یک ۳۰۱). THE_REQUEST فقط درخواست بیرونی را می‌بیند؛ بدون آن، سرو',
    '# داخلی index.html توسط DirectoryIndex هم ریدایرکت می‌شد و حلقه می‌ساخت. (۲۰ آذر ۱۴۰۵: /index.html ۲۰۰ می‌داد —',
    '# نسخه‌ی تکراری صفحه‌ی اصلی، هم‌زمان با «Google chose different canonical than user» برای «/».)',
    'RewriteCond %{THE_REQUEST} \\s/+(.*/)?index\\.html[\\s?] [NC]',
    `RewriteRule ^(.*/)?index\\.html$ ${origin}/$1 [L,R=301,NC]`,
    '</IfModule>',
    '',
    '<IfModule mod_alias.c>',
  ];
  for (const [from, to] of Object.entries(redirects)) {
    const fromClean = from.replace(/\/$/, '');
    const pattern = wildcards.includes(fromClean) ? `^${escapeRe(fromClean)}(/.*)?$` : `^${escapeRe(fromClean)}/?$`;
    lines.push(`RedirectMatch 301 ${pattern} ${origin}${to}`);
  }
  // فایل وضعیت انتشار FTP (فهرست همه‌ی فایل‌های سایت) از بیرون قابل‌خواندن نباشد.
  lines.push('# فایل وضعیت GitHub Actions (SamKirkland/FTP-Deploy-Action) از بیرون 410 شود', 'RedirectMatch gone ^/\\.ftp-deploy-sync-state\\.json$');
  // باقی‌مانده‌ی نام موقت آپلود، اگر انتشاری وسط کار بمیرد (TMP_SUFFIX در ftp-sync.mjs).
  lines.push('RedirectMatch gone \\.ftp-tmp$');
  // ⚠️ `gone` (۴۱۰) نه `Options -Indexes`: Options در .htaccess به AllowOverride وابسته است و خطایش ۵۰۰ روی *کل*
  // سایت است؛ `RedirectMatch gone` همان دستوری است که خط بالا را روی همین سرور اجرا می‌کند. ۴۱۰ ضمناً صفحه‌های
  // «Index of …» را که شاید ایندکس شده باشند زودتر از ۴۰۴ از گوگل بیرون می‌برد.
  lines.push('# فهرست پوشه‌های دارایی (Index of /fonts/ …) بسته شود', `RedirectMatch gone ^/(${NO_LISTING_DIRS.map(escapeRe).join('|')})(/.*)?/$`);
  lines.push('</IfModule>', '');
  lines.push('<IfModule mod_headers.c>', ...Object.entries(SECURITY_HEADERS).map(([k, v]) => `Header set ${k} "${v}"`), '</IfModule>', '');
  lines.push(
    '# HTML، XML، JSON و txt: کش کوتاه و صریح (بدون این، مرورگر تا ده‌ها ساعت نسخه‌ی قدیمی را نشان می‌دهد)',
    '<IfModule mod_expires.c>',
    'ExpiresActive On',
    ...SHORT_CACHE_TYPES.map((t) => `ExpiresByType ${t} "access plus ${HTML_MAX_AGE} seconds"`),
    '</IfModule>',
    '',
  );
  lines.push('ErrorDocument 404 /404.html', '');
  return lines.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = process.argv[2] || 'dist';
  if (!existsSync(dist)) {
    console.error(`❌ پوشه‌ی ${dist} نیست — پس از build اجرا شود.`);
    process.exit(1);
  }
  const redirects = allRedirects(dist);
  writeFileSync(`${dist}/.htaccess`, buildHtaccess(redirects));
  for (const [dir, value] of Object.entries(CACHE_DIRS)) {
    if (existsSync(`${dist}/${dir}`)) writeFileSync(`${dist}/${dir}/.htaccess`, buildCacheHtaccess(value));
  }
  console.log(`✅ ${dist}/.htaccess ساخته شد — ${Object.keys(redirects).length} ریدایرکت ۳۰۱ (${Object.keys(redirects).length - Object.keys(LEGACY_REDIRECTS).length} مدلِ صفحه‌ی مشترک) + HTTPS + www + 404 + ${Object.keys(SECURITY_HEADERS).length} هدر امنیتی + کش HTML ${HTML_MAX_AGE} ثانیه.`);
}
