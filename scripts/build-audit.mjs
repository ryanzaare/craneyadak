// scripts/build-audit.mjs
// ---------------------------------------------------------------------------
// توابع خالص ممیزی خروجی build (بدون خواندن دیسک) تا با ورودی خراب آزمون شوند
// (scripts/build-audit.test.mjs — قاعده‌ی ۶ پروژه). اجرا: check-build-audit.mjs.
//
// چهار بررسی، هر کدام برای یک شکست واقعی یا محتمل:
//   ۱) ماتریس مسیرها: مسیر ابزاری (account/checkout/track/search/thank-you/demo) نباید
//      ایندکس‌پذیر شود؛ صفحه‌ی ایندکس‌پذیر باید در sitemap باشد.
//   ۲) یکتایی متا: عنوان یا توضیح تکراریِ صفحه‌های ایندکس‌پذیر (پس از برش ۶۰/۱۵۸
//      کاراکتری، دو محصول با نام‌های بلند مشابه می‌توانند یکسان شوند).
//   ۳) اسکیمای محصول: name = H1 دیده‌شده، SKU/برند/کد OEM در متن دیده‌شده. اسکیمای
//      بی‌پشتوانه در متن خلاف قاعده‌ی داده‌ی ساختاریافته و قاعده‌ی «هرگز نساز» است.
//   ۴) کوچک‌شدن بی‌صدا: وردپرس پاسخ ناقص بدهد، build سبز می‌شود و سایت کوچک‌تر.
// ---------------------------------------------------------------------------

export const SITE_ORIGIN = 'https://craneyadak.com';

const decode = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const squash = (s) => decode(s).replace(/\s+/g, ' ').trim();

/** مسیر URL از مسیر فایل داخل dist: 'about/index.html' → '/about/'. */
export function routeOf(relFile) {
  const f = relFile.split('\\').join('/');
  if (f === 'index.html') return '/';
  if (f.endsWith('/index.html')) return `/${f.slice(0, -'index.html'.length)}`;
  return `/${f}`;
}

