#!/usr/bin/env node
// scripts/verify-deploy.mjs  [site-origin]
// ---------------------------------------------------------------------------
// پس از هر انتشار، رفتار *واقعی* سرور را می‌سنجد (نه فایل‌های dist): ۳۰۱ واقعی،
// HTTPS، اسلش پایانی، ۴۰۴، و اینکه فایل‌های داخلی از بیرون خوانده نمی‌شوند.
// چرا: build فقط فایل می‌سازد؛ اینکه Apache واقعاً آن را اجرا کرده یا نه (فایل مخفی
// آپلود شد؟ AllowOverride روشن است؟) فقط از بیرون معلوم می‌شود. منطق خالص است و با
// پاسخ‌های ساختگی آزمون می‌شود (verify-deploy.test.mjs).
// ---------------------------------------------------------------------------
import { pathToFileURL } from 'node:url';
import { LEGACY_REDIRECTS, SITE_ORIGIN } from '../src/data/legacy-redirects.mjs';
import { SECURITY_HEADERS, HTML_MAX_AGE, NO_LISTING_DIRS } from './generate-htaccess.mjs';

/** سرتیتر src/pages/404.astro — اگر آن‌جا عوض شد، آزمون verify-deploy.test.mjs می‌افتد. */
export const NOT_FOUND_TEXT = 'این صفحه پیدا نشد';

