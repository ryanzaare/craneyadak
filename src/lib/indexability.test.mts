// src/lib/indexability.test.mts — node --experimental-strip-types --no-warnings src/lib/indexability.test.mts
import { productReadiness, categoryReadiness, brandReadiness, siloReadiness, CONTENT_SILOS, blocksWordCount, blocksImageCount, THRESHOLDS, POLICY, CONTENT_CATEGORIES } from './indexability.ts';

let failed = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → ${extra}`}`);
  if (!ok) failed++;
};
const long = 'این یک توضیح واقعی و کامل درباره‌ی قطعه است که به اندازه‌ی کافی بلند نوشته شده و برای خریدار صنعتی معنا دارد، نه جای‌گذار.';
const full = { name: 'ریموت', sku: 'X-1', brandSlug: 'saga', categorySlugs: ['remote-control'], images: [{ url: 'u' }], summary: long, bodyHtml: '', isDemo: false };

console.log('── محصول');
t('کامل = آماده', productReadiness(full).ready);
t('متن در bodyHtml هم شمرده می‌شود', productReadiness({ ...full, summary: '', bodyHtml: `<p>${long}</p>` }).ready);
t('HTML بی‌متن شمرده نمی‌شود', !productReadiness({ ...full, summary: '', bodyHtml: '<p><br></p><script>alert(1)</script>' }).ready);
for (const [k, v, label] of [
  ['brandSlug', null, 'برند'],
  ['categorySlugs', [], 'دسته'],
  ['images', [], 'تصویر'],
  ['summary', 'کوتاه', 'متن'],
  ['name', '', 'نام'],
  ['isDemo', true, 'نمایشی'],
] as const) {
  const r = productReadiness({ ...full, [k]: v });
  t(`ناقص (${label}) → noindex`, !r.ready && r.missing.length === 1, JSON.stringify(r));
}
t('همه‌چیز خالی (محصول آزمایشی فعلی بدون تصویر)', productReadiness({ name: 'x', sku: 'SAGA1-L12', brandSlug: 'saga', categorySlugs: ['a'], images: [], summary: '', bodyHtml: '' }).missing.length === 2);
t('بدون کد فنی (نیمی از کاتالوگ) محصول کامل است', productReadiness({ ...full, sku: null }).ready && productReadiness({ ...full, sku: '' }).ready);
t('ورودی تهی', !productReadiness({}).ready);

