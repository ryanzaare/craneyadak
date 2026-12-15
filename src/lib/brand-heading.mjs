/**
 * اسم آغاز H1 و <title> صفحه‌ی برند — یک منبع برای قالب (`src/pages/brands/[slug].astro`) و lint محتوا.
 *
 * ⚠️ چرا (۲۳ آذر ۱۴۰۵): قالب برای همه‌ی برندها «قطعات {نام}» چاپ می‌کرد. از ایکوزی فقط ریموت و باتری فروخته می‌شود و
 * خریدار «ریموت ایکوزی» می‌جوید، نه «قطعات ایکوزی». فقط برندی اینجا می‌آید که صفحه‌اش برای آن اسم نوشته شده باشد؛ عوض
 * کردن عنوان صفحه‌ی زنده‌ی دیگر (مثل ساگا) پیش از بررسی Search Console رتبه را به خطر می‌اندازد (backlog O65).
 */
export const DEFAULT_BRAND_NOUN = 'قطعات';
/** @type {Record<string, string>} */
// تله کرین (۲۴ آذر ۱۴۰۵): سازنده فقط ریموت رادیویی می‌سازد؛ صفحه برای «ریموت کنترل تله کرین» نوشته شد.
const BRAND_NOUNS = { ikusi: 'ریموت کنترل', telecrane: 'ریموت کنترل' };

/** @param {string} slug @returns {string} */
export const brandNoun = (slug) => BRAND_NOUNS[slug] ?? DEFAULT_BRAND_NOUN;
