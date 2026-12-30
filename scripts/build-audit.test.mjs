// scripts/build-audit.test.mjs — node scripts/build-audit.test.mjs
// ورودی خراب شناخته‌شده عمداً هست (قاعده‌ی ۶): اگر ممیزی چیزی را نگیرد، این‌جا قرمز می‌شود.
import { parsePage, routeOf, routeMatrixProblems, metadataProblems, productSchemaProblems, listSchemaProblems, sharedPageOrderProblems, shrinkageProblems, emptyListingProblems, selfLinkProblems, sitemapLastmod, addSitemapLastmod, hubLastmod, pageLastmod, isHubPage, SITE_ORIGIN } from './build-audit.mjs';

let failed = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
  if (!ok) failed++;
};
const has = (name, list, needle) => {
  const ok = list.some((m) => m.includes(needle));
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → ${JSON.stringify(list)}`}`);
  if (!ok) failed++;
};

const page = ({ title = 'عنوان', desc = 'توضیح', h1 = 'سرتیتر', robots = 'index, follow', body = '', ld = [] } = {}) =>
  `<!doctype html><html><head><title>${title}</title><meta name="description" content="${desc}"><meta name="robots" content="${robots}">` +
  ld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('') +
  `</head><body><h1>${h1}</h1>${body}</body></html>`;
const P = (route, opts) => parsePage(route, page(opts));

console.log('── routeOf');
eq('ریشه', routeOf('index.html'), '/');
eq('تودرتو', routeOf('a/b/index.html'), '/a/b/');
eq('404', routeOf('404.html'), '/404.html');

console.log('── ماتریس مسیرها');
const map = [`${SITE_ORIGIN}/`, `${SITE_ORIGIN}/about/`];
eq('سالم', routeMatrixProblems([P('/'), P('/about/'), P('/account/orders/', { robots: 'noindex, follow' })], map), []);
has('مسیر ابزاری ایندکس‌پذیر', routeMatrixProblems([P('/checkout/')], map), 'ابزاری/نمایشی است ولی ایندکس‌پذیر');
has('محصول نمایشی ایندکس‌پذیر', routeMatrixProblems([P('/products/demo-x/')], map), 'ابزاری/نمایشی');
has('صفحه‌ی ایندکس‌پذیر خارج از sitemap', routeMatrixProblems([P('/contact/')], map), 'در sitemap نیست');
eq('noindex بیرون از sitemap مجاز است', routeMatrixProblems([P('/categories/x/y/', { robots: 'noindex, follow' })], map), []);
eq('ریدایرکت نادیده', routeMatrixProblems([parsePage('/old/', '<!doctype html><title>Redirecting</title><meta http-equiv="refresh" content="0;url=/new/">')], map), []);

console.log('── یکتایی متا');
eq('سالم', metadataProblems([P('/a/', { title: 'الف', desc: 'د۱' }), P('/b/', { title: 'ب', desc: 'د۲' })]), []);
has('عنوان تکراری', metadataProblems([P('/a/', { title: 'همان' }), P('/b/', { title: 'همان', desc: 'دیگر' })]), 'عنوان با /a/ یکسان');
has('توضیح تکراری', metadataProblems([P('/a/', { title: 'الف' }), P('/b/', { title: 'ب' })]), 'توضیح با /a/ یکسان');
has('بدون H1', metadataProblems([P('/a/', { h1: '' })]), 'H1 ندارد');
eq('noindex از یکتایی معاف', metadataProblems([P('/a/', { title: 'x' }), P('/b/', { title: 'x', robots: 'noindex' })]), []);

console.log('── اسکیمای محصول');
const prod = (over = {}, body = '<p>SAGA1-L12</p><p>ساگا</p>') =>
  P('/products/p1/', {
    h1: 'ریموت SAGA1-L12',
    body,
    ld: [{ '@type': 'Product', name: 'ریموت SAGA1-L12', sku: 'SAGA1-L12', brand: { name: 'SAGA', alternateName: 'ساگا' }, image: ['https://craneyadak.com/x.jpg'], ...over }],
  });
