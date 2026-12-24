// src/lib/filter-attrs.ts — صفت‌های داده‌ی هر کارت/ردیف برای فیلتر سمت کلاینت (CategoryFilterBar)
// ---------------------------------------------------------------------------
// ⚠️ یک تابع برای صفحه‌ی دسته و آرشیو /products/ (۳ آذر ۱۴۰۵). پیش از این هر صفحه نسخه‌ی خودش را داشت و از هم
// جدا شده بودند: صفحه‌ی دسته data-price و data-modified نداشت (مرتب‌سازی آنجا بی‌اثر می‌ماند) و آرشیو data-spec
// نداشت. ⚠️ هر محصول دو بار در DOM است (نمای جدول و کارت)؛ شمار نتیجه با data-slug یکتا می‌شود.
// ---------------------------------------------------------------------------
import { specValue, IP_LABEL, type ResolvedFacet } from '../data/filters';
import { listPrice, filterStock, type CraneProduct } from './wp';
import { parseIp, fitTokens } from '../components/category-filter';

/**
 * کد IP یکسان‌شده («IP65») از ردیف «درجه حفاظت»؛ null = ثبت نشده.
 * ⚠️ فقط همان ردیف، با نام *برچسب*؛ جستجوی IP در همه‌ی مشخصات «IP65» وسط جمله‌ی بی‌ربط را گواهی حساب می‌کرد.
 */
export function ipCode(p: Pick<CraneProduct, 'technicalSpecs'>): string | null {
  const row = p.technicalSpecs.find((s) => s.label.trim() === IP_LABEL);
  return row ? parseIp(row.value) : null;
}

/** docs = اسلاگ کالاهایی که کاتالوگ PDF پیوندشده دارند (getCatalogs) — فیلتر «دارای کاتالوگ». */
export function filterAttrs(p: CraneProduct, facets: ResolvedFacet[], docs: ReadonlySet<string> = new Set()): Record<string, string> {
  const price = listPrice(p); // صفحه‌ی مشترک: کم‌ترین قیمت جاری مدل‌ها
  const attrs: Record<string, string> = {
    'data-cat-item': '',
    'data-slug': p.slug,
    'data-brand': p.brandSlug ?? '',
    'data-categories': p.categorySlugs.join(' '),
    'data-stock': filterStock(p),
    // «دارای قیمت» از قیمت *موثر* (با تخفیف فعال)، نه از buyMode — listPrice/computePrice تنها مرجع قیمت است.
    'data-priced': price.payable ? '1' : '0',
    'data-price': price.payable && price.effective !== null ? String(price.effective) : '',
    'data-modified': p.modified ?? '',
    // فقط «اصلی» ثبت‌شده؛ ثبت‌نشده هرگز اصل حساب نمی‌شود (ادعای اصالت باید صریح باشد).
    'data-original': p.authenticity === 'original' ? '1' : '0',
    // «جستجو در نتایج»: نام و کد فنی، همان چیزی که خریدار تایپ می‌کند.
    'data-text': [p.name, p.sku, ...p.variants.map((v) => v.sku ?? v.variantLabel)].filter(Boolean).join(' '),
    'data-discount': price.payable && price.onSale ? '1' : '0',
    'data-catalog': docs.has(p.slug) ? '1' : '0',
    'data-ip': ipCode(p) ?? '',
    // نشانه‌ها با فاصله جدا؛ fitKey فاصله‌ی درون نام را «-» کرده است.
    'data-fits': fitTokens(p.compatibleModels).join(' '),
    // بازدید واقعی از وردپرس؛ بی‌داده = ۰ (مرتب‌سازی «پربازدیدترین» آن را در ترتیب build رها می‌کند).
    'data-views': String(Math.max(0, p.viewCount ?? 0)),
  };
  for (const f of facets) {
    const raw = specValue(p, f.specLabel);
    if (raw) attrs[`data-spec-${f.id}`] = raw;
  }
  return attrs;
}
