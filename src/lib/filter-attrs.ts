// src/lib/filter-attrs.ts — صفت‌های داده‌ی هر کارت/ردیف برای فیلتر سمت کلاینت (CategoryFilterBar)
// ---------------------------------------------------------------------------
// ⚠️ یک تابع برای صفحه‌ی دسته و آرشیو /products/ (۳ آذر ۱۴۰۵). پیش از این هر صفحه نسخه‌ی خودش را داشت و از هم
// جدا شده بودند: صفحه‌ی دسته data-price و data-modified نداشت (مرتب‌سازی آنجا بی‌اثر می‌ماند) و آرشیو data-spec
// نداشت. ⚠️ هر محصول دو بار در DOM است (نمای جدول و کارت)؛ شمار نتیجه با data-slug یکتا می‌شود.
// ---------------------------------------------------------------------------
import { specValue, type ResolvedFacet } from '../data/filters';
import { computePrice, type CraneProduct } from './wp';

/**
 * ⚠️ «درجه حفاظت» با نام *برچسب* خوانده می‌شود و مقدارش باید IP65 را داشته باشد؛ «NEMA 4 (IP65)» هم می‌شود.
 * جستجوی IP65 در *همه‌ی* مشخصات نمی‌کنیم تا «IP65» وسط یک جمله‌ی بی‌ربط به‌غلط گواهی حساب نشود.
 */
export function hasIp65(p: Pick<CraneProduct, 'technicalSpecs'>): boolean {
  const row = p.technicalSpecs.find((s) => s.label.trim() === 'درجه حفاظت');
  return !!row && /IP\s?65/i.test(row.value);
}

/** docs = اسلاگ کالاهایی که کاتالوگ PDF پیوندشده دارند (getCatalogs) — فیلتر «دارای کاتالوگ». */
export function filterAttrs(p: CraneProduct, facets: ResolvedFacet[], docs: ReadonlySet<string> = new Set()): Record<string, string> {
  const price = computePrice(p);
  const attrs: Record<string, string> = {
    'data-cat-item': '',
    'data-slug': p.slug,
    'data-brand': p.brandSlug ?? '',
    'data-categories': p.categorySlugs.join(' '),
    'data-stock': p.stockStatus,
    // «دارای قیمت» از قیمت *موثر* (با تخفیف فعال)، نه از buyMode — computePrice تنها مرجع قیمت است.
    'data-priced': price.payable ? '1' : '0',
    'data-price': price.payable && price.effective !== null ? String(price.effective) : '',
    'data-modified': p.modified ?? '',
    // فقط «اصلی» ثبت‌شده؛ ثبت‌نشده هرگز اصل حساب نمی‌شود (ادعای اصالت باید صریح باشد).
    'data-original': p.authenticity === 'original' ? '1' : '0',
    // «جستجو در نتایج»: نام و کد فنی، همان چیزی که خریدار تایپ می‌کند.
    'data-text': `${p.name} ${p.sku ?? ''}`.trim(),
    'data-discount': price.payable && price.onSale ? '1' : '0',
    'data-catalog': docs.has(p.slug) ? '1' : '0',
    'data-ip65': hasIp65(p) ? '1' : '0',
    // بازدید واقعی از وردپرس؛ بی‌داده = ۰ (مرتب‌سازی «پربازدیدترین» آن را در ترتیب build رها می‌کند).
    'data-views': String(Math.max(0, p.viewCount ?? 0)),
  };
  for (const f of facets) {
    const raw = specValue(p, f.specLabel);
    if (raw) attrs[`data-spec-${f.id}`] = raw;
  }
  return attrs;
}