eq('سالم', productSchemaProblems([prod()]), []);
eq('محصول بدون برچسب اصالت معتبر است (اختیاری)', productSchemaProblems([prod({}, '<p>SAGA1-L12</p><p>ساگا</p>')]), []);
eq('برچسب اصلی معتبر', productSchemaProblems([prod({}, '<p>SAGA1-L12</p><p>ساگا</p><span data-authenticity="original">اصلی</span>')]), []);
eq('برچسب غیر اصلی معتبر', productSchemaProblems([prod({}, '<p>SAGA1-L12</p><p>ساگا</p><span data-authenticity="non_original">غیر اصلی</span>')]), []);
has('برچسب در JSON-LD ولی نادیدنی روی صفحه گرفته می‌شود', productSchemaProblems([prod({ additionalProperty: [{ name: 'اصالت کالا', value: 'اصلی' }] }, '<p>SAGA1-L12</p><p>ساگا</p>')]), 'روی صفحه دیده نمی‌شود');
has('name ناهمخوان', productSchemaProblems([prod({ name: 'چیز دیگر' })]), 'با H1 دیده‌شده یکی نیست');
eq('کد فاصله‌دار روی صفحه، خط‌تیره‌دار در اسکیما', productSchemaProblems([prod({ sku: 'SAGA1-L12-TX' }, '<p>SAGA1-L12 TX</p><p>ساگا</p>')]), []);
has('خراب واقعی: sku با فاصله', productSchemaProblems([prod({ sku: 'SAGA1-L12 TX' }, '<p>SAGA1-L12 TX</p><p>ساگا</p>')]), 'فاصله یا نویسه');
const list = (row) => P('/brands/saga/', { ld: [{ '@type': 'ItemList', itemListElement: [{ '@type': 'ListItem', position: 1, ...row }] }] });
eq('فهرست با نام و نشانی', listSchemaProblems([list({ name: 'الف', url: 'https://craneyadak.com/products/a/' })]), []);
has('خراب واقعی: Product داخل فهرست برند', listSchemaProblems([list({ item: { '@type': 'Product', name: 'الف' } })]), 'باید فقط name و url');
const nested = (row) => P('/brands/saga/', { ld: [{ '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', mainEntity: { '@type': 'ItemList', itemListElement: [{ '@type': 'ListItem', position: 1, ...row }] } }] }] });
has('خراب واقعی: همان فهرست درون CollectionPage.mainEntity', listSchemaProblems([nested({ item: { '@type': 'Product', name: 'الف' } })]), 'باید فقط name و url');
eq('فهرست سالم درون CollectionPage', listSchemaProblems([nested({ name: 'الف', url: 'https://craneyadak.com/products/a/' })]), []);
has('sku نادیدنی', productSchemaProblems([prod({ sku: 'X-999' })]), 'در متن صفحه دیده نمی‌شود');
has('برند نادیدنی', productSchemaProblems([prod({ brand: { name: 'دماگ' } })]), 'برند «دماگ»');
has('OEM نادیدنی', productSchemaProblems([prod({ additionalProperty: [{ name: 'کد معادل', value: 'ZZ-1' }] })]), 'ZZ-1');
has('امتیاز بی‌پشتوانه (aggregateRating بی review)', productSchemaProblems([prod({ aggregateRating: { ratingValue: 5, reviewCount: 1 } })]), 'aggregateRating');
// ⚠️ ۲۸ آبان ۱۴۰۵: نگهبان قبلی هر review را «بازبینی دستی» می‌خواست و با اولین نظر تأییدشده‌ی واقعی (SAGA1-L12) دو انتشار را
// شکست. حالا خودکار می‌سنجد که هر نظرِ JSON-LD روی صفحه دیده می‌شود و میانگین/تعداد با آن‌ها یکی است.
const REV_BODY = '<p>SAGA1-L12</p><p>ساگا</p><section><h3>نظر خریداران</h3><p>مرتضی حسنی</p><p>بسیار عالی بود و زود رسید</p></section>';
const rev = (o = {}) => ({ '@type': 'Review', reviewRating: { ratingValue: 5 }, author: { name: 'مرتضی حسنی' }, reviewBody: 'بسیار عالی بود و زود رسید', ...o });
const agg = (o = {}) => ({ '@type': 'AggregateRating', ratingValue: 5, reviewCount: 1, ...o });
eq('نظر واقعی دیده‌شده روی صفحه + میانگین درست = سالم', productSchemaProblems([prod({ aggregateRating: agg(), review: [rev()] }, REV_BODY)]), []);
has('متن نظر روی صفحه نیست', productSchemaProblems([prod({ aggregateRating: agg(), review: [rev({ reviewBody: 'متنی که روی صفحه نیست' })] }, REV_BODY)]), 'روی صفحه دیده نمی‌شود');
has('نویسنده‌ی نظر روی صفحه نیست', productSchemaProblems([prod({ aggregateRating: agg(), review: [rev({ author: { name: 'شخص ساختگی' } })] }, REV_BODY)]), 'نویسنده');
has('reviewCount با تعداد نظرها نمی‌خواند', productSchemaProblems([prod({ aggregateRating: agg({ reviewCount: 12 }), review: [rev()] }, REV_BODY)]), 'reviewCount');
has('میانگین با نظرها نمی‌خواند', productSchemaProblems([prod({ aggregateRating: agg({ ratingValue: 4.8 }), review: [rev({ reviewRating: { ratingValue: 3 } })] }, REV_BODY)]), 'میانگین');
has('امتیاز بیرون از ۱ تا ۵', productSchemaProblems([prod({ review: [rev({ reviewRating: { ratingValue: 9 } })] }, REV_BODY)]), 'بیرون از ۱ تا ۵');
has('محصول ایندکس‌پذیر بدون تصویر گرفته می‌شود', productSchemaProblems([prod({ image: undefined })]), 'هیچ تصویری ندارد');
has('تصویر خالی هم تصویر نیست', productSchemaProblems([prod({ image: [] })]), 'هیچ تصویری ندارد');
has('بیش از یک تصویر در Product گرفته می‌شود (قاعده‌ی ۹: فقط images[0])', productSchemaProblems([prod({ image: ['https://craneyadak.com/a.jpg', 'https://craneyadak.com/b.jpg'] })]), 'فقط یک تصویر');
has('دو Product', productSchemaProblems([P('/products/p2/', { ld: [{ '@type': 'Product' }, { '@type': 'Product' }] })]), 'دقیقاً یک Product');
has('بدون Product', productSchemaProblems([P('/products/p3/')]), 'دقیقاً یک Product');