export function parsePage(route, html) {
  const meta = (name) => {
    const m = new RegExp(`<meta[^>]+name=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i').exec(html);
    return m ? decode(m[1]).trim() : '';
  };
  const noHtmlTag = !/<html[\s>]/i.test(html);
  const jsonld = [];
  for (const [, body] of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(body);
      jsonld.push(...(Array.isArray(j) ? j : j['@graph'] ? j['@graph'] : [j]));
    } catch {
      jsonld.push({ '@type': '__invalid__' });
    }
  }
  return {
    route,
    isRedirect: /http-equiv=["']refresh["']/i.test(html) || noHtmlTag,
    noindex: /noindex/i.test(meta('robots')),
    canonical: /<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i.exec(html)?.[1] ?? '',
    title: squash(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? ''),
    description: squash(meta('description')),
    h1: squash((/<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1] ?? '').replace(/<[^>]+>/g, ' ')),
    text: squash(html.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')),
    jsonld,
    productLinks: [...new Set([...html.matchAll(/href=["']\/products\/([^"'\/?#]+)\/["']/g)].map((m) => `/products/${m[1]}/`))],
    // لینک‌های داخلی به صفحه‌های فهرست (دسته/برند) — برای هاب‌ها که «یک گام» تا محصول فاصله دارند.
    listingLinks: [...new Set([...html.matchAll(/href=["'](\/(?:categories|brands)\/[^"'?#]*)["']/g)].map((m) => (m[1].endsWith('/') ? m[1] : `${m[1]}/`)))],
    // واژه‌های متن واقعی صفحه (بلوک‌های محتوا)، نه قالب، منو یا کارت‌ها: ContentBlocks.astro هر بخش را با data-content-block نشان می‌زند.
    contentWords: [...html.matchAll(/<section\b[^>]*\bdata-content-block\b[^>]*>([\s\S]*?)<\/section>/gi)]
      .map((m) => squash(m[1].replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).split(' ').filter(Boolean).length)
      .reduce((a, b) => a + b, 0),
    contentImages: [...html.matchAll(/<section\b[^>]*\bdata-content-block\b[^>]*>([\s\S]*?)<\/section>/gi)].reduce((n, m) => n + (m[1].match(/<img\b/gi)?.length ?? 0), 0),
    contentLinks: [...html.matchAll(/<section\b[^>]*\bdata-content-block\b[^>]*>([\s\S]*?)<\/section>/gi)].flatMap((m) => [...m[1].matchAll(/<a\b[^>]*\bhref=["'](\/[^"'?#]*)["']/gi)].map((x) => slash(x[1]))),
    authenticity: /data-authenticity=["'](original|non_original)["']/.exec(html)?.[1] ?? '',
  };
}

const slash = (h) => (h.endsWith('/') ? h : `${h}/`);
/**
 * ⚠️ متن هیچ صفحه‌ای به خودش لینک نمی‌دهد (۲۲ آذر ۱۴۰۵). محافظ src/lib/autolink.ts به‌خاطر یک «/» پایانی بی‌اثر بود و سه صفحه به
 * خودشان لینک می‌دادند؛ چون روی خود تابع آزمونی نبود، این‌جا از خروجی واقعی سنجیده می‌شود. لنگر (#) مجاز است.
 */
export function selfLinkProblems(pages) {
  return pages.filter((p) => !p.isRedirect && (p.contentLinks ?? []).includes(p.route)).map((p) => `${p.route}: متن صفحه به خود همین صفحه لینک می‌دهد`);
}

const UTILITY = ['/account/', '/checkout/', '/track/', '/search/', '/thank-you/', '/products/demo-'];
const isUtility = (route) => UTILITY.some((p) => route.startsWith(p));
/** صفحه‌ای که باید در ایندکس بیاید: نه ریدایرکت، نه 404، نه noindex. */
export const isIndexable = (p) => !p.isRedirect && !p.noindex && p.route !== '/404.html' && p.route !== '/404/';

const LISTING = [/^\/brands\/$/, /^\/brands\/[^/]+\/$/, /^\/categories\/$/, /^\/categories\/[^/]+\/$/, /^\/categories\/[^/]+\/[^/]+\/$/, /^\/products\/$/];

/**
 * ⚠️ سیاست کارفرما (۱۹ مهر ۱۴۰۵): برند/دسته/سیلو/فهرست فقط با «محصولِ کامل» ایندکس‌پذیرند. این نگهبان از *خروجی واقعی* می‌سنجد
 * (نه از منطق خود src/lib/indexability.ts که ممکن است خودش باگ داشته باشد): صفحه‌ی فهرستِ ایندکس‌پذیر باید به دست‌کم یک
 * صفحه‌ی محصولِ ایندکس‌پذیر لینک بدهد. `allowEmpty` = INDEX_EMPTY_CATEGORIES=1 (بازنویسی عمدی).
 */
/**
 * ⚠️ هاب‌ها (۲۴ آبان ۱۴۰۵): /categories/، /brands/ و سیلوی /categories/<x>/ به دسته/برند لینک می‌دهند، نه مستقیم به محصول.
 * با اولین محصول کامل (SAGA1-L12) ایندکس‌پذیر شدند — درست، چون محصول یک کلیک دورتر است — ولی این نگهبان فقط لینک مستقیم
 * محصول را می‌شمرد و انتشار را چهار شب پشت سر هم (۲۱ تا ۲۴ آبان) شکست. برای هاب، لینک به یک صفحه‌ی فهرستِ ایندکس‌پذیر که
 * *خودش* لینک مستقیم محصول ایندکس‌پذیر دارد کافی است — دقیقاً یک گام، نه زنجیره، تا «هاب → هاب خالی» از قلم نیفتد.
 * دسته‌ی برگ، صفحه‌ی برند و /products/ همچنان لینک مستقیم می‌خواهند.
 */
const HUB = [/^\/categories\/$/, /^\/brands\/$/, /^\/categories\/[^/]+\/$/];

/**
 * ⚠️ برند با پروفایل کامل (۲۲ آذر ۱۴۰۵، O18): /brands/<x>/ بدون محصول هم ایندکس‌پذیر است اگر *روی خود صفحه* دست‌کم این تعداد واژه و تصویر
 * محتوا دیده شود. فقط برگ برند؛ دسته و هاب همچنان محصول می‌خواهند. عددها همان THRESHOLDS.brandWords و brandImages در src/lib/indexability.ts است.
 */
export const BRAND_PROFILE_WORDS = 150;
export const BRAND_PROFILE_IMAGES = 3;
const BRAND_LEAF = /^\/brands\/[^/]+\/$/;

/**
 * ⚠️ دسته‌ی محتوا-محور (۲۸ آذر ۱۴۰۵، تصمیم صریح کارفرما: «Add exception»): فقط نامک‌های این فهرست بی محصول ایندکس‌پذیرند، و
 * فقط اگر *روی خود صفحه* ≥ ۳۰۰ واژه و ≥ ۳ تصویر در بلوک‌های محتوا دیده شود. کپی عمدیِ CONTENT_CATEGORIES در
 * src/lib/indexability.ts است تا نگهبان از منطق همان فایل مستقل بماند. دسته‌ی دیگر و سیلو همچنان محصول می‌خواهند.
 */
export const CONTENT_CATEGORIES = ['electric-chain-hoist', 'wire-rope-hoist', 'control-switch', 'gearbox-motor', 'crane-hook', 'brake-magnet', 'loading-equipment', 'wire-rope', 'brake-wheel-disc', 'rectifier', 'manual-chain-hoist', 'rope-guide', 'contactor', 'microswitch'];
export const CONTENT_CATEGORY_WORDS = 300;
export const CONTENT_CATEGORY_IMAGES = 3;
/** ⚠️ سیلوی محتوا-محور (کارفرما، ۷ دی ۱۴۰۵، O108): کپی عمدی CONTENT_SILOS در src/lib/indexability.ts، با همان حد واژه و تصویر. */
export const CONTENT_SILOS = ['lifting-rigging', 'brake'];
const SILO_PAGE = /^\/categories\/([^/]+)\/$/;
const CATEGORY_LEAF = /^\/categories\/[^/]+\/([^/]+)\/$/;

export function emptyListingProblems(pages, { allowEmpty = false } = {}) {
  if (allowEmpty) return [];
  const indexableProducts = new Set(pages.filter((p) => /^\/products\/[^/]+\/$/.test(p.route) && isIndexable(p) && !isUtility(p.route)).map((p) => p.route));
  const direct = (p) => (p.productLinks ?? []).some((l) => indexableProducts.has(l));
  // صفحه‌های فهرستِ ایندکس‌پذیر که مستقیم به محصول ایندکس‌پذیر لینک می‌دهند (فقط این‌ها «گام» هاب حساب می‌شوند)
  const stocked = new Set(pages.filter((p) => isIndexable(p) && LISTING.some((re) => re.test(p.route)) && direct(p)).map((p) => p.route));
  const out = [];
  for (const p of pages) {
    if (!isIndexable(p) || !LISTING.some((re) => re.test(p.route))) continue;
    if (direct(p)) continue;
    if (BRAND_LEAF.test(p.route) && (p.contentWords ?? 0) >= BRAND_PROFILE_WORDS && (p.contentImages ?? 0) >= BRAND_PROFILE_IMAGES) continue;
    const catSlug = p.route.match(CATEGORY_LEAF)?.[1];
    if (catSlug && CONTENT_CATEGORIES.includes(catSlug) && (p.contentWords ?? 0) >= CONTENT_CATEGORY_WORDS && (p.contentImages ?? 0) >= CONTENT_CATEGORY_IMAGES) continue;
    const siloSlug = p.route.match(SILO_PAGE)?.[1];
    if (siloSlug && CONTENT_SILOS.includes(siloSlug) && (p.contentWords ?? 0) >= CONTENT_CATEGORY_WORDS && (p.contentImages ?? 0) >= CONTENT_CATEGORY_IMAGES) continue;
    if (HUB.some((re) => re.test(p.route)) && (p.listingLinks ?? []).some((l) => l !== p.route && stocked.has(l))) continue;
    out.push(`${p.route}: ایندکس‌پذیر است ولی به هیچ صفحه‌ی محصولِ ایندکس‌پذیر لینک نمی‌دهد — صفحه‌ی خالی باید noindex باشد`);
  }
  return out;
}

export function routeMatrixProblems(pages, sitemapLocs) {
  const out = [];
  const inMap = new Set(sitemapLocs);
  for (const p of pages) {
    if (p.isRedirect) continue;
    if (isUtility(p.route) && !p.noindex) out.push(`${p.route}: مسیر ابزاری/نمایشی است ولی ایندکس‌پذیر (noindex ندارد)`);
    if (isIndexable(p) && !isUtility(p.route) && !inMap.has(`${SITE_ORIGIN}${p.route}`)) {
      out.push(`${p.route}: ایندکس‌پذیر است ولی در sitemap نیست`);
    }
  }
  return out;
}

export function metadataProblems(pages) {
  const out = [];
  const seen = { title: new Map(), description: new Map() };
  for (const p of pages.filter((x) => isIndexable(x) && !isUtility(x.route))) {
    if (!p.title) out.push(`${p.route}: عنوان (title) ندارد`);
    if (!p.description) out.push(`${p.route}: meta description ندارد`);
    if (!p.h1) out.push(`${p.route}: H1 ندارد`);
    for (const k of ['title', 'description']) {
      if (!p[k]) continue;
      const prev = seen[k].get(p[k]);
      if (prev) out.push(`${p.route}: ${k === 'title' ? 'عنوان' : 'توضیح'} با ${prev} یکسان است («${p[k].slice(0, 50)}…»)`);
      else seen[k].set(p[k], p.route);
    }
  }
  return out;
}

/**
 * کد در JSON-LD: شکل پذیرفته‌ی گوگل (بی فاصله، ASCII؛ src/lib/schema-sku.ts) و همان کدی که خریدار روی صفحه می‌بیند.
 * ⚠️ روی صفحه «SAGA1-L12 TX» با فاصله است و در اسکیما «SAGA1-L12-TX»؛ پس فاصله و خط تیره یکی گرفته می‌شود.
 */
function skuProblems(p, sku, label) {
  const out = [];
  if (!/^[\x21-\x7e]+$/.test(sku)) out.push(`${p.route}: ${label} «${sku}» فاصله یا نویسه‌ی غیر ASCII دارد؛ گوگل نمی‌پذیرد`);
  if (!p.text.replace(/\s+/g, '-').includes(sku.replace(/\s+/g, '-'))) out.push(`${p.route}: ${label} «${sku}» در متن صفحه دیده نمی‌شود`);
  return out;
}

/**
 * صفحه‌ی فهرستی محصول کامل در JSON-LD ندارد (O122): گوگل نتیجه‌ی محصول را فقط در صفحه‌ی یک محصول می‌پذیرد و هر ردیف بی قیمت خطای
 * بحرانی Search Console بود. ردیف فقط نام و نشانی دارد.
 */
export function listSchemaProblems(pages) {
  // ⚠️ ItemList واقعی درون CollectionPage.mainEntity است و parsePage فقط لایه‌ی اول @graph را می‌دهد؛ نسخه‌ی اول این نگهبان کور بود.
  const walk = (n) => (Array.isArray(n) ? n.flatMap(walk) : n && typeof n === 'object' ? [n, ...Object.values(n).flatMap(walk)] : []);
  return pages.flatMap((p) => walk(p.jsonld)
    .filter((n) => n['@type'] === 'ItemList')
    .flatMap((n) => (Array.isArray(n.itemListElement) ? n.itemListElement : [])
      .filter((x) => x?.item?.['@type'] || !x?.url)
      .map((x) => `${p.route}: ردیف ${x?.position} در ItemList باید فقط name و url داشته باشد`)));
}

/**
 * مدل‌های یک ProductGroup. قواعد گوگل برای گونه‌ها: sku و نشانی یکتا، Offer برای هر کدام، AggregateOffer ممنوع؛ و قاعده‌ی خودمان:
 * هر چه در JSON-LD هست روی صفحه دیده شود.
 */
function variantProblems(p, group) {
  const out = [];
  const list = Array.isArray(group.hasVariant) ? group.hasVariant : [];
  if (!group.productGroupID) out.push(`${p.route}: ProductGroup بی productGroupID`);
  if (!list.length) out.push(`${p.route}: ProductGroup بی hasVariant — بی مدل قیمت‌دار باید Product ساده باشد`);
  if (group.offers) out.push(`${p.route}: ProductGroup خودش Offer دارد؛ قیمت مال هر مدل است`);
  const page = `${SITE_ORIGIN}${p.route}`;
  for (const key of ['sku', 'url']) {
    const values = list.map((v) => v?.[key]);
    if (new Set(values).size !== values.length || values.some((v) => !v)) out.push(`${p.route}: ${key} مدل‌ها خالی یا تکراری است (${values.join('، ')})`);
  }
  for (const v of list) {
    if (!String(v?.url ?? '').startsWith(`${page}?model=`)) out.push(`${p.route}: نشانی مدل «${v?.url}» روی همین صفحه نیست`);
    if (v?.offers?.['@type'] !== 'Offer') out.push(`${p.route}: مدل «${v?.name}» Offer ندارد`);
    if (!(Array.isArray(v?.image) ? v.image.length : v?.image)) out.push(`${p.route}: مدل «${v?.name}» تصویر ندارد`);
    if (v?.name && !p.text.includes(squash(String(v.name)))) out.push(`${p.route}: name مدل «${v.name}» در متن صفحه دیده نمی‌شود`);
    if (v?.sku) out.push(...skuProblems(p, String(v.sku), 'sku مدل'));
  }
  return out;
}

/**
 * صفحه‌ی مشترک چند مدل هرگز خودش قابل سفارش نیست، در هیچ صفحه‌ای: کارت، ردیف، ستون کناری یا نوار پایین.
 * ⚠️ چرا روی خروجی و نه قرارداد کد: پنج کامپوننت دکمه‌ی سبد می‌سازند و ششمی روزی ساخته می‌شود؛ خریدار با یک کلیک روی کارت
 * «گیرنده‌ی ساگا»ی بی مدل سفارش می‌داد.
 * @param {{route: string, html: string}[]} files
 * @param {string[]} shared نامک صفحه‌های مشترک (مقصدهای variant-redirects.json)
 */
export function sharedPageOrderProblems(files, shared) {
  const out = [];
  for (const { route, html } of files) for (const slug of shared) {
    if (new RegExp(`data-(?:cart|quote)-add=["']${slug}["']`).test(html)) out.push(`${route}: دکمه‌ی سبد برای صفحه‌ی مشترک «${slug}» — باید «انتخاب مدل» باشد`);
  }
  return out;
}

export function productSchemaProblems(pages) {
  const out = [];
  for (const p of pages) {
    if (!/^\/products\/[^/]+\/$/.test(p.route) || !isIndexable(p) || isUtility(p.route)) continue;
    // ProductGroup = صفحه‌ی مشترک چند مدل (wp.ts productGroupJsonLd): یکی، به‌جای Product؛ مدل‌ها درون hasVariant.
    const products = p.jsonld.filter((n) => n['@type'] === 'Product' || n['@type'] === 'ProductGroup');
    if (products.length !== 1) {
      out.push(`${p.route}: باید دقیقاً یک Product یا ProductGroup در JSON-LD باشد، ${products.length} یافت شد`);
      continue;
    }
    const n = products[0];
    if (p.jsonld.some((x) => x['@type'] === '__invalid__')) out.push(`${p.route}: JSON-LD نامعتبر (parse نشد)`);
    if (n['@type'] === 'ProductGroup') out.push(...variantProblems(p, n));
    if (n.name && squash(String(n.name)) !== p.h1) out.push(`${p.route}: name در JSON-LD («${n.name}») با H1 دیده‌شده یکی نیست`);
    if (n.sku) out.push(...skuProblems(p, String(n.sku), 'sku'));
    const brandName = n.brand?.name;
    if (brandName && !p.text.includes(String(brandName)) && !(n.brand?.alternateName && p.text.includes(String(n.brand.alternateName)))) {
      out.push(`${p.route}: برند «${brandName}» در متن صفحه دیده نمی‌شود`);
    }
    for (const prop of Array.isArray(n.additionalProperty) ? n.additionalProperty : []) {
      if (prop?.value !== undefined && String(prop.value).length && !p.text.includes(String(prop.value))) {
        out.push(`${p.route}: مقدار «${prop.value}» (${prop.name}) در JSON-LD هست ولی روی صفحه دیده نمی‌شود`);
      }
    }
    // ⚠️ صفحه‌ی محصولِ ایندکس‌پذیر بدون تصویر واقعی یعنی قاعده‌ی «آمادگی ایندکس» (src/lib/indexability.ts)
    // و قالب صفحه از هم جدا شده‌اند؛ محصول بی‌عکس نباید ایندکس شود (کارفرما: «صفحه‌ی خالی noindex بماند»).
    if (!(Array.isArray(n.image) ? n.image.length : n.image)) {
      out.push(`${p.route}: ایندکس‌پذیر است ولی Product در JSON-LD هیچ تصویری ندارد — محصول ناقص باید noindex باشد`);
    }
    // ⚠️ قاعده‌ی ۹ (۱۸ آبان ۱۴۰۵): گالری از تصویر دوم به بعد اینفوگرافیک دارد (متن، جدول، تلفن).
    // فقط images[0] — نمای استودیویی تمیز — حق ورود به Product.image را دارد؛ آرایه‌ی چندتایی
    // یعنی productJsonLd به رفتار قدیم برگشته و اینفوگرافیک به Rich Result رسیده است.
    if (Array.isArray(n.image) && n.image.length > 1) {
      out.push(`${p.route}: Product.image ${n.image.length} تصویر دارد — فقط یک تصویر (images[0]، نمای استودیویی تمیز) مجاز است`);
    }
    // ⚠️ نظر و امتیاز (۲۸ آبان ۱۴۰۵): نسخه‌ی قبلی هر review را «بازبینی دستی» می‌خواست و build را می‌شکست — با اولین نظر
    // تأییدشده‌ی واقعی (SAGA1-L12، ۲۳ آبان) دو انتشار پشت سر هم قرمز شد. خودِ «واقعی بودن» نظر را تأیید دیدگاه در پنل وردپرس
    // تضمین می‌کند؛ این‌جا آنچه از خروجی قابل‌سنجش است سنجیده می‌شود (راهنمای Google: داده‌ی ساختاریافته = آنچه روی صفحه هست).
    const reviews = Array.isArray(n.review) ? n.review : n.review ? [n.review] : [];
    if (n.aggregateRating && !reviews.length) {
      out.push(`${p.route}: aggregateRating بی هیچ review — امتیاز بی‌پشتوانه`);
    }
    const ratings = [];
    for (const r of reviews) {
      const v = Number(r?.reviewRating?.ratingValue);
      if (!(v >= 1 && v <= 5)) out.push(`${p.route}: امتیاز نظر «${v}» بیرون از ۱ تا ۵`);
      else ratings.push(v);
      const bodyText = squash(String(r?.reviewBody ?? ''));
      if (!bodyText || !p.text.includes(bodyText)) out.push(`${p.route}: متن نظر «${bodyText.slice(0, 30)}…» در JSON-LD هست ولی روی صفحه دیده نمی‌شود`);
      const author = squash(String(r?.author?.name ?? ''));
      if (!author || !p.text.includes(author)) out.push(`${p.route}: نویسنده‌ی نظر «${author}» روی صفحه دیده نمی‌شود`);
    }
    if (n.aggregateRating && reviews.length) {
      const count = Number(n.aggregateRating.reviewCount ?? n.aggregateRating.ratingCount);
      if (count !== reviews.length) out.push(`${p.route}: reviewCount=${count} ولی ${reviews.length} نظر در JSON-LD هست`);
      const avg = ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : NaN;
      if (Number(n.aggregateRating.ratingValue) !== avg) out.push(`${p.route}: میانگین امتیاز ${n.aggregateRating.ratingValue} با نظرها (${avg}) نمی‌خواند`);
    }
  }
  return out;
}

/**
 * @param {string[]} prev  مسیرهای ایندکس‌پذیر build قبلی
 * @param {string[]} curr  مسیرهای ایندکس‌پذیر build فعلی
 * فقط وقتی شکست می‌خورد که هم ≥۵ مسیر و هم ≥۱۵٪ از دست رفته باشد: حذف یک دو محصول
 * آزمایشی عادی است، ریزش یک‌جای صفحه‌ها نه.
 */
export function shrinkageProblems(prev, curr, { minLost = 5, minRatio = 0.15 } = {}) {
  if (!prev.length) return [];
  const now = new Set(curr);
  const lost = prev.filter((r) => !now.has(r));
  if (lost.length >= minLost && lost.length / prev.length >= minRatio) {
    return [
      `${lost.length} از ${prev.length} مسیر ایندکس‌پذیر build قبلی در این build نیست (نمونه: ${lost.slice(0, 4).join('، ')}). ` +
        'وردپرس پاسخ ناقص داده یا داده حذف شده؟ اگر عمدی است: ALLOW_SHRINK=1 npm run build',
    ];
  }
  return [];
}

/**
 * تاریخ آخرین تغییر *واقعی* صفحه برای `<lastmod>` در sitemap، یا null.
 *
 * ⚠️ گوگل lastmod را فقط وقتی به کار می‌برد که «همواره و قابل‌راستی‌آزمایی درست» باشد؛ زمان build
 * برای همه‌ی صفحه‌ها (هر شب یک تاریخ تازه) دقیقاً همان چیزی است که باعث می‌شود کل ستون نادیده گرفته
 * شود. پس فقط دو منبع که از وردپرس می‌آیند: `dateModified` در JSON-LD (مقاله، صفحه‌ی حقوقی، برند، دسته) و
 * `<time data-lastmod datetime>` (صفحه‌ی محصول). صفحه‌ای که هیچ‌کدام را ندارد lastmod نمی‌گیرد.
 *
 * @param {string} html
 * @param {number} [now] برای آزمون
 * @returns {string|null} YYYY-MM-DD
 */
export function sitemapLastmod(html, now = Date.now()) {
  const m =
    /"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})/.exec(html) ??
    /<time\b(?=[^>]*\bdata-lastmod\b)[^>]*\bdatetime=["'](\d{4}-\d{2}-\d{2})/.exec(html);
  if (!m) return null;
  const ts = Date.parse(`${m[1]}T00:00:00Z`);
  // Date.parse تاریخ ناممکن را NaN می‌دهد، ولی «۲۰۲۶-۰۲-۳۰» را به مارس می‌غلتاند — رفت‌وبرگشت همین را می‌گیرد.
  if (Number.isNaN(ts) || new Date(ts).toISOString().slice(0, 10) !== m[1]) return null;
  if (ts > now + 86_400_000) return null; // ساعت سرور وردپرس جلو باشد یا نوشته‌ی زمان‌بندی‌شده
  return m[1];
}

/** بخش مشترک «ادامه‌ی مسیر»؛ یک `<section>` بی section تودرتو (نگهبان: build-audit.test.mjs). */
const EXPLORE_SECTION = /<section\b[^>]*\bdata-explore\b[^>]*>[\s\S]*?<\/section>/gi;

export const isHubPage = (rel) => /^(|products\/|blog\/|categories\/.+|brands\/.+)$/.test(rel);

/**
 * صفحه‌های فهرستی (صفحه‌ی اصلی، /products/، /blog/، دسته، برند): lastmodشان دست‌کم
 * = تازه‌ترین تاریخ صفحه‌های تاریخ‌دار (محصول/مقاله) که *داخل `<main>`* همین صفحه به آن‌ها پیوند هست.
 *
 * ⚠️ چرا (۲۵ آذر ۱۴۰۵): Search Console ۱۱ صفحه‌ی «Discovered – currently not indexed» نشان داد و خزش
 * پس از روز اول ۰ تا ۵ در روز بود؛ کارفرما: «نباید برای هر صفحه دستی درخواست ایندکس بدهم». گوگل
 * محصول تازه را از راه همین صفحه‌های فهرستی پیدا می‌کند، ولی آن‌ها در sitemap بی تاریخ بودند، پس گوگل
 * نمی‌دانست کارت تازه‌ای رویشان آمده. این تاریخ ساختگی نیست: کارت محصول (نام، عکس، قیمت) بخشی از
 * همین صفحه است و با تغییر محصول عوض می‌شود. زمان build هرگز (دلیل در sitemapLastmod).
 * فقط `<main>`: پیوندهای سرصفحه و پاورقی در همه‌ی صفحه‌ها یکی‌اند و تاریخ همه را یکسان و بی‌معنا می‌کردند.
 * ⚠️ بی بخش «ادامه‌ی مسیر» (`data-explore`، ExploreMore.astro): داخل `<main>` است ولی روی همه‌ی صفحه‌ها همان تازه‌ترین‌ها را
 * دارد. ۴ دی ۱۴۰۵ دیده شد: با هر مقاله‌ی تازه، همه‌ی برندها و دسته‌ها در sitemap زنده «همین امروز» می‌شدند (بالکان‌کار
 * واقعاً ۲۱ دسامبر عوض شده بود، sitemap می‌گفت ۲۶ دسامبر). گوگل lastmod نادرست را کنار می‌گذارد، پس تاریخ درست صفحه‌های
 * دیگر هم بی‌اثر می‌شد.
 *
 * @param {string} rel مسیر نسبی صفحه، مثل '' یا 'categories/x/' (بی «/» آغازین)
 * @param {string} html
 * @param {Map<string,string>} datesByPath مسیر با «/» آغازین و پایانی ← YYYY-MM-DD (فقط صفحه‌های تاریخ‌دار sitemap)
 * @returns {string|null}
 */
export function hubLastmod(rel, html, datesByPath) {
  if (!isHubPage(rel)) return null;
  const main = /<main\b[\s\S]*?<\/main>/i.exec(html)?.[0]?.replace(EXPLORE_SECTION, '');
  if (!main) return null;
  let best = null;
  for (const [, href] of main.matchAll(/<a\b[^>]*\bhref=["'](\/[^"'#?]*)["']/gi)) {
    const d = datesByPath.get(href.endsWith('/') ? href : `${href}/`);
    if (d && (!best || d > best)) best = d;
  }
  return best;
}

/**
 * تاریخ نهایی یک نشانی: تازه‌ترینِ «تاریخ خود صفحه» و (برای صفحه‌ی فهرستی) «تازه‌ترین محصول/مقاله‌ی پیوندشده».
 *
 * ⚠️ بیشینه، نه «اول خودش، وگرنه پیوندها» (۳۰ آذر ۱۴۰۵): برند و دسته از امروز تاریخ خودشان را هم دارند. اگر فقط همان
 * به کار می‌رفت، برندی که متنش ماه پیش نوشته شده با افزودن محصول تازه دیگر تازه نمی‌شد و O51 برمی‌گشت.
 */
export function pageLastmod(rel, html, datesByPath, now = Date.now()) {
  const own = sitemapLastmod(html, now);
  const hub = hubLastmod(rel, html, datesByPath);
  return own && hub ? (own > hub ? own : hub) : own ?? hub;
}

/** `<lastmod>` را پس از `<loc>` یک بلوک `<url>` می‌گذارد؛ اگر تاریخ نیست یا lastmod هست، دست نمی‌زند. */
export function addSitemapLastmod(block, date) {
  if (!date || /<lastmod>/.test(block)) return block;
  return block.replace('</loc>', `</loc><lastmod>${date}</lastmod>`);
}
