// src/lib/shelves.ts — انتخاب خالص قفسه‌های صفحه‌ی اصلی (بی import تا آزمون Node اجرایش کند: shelves.test.mts).
// مصرف: src/lib/storefront.ts (لایه‌ی داده) و src/pages/index.astro.

export interface ShelfItem {
  slug: string;
  /** شناسه‌ی نوشته در وردپرس (databaseId) — با هر نوشته‌ی تازه بزرگ‌تر می‌شود. */
  wpId: number | null;
  modified?: string | null;
}

/**
 * تازه‌ترین = آخرین *ساخته‌شده*، نه آخرین ویرایش‌شده.
 * ⚠️ نسخه‌ی قبل با `modified` مرتب می‌کرد: روزی که کارفرما قیمت همه‌ی کالاها را پشت سر هم وارد کرد (۲۲ آذر ۱۴۰۵) ترتیب
 * «تازه‌ترین» ترتیب قیمت‌گذاری شد. شناسه‌ی نوشته با ویرایش عوض نمی‌شود و فیلد تازه‌ای هم در CORE_FIELDS نمی‌خواهد.
 * رکورد بی شناسه (داده‌ی نمونه) آخر می‌آید.
 */
export function newestFirst(a: ShelfItem, b: ShelfItem): number {
  return (b.wpId ?? -1) - (a.wpId ?? -1);
}

/** `n` قلم اول که در `taken` نیستند — هیچ کالایی در دو قفسه‌ی پشت سر هم تکرار نمی‌شود. */
export function without<T extends ShelfItem>(items: readonly T[], taken: readonly ShelfItem[], n: number): T[] {
  const seen = new Set(taken.map((p) => p.slug));
  return items.filter((p) => !seen.has(p.slug)).slice(0, n);
}