console.log('── فهرست خالی نباید ایندکس‌پذیر باشد');
const link = (slug) => `<a href="/products/${slug}/">x</a>`;
const readyProduct = P('/products/p1/');
const noindexProduct = P('/products/p2/', { robots: 'noindex, follow' });
eq('دسته‌ی ایندکس‌پذیر با محصول ایندکس‌پذیر سالم است', emptyListingProblems([readyProduct, P('/categories/a/b/', { body: link('p1') })]), []);
has('دسته‌ی ایندکس‌پذیر بدون هیچ لینک محصول', emptyListingProblems([readyProduct, P('/categories/a/b/')]), 'صفحه‌ی خالی باید noindex باشد');
has('فقط لینک به محصول noindex کافی نیست', emptyListingProblems([noindexProduct, P('/brands/saga/', { body: link('p2') })]), '/brands/saga/');
has('سیلو', emptyListingProblems([P('/categories/silo/')]), '/categories/silo/');
// ⚠️ ۷ دی ۱۴۰۵ (O108): سیلوی محتوا-محور فقط با متن و تصویر روی خود صفحه و فقط برای نامک فهرست‌شده.
const hubBody = (words, imgs) => `<section data-content-block><p>${'واژه '.repeat(words)}</p>${'<img src="/x.webp" alt="x">'.repeat(imgs)}</section>`;
eq('سیلوی فهرست‌شده با ۳۰۰ واژه و ۳ تصویر سالم است', emptyListingProblems([P('/categories/lifting-rigging/', { body: hubBody(300, 3) })]), []);
has('همان سیلو با ۲۰۰ واژه رد می‌شود', emptyListingProblems([P('/categories/lifting-rigging/', { body: hubBody(200, 3) })]), '/categories/lifting-rigging/');
has('همان سیلو با دو تصویر رد می‌شود', emptyListingProblems([P('/categories/lifting-rigging/', { body: hubBody(300, 2) })]), '/categories/lifting-rigging/');
has('سیلوی دیگر با متن کامل هم محصول می‌خواهد', emptyListingProblems([P('/categories/rail-structure/', { body: hubBody(900, 5) })]), '/categories/rail-structure/');
has('فهرست برندها و محصولات', emptyListingProblems([P('/brands/'), P('/products/')]), '/products/');
eq('فهرست noindex معاف است', emptyListingProblems([P('/categories/a/b/', { robots: 'noindex' })]), []);
eq('INDEX_EMPTY_CATEGORIES=1 بازنویسی عمدی', emptyListingProblems([P('/categories/a/b/')], { allowEmpty: true }), []);
eq('صفحه‌ی غیرفهرست (درباره) معاف است', emptyListingProblems([P('/about/')]), []);
// ⚠️ ۲۴ آبان ۱۴۰۵: هاب‌های /categories/ و /brands/ به دسته/برند لینک می‌دهند، نه مستقیم به محصول. با اولین محصول کامل
// ایندکس‌پذیر شدند و نگهبان (که فقط لینک مستقیم محصول را می‌شمرد) انتشار را چهار شب پشت سر هم شکست. معیار درست: «یک گام تا محصول».
const goodCat = P('/categories/a/b/', { body: link('p1') });
const lnk = (r) => `<a href="${r}">x</a>`;
eq('هاب دسته‌ها با لینک به دسته‌ی دارای محصول سالم است', emptyListingProblems([readyProduct, goodCat, P('/categories/', { body: lnk('/categories/a/b/') })]), []);
eq('هاب برندها با لینک به برند دارای محصول سالم است', emptyListingProblems([readyProduct, P('/brands/saga/', { body: link('p1') }), P('/brands/', { body: lnk('/brands/saga/') })]), []);
eq('سیلو با لینک به دسته‌ی دارای محصول سالم است', emptyListingProblems([readyProduct, goodCat, P('/categories/a/', { body: lnk('/categories/a/b/') })]), []);
has('هاب با لینک فقط به دسته‌ی noindex', emptyListingProblems([readyProduct, P('/categories/a/b/', { robots: 'noindex', body: link('p1') }), P('/categories/', { body: lnk('/categories/a/b/') })]), '/categories/:');
has('هاب با لینک به دسته‌ی ایندکس‌پذیرِ بی‌محصول (خودش خطاست) هم رد می‌شود', emptyListingProblems([readyProduct, P('/categories/a/b/'), P('/categories/', { body: lnk('/categories/a/b/') })]), '/categories/:');
has('یک گام فقط: هاب → سیلو → دسته کافی نیست', emptyListingProblems([readyProduct, goodCat, P('/categories/a/', { robots: 'noindex', body: lnk('/categories/a/b/') }), P('/categories/', { body: lnk('/categories/a/') })]), '/categories/:');
has('دسته‌ی برگ (سطح سوم) همچنان لینک مستقیم محصول می‌خواهد', emptyListingProblems([readyProduct, goodCat, P('/categories/x/y/', { body: lnk('/categories/a/b/') })]), '/categories/x/y/');

