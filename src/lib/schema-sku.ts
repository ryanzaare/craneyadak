// src/lib/schema-sku.ts
/**
 * کد فنی به شکلی که گوگل در `sku` می‌پذیرد: بی فاصله و فقط نویسه‌ی ASCII (راهنمای Merchant listing، خوانده‌شده ۸ دی ۱۴۰۵).
 *
 * ⚠️ Search Console روی ۱۰ محصول «Invalid value in field sku» داد: «SAGA1-L12 TX» فاصله دارد. فقط داده‌ی ساختاریافته عوض می‌شود؛ کد روی
 * صفحه، سبد و واتساپ همان نوشته‌ی پلاک می‌ماند. کدی که ASCII نشود `null` است، نه کد ساختگی (قاعده‌ی ۲).
 */
export function schemaSku(sku: string | null | undefined): string | null {
  const code = (sku ?? '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[\u200b-\u200f\u2066-\u2069]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return /^[\x21-\x7e]+$/.test(code) ? code : null;
}