console.log('── دسته و برند');
t('خالی → noindex', !categoryReadiness({ readyProducts: 0, contentWords: 0 }).ready);
t('یک محصول آماده → ایندکس', categoryReadiness({ readyProducts: 1, contentWords: 0 }).ready);
t('محصول ناقص دسته را ایندکس نمی‌کند (readyProducts=0)', !categoryReadiness({ readyProducts: 0, contentWords: 10 }).ready);
t('سیاست فعلی: محتوا به‌تنهایی برند را ایندکس می‌کند، دسته را نه', POLICY.brandByContent === true && POLICY.categoryByContent === false);
t('محتوای ۳۰۰ کلمه‌ای و حتی ۵۰۰۰ کلمه‌ای بدون محصول → noindex', !categoryReadiness({ readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready && !categoryReadiness({ readyProducts: 0, contentWords: 5000 }).ready);
t('(کلید روشن) محتوای نهایی ≥۳۰۰ کلمه → ایندکس', categoryReadiness({ readyProducts: 0, contentWords: THRESHOLDS.categoryWords, contentAlone: true }).ready);
t('(کلید روشن) ۲۹۹ کلمه → noindex', !categoryReadiness({ readyProducts: 0, contentWords: THRESHOLDS.categoryWords - 1, contentAlone: true }).ready);
t('بازنویسی عمدی', categoryReadiness({ readyProducts: 0, contentWords: 0, override: true }).ready);
t('استثنا: دسته‌ی فهرست‌شده با ۳۰۰ کلمه بی محصول → ایندکس', categoryReadiness({ slug: 'electric-chain-hoist', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: همان دسته با ۲۹۹ کلمه → noindex', !categoryReadiness({ slug: 'electric-chain-hoist', readyProducts: 0, contentWords: THRESHOLDS.categoryWords - 1 }).ready);
t('استثنا: دسته‌ی دوم (wire-rope-hoist) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'wire-rope-hoist', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی دوم با ۲۹۹ کلمه → noindex', !categoryReadiness({ slug: 'wire-rope-hoist', readyProducts: 0, contentWords: THRESHOLDS.categoryWords - 1 }).ready);
t('استثنا: دسته‌ی فهرست‌نشده با ۵۰۰۰ کلمه → noindex', !categoryReadiness({ slug: 'crane-drum', readyProducts: 0, contentWords: 5000 }).ready);
t('استثنا: بی نامک → noindex (فراخوانی قدیمی بی‌صدا باز نمی‌کند)', !categoryReadiness({ readyProducts: 0, contentWords: 5000 }).ready);
t('استثنا: نامک ناقص یا بزرگ‌حرف باز نمی‌کند', !categoryReadiness({ slug: 'electric-chain', readyProducts: 0, contentWords: 5000 }).ready && !categoryReadiness({ slug: 'Electric-Chain-Hoist', readyProducts: 0, contentWords: 5000 }).ready);
t('استثنا: دسته‌ی سوم (control-switch) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'control-switch', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی چهارم (gearbox-motor) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'gearbox-motor', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی پنجم (crane-hook) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'crane-hook', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی ششم (brake-magnet) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'brake-magnet', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی هفتم (loading-equipment) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'loading-equipment', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی هشتم (wire-rope) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'wire-rope', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی نهم (brake-wheel-disc) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'brake-wheel-disc', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی دهم (rectifier) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'rectifier', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی یازدهم (manual-chain-hoist) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'manual-chain-hoist', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی دوازدهم (rope-guide) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'rope-guide', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی سیزدهم (contactor) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'contactor', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('استثنا: دسته‌ی چهاردهم (microswitch) با ۳۰۰ کلمه → ایندکس', categoryReadiness({ slug: 'microswitch', readyProducts: 0, contentWords: THRESHOLDS.categoryWords }).ready);
t('فهرست استثنا فقط چهارده نامک است (افزودن تصمیم کارفرماست)', CONTENT_CATEGORIES.length === 14 && CONTENT_CATEGORIES.join() === 'electric-chain-hoist,wire-rope-hoist,control-switch,gearbox-motor,crane-hook,brake-magnet,loading-equipment,wire-rope,brake-wheel-disc,rectifier,manual-chain-hoist,rope-guide,contactor,microswitch');
t('برند: ۱۵۰ کلمه بدون محصول → ایندکس (سیاست فعلی)', brandReadiness({ contentImages: THRESHOLDS.brandImages, readyProducts: 0, contentWords: THRESHOLDS.brandWords }).ready);
t('برند: ۱۴۹ کلمه بدون محصول → noindex (سیاست فعلی)', !brandReadiness({ contentImages: THRESHOLDS.brandImages, readyProducts: 0, contentWords: THRESHOLDS.brandWords - 1 }).ready);
t('برند (کلید خاموش): ۵۰۰۰ کلمه → noindex', !brandReadiness({ contentImages: THRESHOLDS.brandImages, readyProducts: 0, contentWords: 5000, contentAlone: false }).ready);
t('برند با متن بلند ولی دو عکس → noindex (دماگ، ۲۲ آذر ۱۴۰۵)', !brandReadiness({ readyProducts: 0, contentWords: 5000, contentImages: THRESHOLDS.brandImages - 1 }).ready);
t('برند بی عکس ولی با محصول کامل → ایندکس', brandReadiness({ readyProducts: 1, contentWords: 0, contentImages: 0 }).ready);
t('شمارش تصویر: پیش‌نویس شمرده نمی‌شود', blocksImageCount([{ bodyHtml: '<img src="a"><p>x</p><IMG src="b">' }, { asideHtml: '<img src="c">' }, { needsReview: true, bodyHtml: '<img src="d">' }]) === 3 && blocksImageCount(undefined) === 0);
t('برند (کلید روشن): ۱۵۰ کلمه → ایندکس', brandReadiness({ contentImages: THRESHOLDS.brandImages, readyProducts: 0, contentWords: THRESHOLDS.brandWords, contentAlone: true }).ready);
t('برند (کلید روشن): ۱۴۹ کلمه → noindex', !brandReadiness({ contentImages: THRESHOLDS.brandImages, readyProducts: 0, contentWords: THRESHOLDS.brandWords - 1, contentAlone: true }).ready);
t('برند با یک محصول کامل → ایندکس', brandReadiness({ contentImages: THRESHOLDS.brandImages, readyProducts: 1, contentWords: 0 }).ready);
t('برند خالی → noindex', !brandReadiness({ contentImages: THRESHOLDS.brandImages, readyProducts: 0, contentWords: 0 }).ready);

console.log('── blocksWordCount');
const w = (n: number) => Array.from({ length: n }, (_, i) => `کلمه${i}`).join(' ');
t('متن بلوک', blocksWordCount([{ heading: 'عنوان', bodyHtml: `<p>${w(9)}</p>` }]) === 10);
t('بلوک نیاز به بازبینی شمرده نمی‌شود', blocksWordCount([{ needsReview: true, bodyHtml: w(500) }]) === 0);
t('جدول، پرسش، قطعه و مشخصات', blocksWordCount([{ rows: [{ cells: ['الف ب', 'ج'] }], faqs: [{ question: 'چرا؟', answer: 'چون این' }], parts: [{ partName: 'ترمز', failureReason: 'سایش لنت' }], specs: [{ label: 'ولتاژ', value: '۲۲۰' }] }]) === 11);
t('تهی/undefined', blocksWordCount(undefined) === 0 && blocksWordCount([]) === 0);
const mixed = blocksWordCount([{ bodyHtml: w(200) }, { needsReview: true, bodyHtml: w(200) }, { bodyHtml: w(150) }]);
t('جمع بلوک‌های نهایی بدون پیش‌نویس‌ها', mixed === 350, String(mixed));
t('آستانه‌ی دسته با بلوک‌ها (کلید روشن)', categoryReadiness({ readyProducts: 0, contentWords: mixed, contentAlone: true }).ready);

if (failed) { console.error(`\n❌ ${failed} مورد ناموفق`); process.exit(1); }
console.log('── سیلو');
t('هیچ فرزند آماده‌ای → noindex', !siloReadiness([false, false, false]).ready);
t('بدون فرزند → noindex', !siloReadiness([]).ready);
t('یک فرزند آماده → ایندکس', siloReadiness([false, true, false]).ready);
t('بازنویسی عمدی', siloReadiness([false], true).ready);
const hub = { slug: 'lifting-rigging', contentWords: THRESHOLDS.categoryWords, contentImages: THRESHOLDS.brandImages };
t('استثنا: سیلوی فهرست‌شده با متن و تصویر خودش → ایندکس', siloReadiness([false], false, hub).ready);
t('استثنا: ۲۹۹ کلمه یا دو تصویر → noindex', !siloReadiness([false], false, { ...hub, contentWords: THRESHOLDS.categoryWords - 1 }).ready && !siloReadiness([false], false, { ...hub, contentImages: THRESHOLDS.brandImages - 1 }).ready);
t('استثنا: سیلوی دیگر با ۵۰۰۰ کلمه → noindex', !siloReadiness([false], false, { slug: 'rail-structure', contentWords: 5000, contentImages: 9 }).ready);
t('سیلوی دوم (brake) با متن خودش → ایندکس؛ سیلوی فهرست‌نشده → noindex', siloReadiness([false], false, { ...hub, slug: 'brake' }).ready && !siloReadiness([false], false, { ...hub, slug: 'hoists' }).ready);
t('فهرست سیلوها فقط دو نامک است (افزودن تصمیم کارفرماست)', CONTENT_SILOS.join() === 'lifting-rigging,brake');

console.log('\nهمه‌ی آزمون‌های آمادگی ایندکس گذشت.');