// ۲۲ آذر ۱۴۰۵: برند بی محصول ولی با پروفایل کامل ایندکس‌پذیر است؛ همان متن در قالب یا در دسته کافی نیست.
const profile = (n, attr = ' data-content-block', imgs = 3) => `<section id="a"${attr} class="x"><p>${'واژه '.repeat(n)}</p>${'<img src="a">'.repeat(imgs)}</section>`;
eq('برند بی محصول با پروفایل ۱۵۰ واژه‌ای سالم است', emptyListingProblems([readyProduct, P('/brands/konecranes/', { body: profile(150) })]), []);
has('برند با ۱۴۹ واژه رد می‌شود', emptyListingProblems([readyProduct, P('/brands/konecranes/', { body: profile(149) })]), '/brands/konecranes/');
has('برند با متن بلند ولی دو عکس رد می‌شود (دماگ)', emptyListingProblems([readyProduct, P('/brands/demag/', { body: profile(900, undefined, 2) })]), '/brands/demag/');
has('متن قالب (بی نشان بلوک محتوا) شمرده نمی‌شود', emptyListingProblems([readyProduct, P('/brands/konecranes/', { body: profile(900, '') })]), '/brands/konecranes/');
has('دسته با همان متن همچنان محصول می‌خواهد', emptyListingProblems([readyProduct, P('/categories/a/b/', { body: profile(900) })]), '/categories/a/b/');
has('هاب /brands/ با متن کافی نیست', emptyListingProblems([P('/brands/', { body: profile(900) })]), '/brands/:');

