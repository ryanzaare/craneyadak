// src/data/legacy-redirects.mjs
// ---------------------------------------------------------------------------
// **تنها منبع** ریدایرکت‌های قدیمی. دو خروجی از همین فهرست ساخته می‌شود:
//   • astro.config.mjs → صفحه‌ی meta-refresh (پشتیبان، وقتی سرور 301 ندارد)
//   • scripts/generate-htaccess.mjs → 301 واقعیِ Apache در dist/.htaccess
// قبلاً دو فهرست دستی (astro.config + public/_redirects) بود و
// `_redirects` قالب Netlify است که روی cPanel/Apache هیچ اثری نداشت.
//
// مقصد همیشه با «/» پایانی است (شکل canonical؛ نگاه کنید به src/lib/urls.mjs)
// تا ریدایرکت یک‌مرحله‌ای بماند، نه زنجیره‌ی «→ بدون / → با /».
// ---------------------------------------------------------------------------

export const SITE_ORIGIN = 'https://craneyadak.com';

export const LEGACY_REDIRECTS = {
  '/categories/remote-control': '/categories/control-safety/remote-control/',
  '/categories/conductor-bar': '/categories/power-supply/busbar-power-line/',
  '/categories/crane-wheels': '/categories/drive-units/crane-wheel/',
  '/categories/rope-guide': '/categories/hoist-accessories/rope-guide/',
  '/categories/crane-hook': '/categories/lifting-rigging/crane-hook/',
  '/categories/brake-disk': '/categories/brake/brake-wheel-disc/',
  // آدرس قدیمی «wire-rope-hoist» در واقع «موتور گیربکس و وینچ» بود (نه
  // جرثقیل بکسلی) — طبق blurb همان صفحه. بنابراین به موتور گیربکس می‌رود.
  '/categories/wire-rope-hoist': '/categories/drive-units/gearbox-motor/',
  // «جاروبک» در فهرست نهایی جا افتاده بود؛ کارفرما تایید کرد که فروخته
  // می‌شود و صفحه‌ی اختصاصی خودش را نگه می‌دارد (زیر سیلوی برق‌رسانی).
  // اسلاگ یکسان مانده و فقط یک سطح تودرتو شده است.
  '/categories/current-collector': '/categories/power-supply/current-collector/',
  // ⚠️ O41 موج ۱ — نشانی‌های دسته‌های جابه‌جاشده. این ۹ مورد باید **هم‌زمان**
  // با جابه‌جایی ترم‌ها در وردپرس push شوند: تا ترم جابه‌جا نشده، نشانی قدیمی
  // هنوز صفحه‌ی زنده است و ریدایرکت آن را از دسترس می‌برد؛ اگر ترم پیش از
  // ریدایرکت جابه‌جا شود، نشانی قدیمی ۴۰۴ می‌شود. جزئیات و ترتیب:
  // docs/research/taxonomy-v3-draft.md بخش ۴.
  '/categories/control-safety/microswitch': '/categories/sensors-limit/microswitch/',
  '/categories/control-safety/load-cell': '/categories/sensors-limit/load-cell/',
  '/categories/control-safety/anti-collision': '/categories/sensors-limit/anti-collision/',
  '/categories/control-safety/inverter': '/categories/electrical-panel/inverter/',
  '/categories/control-safety/contactor': '/categories/electrical-panel/contactor/',
  '/categories/control-safety/panel-equipment': '/categories/electrical-panel/panel-equipment/',
  '/categories/hoist-accessories/wire-rope-hoist': '/categories/hoists/wire-rope-hoist/',
  '/categories/hoist-accessories/electric-chain-hoist': '/categories/hoists/electric-chain-hoist/',
  '/categories/hoist-accessories/manual-chain-hoist': '/categories/hoists/manual-chain-hoist/',
  // بخش صنایع حذف شد — آدرس‌های قدیمی نباید ۴۰۴ بدهند.
  '/industries': '/categories/',
  // ⚠️ برگه‌های سایت وردپرسیِ پیشین با اسلاگ فارسی (Search Console ← Pages ← Not found (404)، ۲۰ آذر ۱۴۰۵؛ آخرین
  // خزش مرداد ۱۴۰۵). معادل امروزشان وجود دارد، پس ۳۰۱ — اعتبار پیوندهای قدیمی به صفحه‌ی تازه می‌رسد.
  '/درباره-ما': '/about/',
  '/تماس-با-ما': '/contact/',
  '/مقایسه-محصولات-2': '/compare/',
  // مقاله‌ی «کالیبراسیون لنت دماگ» (وردپرس 309) بازنشسته شد (کارفرما، ۳ دی ۱۴۰۵؛ O102): همان موضوع در مقاله‌ی چندبرندی
  // کامل‌تر آمده و دو صفحه بر سر یک جستجو رقابت می‌کردند. ⚠️ نوشته در وردپرس پیش‌نویس می‌ماند؛ اگر دوباره منتشر
  // شود، پشت این ۳۰۱ دیده نمی‌شود.
  '/blog/calibration-brake-pad-demag': '/blog/crane-brake-wear-adjustment/',
};

/** زیرمسیرهای این پیشوندها هم به همان مقصد می‌روند (فقط در .htaccess معنا دارد). */
export const LEGACY_WILDCARDS = ['/industries'];