/** @returns {{ name: string, url: string, redirect: 'manual'|'follow', check: (r: {status:number, location:string, body:string}) => string|null }[]} */
export function buildChecks(origin = SITE_ORIGIN) {
  const checks = [];
  const host = new URL(origin).host;

  checks.push({
    name: 'صفحه‌ی اصلی ۲۰۰ و canonical درست',
    url: `${origin}/`,
    redirect: 'follow',
    check: (r) =>
      r.status !== 200
        ? `کد ${r.status} (انتظار ۲۰۰)`
        : r.body.includes(`rel="canonical" href="${origin}/"`)
          ? null
          : 'canonical صفحه‌ی اصلی پیدا نشد',
  });
  // ⚠️ نماد اینماد باید در HTML صفحه‌ی اصلی باشد: خزنده‌ی اینماد با کد نماد روی دامنه تأیید می‌کند.
  checks.push({
    name: 'نماد اینماد (قطعه‌کد رسمی) در صفحه‌ی اصلی',
    url: `${origin}/`,
    redirect: 'follow',
    check: (r) =>
      /trustseal\.enamad\.ir\/\?id=\d+&(?:amp;)?Code=[A-Za-z0-9]+/.test(r.body) && /referrerpolicy="origin"/.test(r.body) && /code="[A-Za-z0-9]+"/.test(r.body)
        ? null
        : 'قطعه‌کد اینماد (لینک trustseal، referrerpolicy، code) پیدا نشد',
  });
  for (const path of ['/robots.txt', '/sitemap-index.xml', '/sitemap-0.xml']) {
    checks.push({ name: `${path} ۲۰۰`, url: `${origin}${path}`, redirect: 'follow', check: (r) => (r.status === 200 ? null : `کد ${r.status}`) });
  }
  for (const [from, to] of Object.entries(LEGACY_REDIRECTS)) {
    const want = `${origin}${to}`;
    checks.push({
      name: `ریدایرکت ۳۰۱ ${from}`,
      url: `${origin}${from}`,
      redirect: 'manual',
      check: (r) => (r.status !== 301 ? `کد ${r.status} (انتظار ۳۰۱ واقعی)` : r.location === want ? null : `مقصد «${r.location}» (انتظار «${want}»)`),
    });
  }
  // ⚠️ قاعده‌های تازه‌ی .htaccess (۲۰ آذر ۱۴۰۵، Search Console): پرس‌وجوی ووکامرس قدیمی ۴۱۰، و /index.html یک ۳۰۱ به «/».
  checks.push({
    name: 'پرس‌وجوی ووکامرس قدیمی (/?add-to-cart=) → ۴۱۰',
    url: `${origin}/?add-to-cart=3513`,
    redirect: 'manual',
    check: (r) => (r.status === 410 ? null : `کد ${r.status} (انتظار ۴۱۰)`),
  });
  checks.push({
    name: 'پرس‌وجوی عادی (/contact/?brand=) سالم می‌ماند',
    url: `${origin}/contact/?brand=DEMAG`,
    redirect: 'manual',
    check: (r) => (r.status === 200 ? null : `کد ${r.status} (انتظار ۲۰۰)`),
  });
  checks.push({
    name: '/index.html → ۳۰۱ به «/»',
    url: `${origin}/index.html`,
    redirect: 'manual',
    check: (r) => (r.status !== 301 ? `کد ${r.status}` : r.location === `${origin}/` ? null : `مقصد «${r.location}»`),
  });
  checks.push({
    name: 'بدون اسلش پایانی → ۳۰۱ به نسخه‌ی با اسلش',
    url: `${origin}/about`,
    redirect: 'manual',
    check: (r) => (r.status !== 301 ? `کد ${r.status}` : r.location === `${origin}/about/` ? null : `مقصد «${r.location}»`),
  });
  checks.push({
    name: 'HTTP → HTTPS با یک ۳۰۱',
    url: `http://${host}/about/`,
    redirect: 'manual',
    check: (r) => (r.status !== 301 ? `کد ${r.status}` : r.location === `${origin}/about/` ? null : `مقصد «${r.location}»`),
  });
  checks.push({
    name: `www → ${host} با یک ۳۰۱`,
    url: `https://www.${host}/about/`,
    redirect: 'manual',
    check: (r) => (r.status !== 301 ? `کد ${r.status}` : r.location === `${origin}/about/` ? null : `مقصد «${r.location}»`),
  });
  checks.push({
    name: 'مسیر ناموجود ۴۰۴ (نه ۲۰۰ و نه ریدایرکت) با صفحه‌ی ۴۰۴ سایت',
    url: `${origin}/this-page-does-not-exist-verify/`,
    redirect: 'manual',
    // ⚠️ متن خود صفحه‌ی ما سنجیده می‌شود، نه «HTML بودن» (۳۰ آذر ۱۴۰۵، O89): CDN پارس‌پک صفحه‌ی ۴۰۴ ما را دور می‌اندازد و
    // صفحه‌ی انگلیسی خودش («Upstream Error») را می‌فرستد که آن هم اغلب نصفه می‌رسد. آزمون قبلی همان را «صفحه‌ی سایت»
    // می‌شمرد و سبز می‌داد. رفع: پنل پارس‌پک ← CDN ← «مدیریت صفحات خطا» ← «نمایش خطای سرور مقصد» روشن.
    // اگر این خطا برگشت، اول همان کلید را ببین.
    check: (r) =>
      r.status !== 404 ? `کد ${r.status} (انتظار ۴۰۴)`
      : r.body.includes(NOT_FOUND_TEXT) ? null
      : r.body.includes('Upstream Error') ? 'CDN صفحه‌ی خطای خودش را به‌جای صفحه‌ی ما می‌فرستد — پنل پارس‌پک ← «مدیریت صفحات خطا» ← «نمایش خطای سرور مقصد» روشن باشد (O89)'
      : 'بدنه‌ی ۴۰۴ صفحه‌ی سایت نیست',
  });
  // ⚠️ دارایی‌های هش‌دار و فونت باید کش یک‌ساله بگیرند (Lighthouse «cache lifetime»؛ بازدید دوم بدون شبکه).
  checks.push({
    name: 'فونت: Cache-Control یک‌ساله',
    url: `${origin}/fonts/Vazirmatn-fa2-400-900.woff2`,
    redirect: 'follow',
    check: (r) => (r.status !== 200 ? `کد ${r.status}` : /max-age=31536000/.test(r.cacheControl ?? '') ? null : `Cache-Control = «${r.cacheControl ?? ''}»`),
  });
  // ⚠️ این سه بررسی رفتار *LiteSpeed هاست* را می‌سنجند، نه Apache محلی: .htaccess روی Apache آزموده شده، ولی
  // اینکه سرور واقعی mod_headers/mod_expires را در ریشه اجرا می‌کند فقط از بیرون معلوم می‌شود.
  checks.push({
    name: 'هدرهای امنیتی (HSTS، nosniff، X-Frame-Options، Referrer-Policy)',
    url: `${origin}/`,
    redirect: 'follow',
    check: (r) => {
      const h = r.headers ?? {};
      for (const name of ['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy']) {
        const got = h[name.toLowerCase()] ?? '';
        if (got.toLowerCase() !== SECURITY_HEADERS[name].toLowerCase()) return `${name} = «${got}» (انتظار «${SECURITY_HEADERS[name]}»)`;
      }
      const hsts = /max-age=(\d+)/.exec(h['strict-transport-security'] ?? '');
      return hsts && Number(hsts[1]) >= 15552000 ? null : `Strict-Transport-Security = «${h['strict-transport-security'] ?? ''}» (انتظار دست‌کم شش ماه)`;
    },
  });
  checks.push({
    name: `کش HTML صریح و کوتاه (max-age=${HTML_MAX_AGE})`,
    url: `${origin}/about/`,
    redirect: 'follow',
    check: (r) => {
      const m = /max-age=(\d+)/.exec(r.cacheControl ?? '');
      if (!m) return `Cache-Control = «${r.cacheControl ?? ''}» — بدون max-age مرورگر کش اکتشافی می‌کند (ده‌ها ساعت کهنگی)`;
      return Number(m[1]) <= 3600 ? null : `max-age=${m[1]} برای HTML زیاد است (انتشار تازه دیده نمی‌شود)`;
    },
  });
  // ⚠️ پرس‌وجوی یکتا: نسخه‌ی کش‌شده‌ی CDN هدر build پیش را نشان می‌دهد، نه هدر سرور پس از این انتشار (۳ دی ۱۴۰۵).
  for (const file of ['/sitemap-0.xml', '/search-index.json']) {
    checks.push({
      name: `کش کوتاه ${file}`,
      url: `${origin}${file}?verify=${Date.now()}`,
      redirect: 'follow',
      check: (r) => {
        const m = /max-age=(\d+)/.exec(r.cacheControl ?? '');
        return m && Number(m[1]) <= 3600 ? null : `Cache-Control = «${r.cacheControl ?? ''}» — CDN نسخه‌ی کهنه را نگه می‌دارد`;
      },
    });
  }
  for (const dir of NO_LISTING_DIRS) {
    checks.push({
      name: `فهرست پوشه‌ی /${dir}/ بسته`,
      url: `${origin}/${dir}/`,
      redirect: 'manual',
      check: (r) => (r.status === 200 ? 'فهرست فایل‌ها از بیرون دیده می‌شود (Index of …)' : null),
    });
  }
  for (const path of ['/.htaccess', '/.ftp-deploy-sync-state.json']) {
    checks.push({
      name: `${path} از بیرون خوانده نشود`,
      url: `${origin}${path}`,
      redirect: 'manual',
      check: (r) => (r.status === 200 ? 'قابل‌خواندن است!' : null),
    });
  }
  return checks;
}