// ۲۸ آذر ۱۴۰۵: فقط دسته‌های فهرست‌شده (electric-chain-hoist، wire-rope-hoist، control-switch، gearbox-motor، crane-hook، brake-magnet، loading-equipment، wire-rope، brake-wheel-disc، rectifier، manual-chain-hoist، rope-guide، contactor، microswitch) با ≥۳۰۰ واژه و ≥۳ عکس بی محصول ایندکس‌پذیر است.
eq('دسته‌ی محتوا-محور فهرست‌شده با ۳۰۰ واژه و ۳ عکس سالم است', emptyListingProblems([readyProduct, P('/categories/hoists/electric-chain-hoist/', { body: profile(300) })]), []);
has('همان دسته با ۲۹۹ واژه رد می‌شود', emptyListingProblems([readyProduct, P('/categories/hoists/electric-chain-hoist/', { body: profile(299) })]), '/categories/hoists/electric-chain-hoist/');
has('همان دسته با دو عکس رد می‌شود', emptyListingProblems([readyProduct, P('/categories/hoists/electric-chain-hoist/', { body: profile(900, undefined, 2) })]), '/categories/hoists/electric-chain-hoist/');
has('متن قالب (بی نشان بلوک محتوا) در دسته‌ی فهرست‌شده شمرده نمی‌شود', emptyListingProblems([readyProduct, P('/categories/hoists/electric-chain-hoist/', { body: profile(900, '') })]), '/categories/hoists/electric-chain-hoist/');
eq('دسته‌ی دوم فهرست‌شده (wire-rope-hoist) با ۳۰۰ واژه و ۳ عکس سالم است', emptyListingProblems([readyProduct, P('/categories/hoists/wire-rope-hoist/', { body: profile(300) })]), []);
has('دسته‌ی دوم با دو عکس رد می‌شود', emptyListingProblems([readyProduct, P('/categories/hoists/wire-rope-hoist/', { body: profile(900, undefined, 2) })]), '/categories/hoists/wire-rope-hoist/');
has('دسته‌ی فهرست‌نشده با همان متن رد می‌شود', emptyListingProblems([readyProduct, P('/categories/hoist-accessories/crane-drum/', { body: profile(900) })]), '/categories/hoist-accessories/crane-drum/');
has('سیلو از استثنا بهره نمی‌برد', emptyListingProblems([readyProduct, P('/categories/hoists/', { body: profile(900) })]), '/categories/hoists/:');

console.log('── لینک صفحه به خودش');
const block = (href) => `<section data-content-block class="x"><p><a class="y" href="${href}">x</a></p></section>`;
has('متن به خود صفحه لینک می‌دهد', selfLinkProblems([P('/brands/konecranes/', { body: block('/brands/konecranes/') })]), '/brands/konecranes/');
has('همان بی «/» پایانی (شکل واقعی باگ)', selfLinkProblems([P('/brands/konecranes/', { body: block('/brands/konecranes') })]), '/brands/konecranes/');
eq('لینک به صفحه‌ی دیگر، لنگر همین صفحه و منو سالم است', selfLinkProblems([P('/brands/konecranes/', { body: `${block('/brands/demag/')}${block('#price')}<nav><a href="/brands/konecranes/">x</a></nav>` })]), []);

console.log('── کوچک‌شدن بی‌صدا');
const prev = Array.from({ length: 40 }, (_, i) => `/p${i}/`);
eq('بدون ریزش', shrinkageProblems(prev, prev), []);
eq('حذف دو مسیر عادی است', shrinkageProblems(prev, prev.slice(2)), []);
has('ریزش بزرگ', shrinkageProblems(prev, prev.slice(20)), 'ALLOW_SHRINK=1');
eq('اولین build', shrinkageProblems([], prev), []);
eq('رشد مجاز', shrinkageProblems(prev, [...prev, '/new/']), []);

console.log('\n── lastmod در sitemap: فقط تاریخ واقعی، وگرنه هیچ ──');
const NOW = Date.parse('2026-11-10T00:00:00Z');
eq('dateModified از JSON-LD', sitemapLastmod(page({ ld: [{ '@type': 'Article', dateModified: '2026-09-12' }] }), NOW), '2026-09-12');
eq('<time data-lastmod> صفحه‌ی محصول (فقط بخش تاریخ)', sitemapLastmod(page({ body: '<time data-lastmod datetime="2026-10-26T15:13:33">۴ آبان</time>' }), NOW), '2026-10-26');
eq('<time> بدون data-lastmod (تاریخ انتشار مقاله) شمرده نمی‌شود', sitemapLastmod(page({ body: '<time datetime="2026-09-12">x</time>' }), NOW), null);
eq('صفحه‌ی بدون تاریخ = null (lastmod ساختگی ممنوع)', sitemapLastmod(page(), NOW), null);
eq('تاریخ آینده رد می‌شود', sitemapLastmod(page({ ld: [{ dateModified: '2027-01-01' }] }), NOW), null);
eq('تاریخ ناممکن رد می‌شود', sitemapLastmod(page({ ld: [{ dateModified: '2026-13-45' }] }), NOW), null);
eq('رشته‌ی غیرتاریخ رد می‌شود', sitemapLastmod(page({ ld: [{ dateModified: 'دیروز' }] }), NOW), null);
eq('lastmod پس از loc درج می‌شود', addSitemapLastmod('<url><loc>https://x/a/</loc></url>', '2026-09-12'), '<url><loc>https://x/a/</loc><lastmod>2026-09-12</lastmod></url>');
eq('lastmod موجود دوباره‌نویسی نمی‌شود', addSitemapLastmod('<url><loc>https://x/a/</loc><lastmod>2026-01-01</lastmod></url>', '2026-09-12'), '<url><loc>https://x/a/</loc><lastmod>2026-01-01</lastmod></url>');