/**
 * بدنه را تا جایی که رسید می‌خواند. ⚠️ res.text() با قطع اتصال همه را دور می‌ریخت و فقط «terminated» می‌گفت؛ یعنی
 * نمی‌شد دید چه چیزی قطع شده است. ناقص‌بودن جدا گزارش می‌شود و برای هر آزمون بی هشدار هنوز خطاست.
 */
export async function readBody(res) {
  const chunks = [];
  try {
    for await (const c of res.body ?? []) chunks.push(c);
    return { body: Buffer.concat(chunks).toString('utf8'), cut: null };
  } catch (e) {
    return { body: Buffer.concat(chunks).toString('utf8'), cut: e instanceof Error ? e.message : String(e) };
  }
}

async function main() {
  const origin = (process.argv[2] || SITE_ORIGIN).replace(/\/$/, '');
  let failed = 0;
  for (const c of buildChecks(origin)) {
    let error;
    try {
      const res = await fetch(c.url, { redirect: c.redirect, headers: { 'user-agent': 'craneyadak-verify-deploy' } });
      const { body, cut } = (res.status === 200 || res.status === 404) && !/font|image/.test(res.headers.get('content-type') ?? '') ? await readBody(res) : { body: '', cut: null };
      const result = c.check({ status: res.status, location: res.headers.get('location') ?? '', body, cacheControl: res.headers.get('cache-control') ?? '', headers: Object.fromEntries(res.headers) });
      error = result ?? (cut ? `بدنه ناقص رسید: ${cut}` : null);
    } catch (e) {
      error = `اتصال ناموفق: ${e instanceof Error ? e.message : e}`;
    }
    console.log(`${error ? '❌' : '✅'} ${c.name}${error ? ` — ${error}` : ''}`);
    if (error) failed++;
  }
  if (failed) {
    console.error(`\n❌ ${failed} بررسی پس از انتشار ناموفق بود.`);
    process.exit(1);
  }
  console.log('\n✅ رفتار واقعی سرور با انتظار یکی است.');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