console.log('\n── lastmod صفحه‌ی فهرستی: تازه‌ترین محصول/مقاله‌ی پیوندشده در <main> ──');
const DATES = new Map([['/products/a/', '2026-12-10'], ['/products/b/', '2026-12-15'], ['/blog/c/', '2026-09-12']]);
const hub = (main, extra = '') => `<html><body><header><a href="/products/b/">x</a></header>${extra}<main>${main}</main><footer><a href="/products/b">x</a></footer></body></html>`;
eq('دسته: تازه‌ترین محصول main', hubLastmod('categories/x/', hub('<a href="/products/a/">a</a><a class="k" href="/products/b/">b</a>'), DATES), '2026-12-15');
eq('پیوند بی «/» پایانی هم شمرده می‌شود', hubLastmod('brands/saga/', hub('<a href="/products/a">a</a>'), DATES), '2026-12-10');
eq('صفحه‌ی اصلی (rel خالی) تاریخ می‌گیرد', hubLastmod('', hub('<a href="/products/a/">a</a>'), DATES), '2026-12-10');
eq('پیوند سرصفحه/پاورقی شمرده نمی‌شود (همان باگ تاریخ یکسان)', hubLastmod('categories/x/', hub('<a href="/contact/">c</a>'), DATES), null);
eq('صفحه‌ی غیرفهرستی (درباره) تاریخ نمی‌گیرد', hubLastmod('about/', hub('<a href="/products/b/">b</a>'), DATES), null);
eq('fault-finder فهرستی نیست', hubLastmod('fault-finder/', hub('<a href="/products/b/">b</a>'), DATES), null);
eq('بی <main> = null', hubLastmod('categories/x/', '<a href="/products/b/">b</a>', DATES), null);
eq('پیوند به صفحه‌ی بی‌تاریخ = null (ساختگی ممنوع)', hubLastmod('blog/', hub('<a href="/products/zzz/">z</a>'), DATES), null);
eq('پیوند بیرونی و لنگر نادیده', hubLastmod('blog/', hub('<a href="https://x.com/products/b/">b</a><a href="#top">t</a><a href="/blog/c/">c</a>'), DATES), '2026-09-12');
const explore = '<section class="bg-white" aria-labelledby="explore-h" data-explore data-recent-self="{}"><a href="/products/b/">b</a></section>';
eq('«ادامه‌ی مسیر» شمرده نمی‌شود (۴ دی: همه‌ی برندها با هر مقاله «امروز» می‌شدند)', hubLastmod('brands/balkancar/', hub(`<p>متن</p>${explore}`), DATES), null);
eq('کارت واقعی پیش و پس از «ادامه‌ی مسیر» می‌ماند', hubLastmod('categories/x/', hub(`${explore}<a href="/products/a/">a</a>`), DATES), '2026-12-10');
const own = (d, body) => page({ ld: [{ '@type': 'CollectionPage', dateModified: d }], body: `<main>${body}</main>` });
eq('برند: متن خودش تازه‌تر از محصول‌ها → تاریخ خودش (همان باگ ۳۰ آذر)', pageLastmod('brands/stahl/', own('2026-12-20', '<a href="/products/a/">a</a>'), DATES, NOW + 90 * 86_400_000), '2026-12-20');
eq('برند: محصول تازه‌تر از متن خودش → تاریخ محصول', pageLastmod('brands/stahl/', own('2026-10-01', '<a href="/products/b/">b</a>'), DATES, NOW + 90 * 86_400_000), '2026-12-15');
eq('برند: مقاله‌ی تازه در «ادامه‌ی مسیر» تاریخ خودش را عوض نمی‌کند', pageLastmod('brands/x/', own('2026-09-01', explore), DATES, NOW + 90 * 86_400_000), '2026-09-01');
eq('برند بی تاریخ خودی (افزونه‌ی قدیمی) → تاریخ محصول', pageLastmod('categories/x/', hub('<a href="/products/a/">a</a>'), DATES), '2026-12-10');
eq('برند بی محصول و بی مقاله → تاریخ خودش', pageLastmod('brands/x/', own('2026-09-01', ''), DATES, NOW + 90 * 86_400_000), '2026-09-01');
eq('محصول تاریخ همسایه را نمی‌گیرد', pageLastmod('products/z/', own('2026-09-01', '<a href="/products/b/">b</a>'), DATES, NOW + 90 * 86_400_000), '2026-09-01');
eq('برند و دسته فهرستی‌اند، محصول و مقاله نه', ['', 'brands/x/', 'categories/a/b/', 'products/', 'products/x/', 'blog/x/', 'about/'].map(isHubPage).join(), 'true,true,true,true,false,false,false');
eq('بدون تاریخ، بلوک دست‌نخورده', addSitemapLastmod('<url><loc>https://x/a/</loc></url>', null), '<url><loc>https://x/a/</loc></url>');

console.log('── صفحه‌ی مشترک چند مدل (۳ دی ۱۴۰۵)');
const variant = (m, over = {}) => ({ '@type': 'Product', name: `گیرنده ${m}`, sku: `${m}-RX`, url: `${SITE_ORIGIN}/products/p1/?model=${m.toLowerCase()}`, image: ['https://craneyadak.com/x.jpg'], offers: { '@type': 'Offer', price: 1 }, ...over });
const grp = (over = {}, body = '<p>ساگا</p><p>گیرنده L6B — L6B RX</p><p>گیرنده L8B — L8B RX</p>') =>
  prod({ '@type': 'ProductGroup', productGroupID: 'p1', sku: undefined, hasVariant: [variant('L6B'), variant('L8B')], ...over }, body);
eq('ProductGroup سالم', productSchemaProblems([grp()]), []);
has('ProductGroup کنار Product دوم', productSchemaProblems([parsePage('/products/p1/', page({ h1: 'x', ld: [{ '@type': 'ProductGroup' }, { '@type': 'Product' }] }))]), 'دقیقاً یک');
has('بی مدل', productSchemaProblems([grp({ hasVariant: [] })]), 'بی hasVariant');
has('Offer روی خود گروه', productSchemaProblems([grp({ offers: { '@type': 'AggregateOffer' } })]), 'خودش Offer دارد');
has('sku تکراری', productSchemaProblems([grp({ hasVariant: [variant('L6B'), variant('L8B', { sku: 'L6B-RX' })] })]), 'sku مدل‌ها خالی یا تکراری');
has('نشانی یکسان', productSchemaProblems([grp({ hasVariant: [variant('L6B'), variant('L8B', { url: `${SITE_ORIGIN}/products/p1/?model=l6b` })] })]), 'url مدل‌ها خالی یا تکراری');
has('نشانی صفحه‌ی دیگر', productSchemaProblems([grp({ hasVariant: [variant('L6B', { url: `${SITE_ORIGIN}/products/old/` })] })]), 'روی همین صفحه نیست');
has('مدل بی Offer', productSchemaProblems([grp({ hasVariant: [variant('L6B', { offers: undefined })] })]), 'Offer ندارد');
has('کد نادیدنی', productSchemaProblems([grp({}, '<p>ساگا</p><p>گیرنده L6B گیرنده L8B L8B RX</p>')]), 'sku مدل «L6B-RX»');
const order = (html) => sharedPageOrderProblems([{ route: '/categories/x/', html }], ['shared-rx']);
eq('کارت با «انتخاب مدل»', order('<a href="/products/shared-rx/">انتخاب مدل</a><button data-cart-add="shared-rx-l6b">x</button>'), []);
has('دکمه‌ی سبد خرید برای خود صفحه‌ی مشترک', order('<button data-cart-add="shared-rx">+ سبد</button>'), 'انتخاب مدل');
has('دکمه‌ی استعلام برای خود صفحه‌ی مشترک', order("<button data-quote-add='shared-rx'>+</button>"), 'انتخاب مدل');

if (failed) {
  console.error(`\n❌ ${failed} مورد ناموفق`);
  process.exit(1);
}
console.log('\nهمه‌ی آزمون‌های ممیزی build گذشت.');
