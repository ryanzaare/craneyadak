// src/lib/variants.ts
// ---------------------------------------------------------------------------
// چند مدل روی یک صفحه‌ی مشترک (کارفرما، ۳ دی ۱۴۰۵؛ backlog O86). منطق خالص، بی شبکه — آزمون: variants.test.mts.
//
// هر مدل در وردپرس یک «محصول» جداست با قیمت، موجودی و کد خودش (class-product-variants.php)، ولی روی سایت صفحه، کارت،
// نشانی sitemap و نتیجه‌ی جستجوی جدا ندارد: به فهرست `variants` محصول صفحه‌ی مشترک می‌پیوندد و از فهرست اصلی بیرون می‌رود.
// این کار یک بار در getAllProducts انجام می‌شود، پس هیچ صفحه‌ای لازم نیست گونه‌ها را خودش کنار بگذارد.
//
// ⚠️ قاعده‌ی ایمنی: خود صفحه‌ی مشترک هرگز به سبد نمی‌رود. «گیرنده‌ی ساگا» بی مدل یعنی قطعه‌ی اشتباه روی جرثقیل. هر جا دکمه‌ی
// سبد ساخته می‌شود باید اول hasVariants را بسنجد و به‌جایش «انتخاب مدل» بگذارد؛ نگهبان خروجی build:
// build-audit.mjs (sharedPageOrderProblems).
// ---------------------------------------------------------------------------
import { schemaSku } from './schema-sku.ts';
import { computePrice, type PriceState, type PricingInput } from './pricing.ts';

export interface VariantLink {
  parent: string;
  label: string;
}

export interface VariantShape {
  slug: string;
  name: string;
  variantLabel: string | null;
  variants: VariantShape[];
}

/** «L6B» → «l6b»: کلید نشانی `?model=` و شناسه‌ی پنل. */
export function modelKey(label: string): string {
  return label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/**
 * گونه‌ها را به محصول صفحه‌ی مشترکشان می‌چسباند و از فهرست برمی‌دارد.
 *
 * ⚠️ رابطه‌ی خراب (صفحه‌ی مشترک نیست یا پیش‌نویس است، خود-ارجاع، زنجیره، نام تکراری) = مدل از سایت *کنار می‌ماند* و هشدار
 * چاپ می‌شود؛ نه صفحه‌ی جدا، نه شکست build. صفحه‌ی جدا یعنی همان صفحه‌ی نازک تکراری که این طرح برای حذفش است، و شکست build
 * یعنی مدیری که صفحه‌ی مشترک را موقتاً پیش‌نویس کرده کل انتشار سایت را بخواباند. پنل نامک غلط را هنگام ذخیره رد می‌کند.
 */
export function attachVariants<T extends VariantShape>(products: T[], links: ReadonlyMap<string, VariantLink>, warn: (m: string) => void = () => {}): T[] {
  if (links.size === 0) return products;
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const children = new Map<string, T[]>();
  for (const p of products) {
    const link = links.get(p.slug);
    if (!link) continue;
    const problem = !bySlug.has(link.parent) ? `صفحه‌ی مشترک «${link.parent}» منتشر نیست`
      : link.parent === p.slug ? 'گونه‌ی خودش است'
      : links.has(link.parent) ? `«${link.parent}» خودش گونه است`
      : modelKey(link.label) === '' ? `نام کوتاه «${link.label}» حرف یا رقم لاتین ندارد`
      : (children.get(link.parent) ?? []).some((c) => modelKey(c.variantLabel!) === modelKey(link.label)) ? `نام کوتاه «${link.label}» تکراری است`
      : null;
    if (problem) {
      warn(`مدل «${p.slug}» روی سایت نیست: ${problem}.`);
      continue;
    }
    children.set(link.parent, [...(children.get(link.parent) ?? []), { ...p, variantLabel: link.label.trim() }]);
  }
  return products
    .filter((p) => !links.has(p.slug))
    .map((p) => {
      const list = children.get(p.slug);
      if (!list) return p;
      // عددی: L4، L6، L6B، L8، L8B — نه ترتیب ثبت در پنل.
      return { ...p, variants: list.sort((a, b) => a.variantLabel!.localeCompare(b.variantLabel!, 'en', { numeric: true })) };
    });
}

export const hasVariants = (p: { variants: unknown[] }): boolean => p.variants.length > 0;

/**
 * قیمت برای کارت، ردیف، فیلتر و قفسه. محصول معمولی = خود computePrice. صفحه‌ی مشترک = کم‌ترین قیمت *جاری* میان مدل‌ها (با «از»
 * نشان داده می‌شود)؛ اگر هیچ مدلی قیمت جاری ندارد، بی قیمت — «آخرین قیمت» یک مدل قیمت صفحه‌ی پنج مدل نیست.
 * ⚠️ در JSON-LD به کار نرود: هر Offer مال یک مدل است.
 */
export function listPrice(p: PricingInput & { variants: PricingInput[] }, now: Date = new Date()): PriceState {
  const own = computePrice(p, now);
  if (!hasVariants(p)) return own;
  const offers = p.variants.map((v) => computePrice(v, now)).filter((s) => s.offer && s.effective !== null);
  if (offers.length === 0) return computePrice({ ...p, buyMode: 'rfq' }, now);
  return offers.reduce((a, b) => (b.effective! < a.effective! ? b : a));
}

/**
 * مدل‌هایی که در JSON-LD گونه می‌شوند: پیشنهاد جاری *و* کد فنی دارند.
 * ⚠️ کد شرط است (۸ دی ۱۴۰۵): گوگل برای هر گونه sku یکتا می‌خواهد و build-audit گونه‌ی بی کد را رد می‌کند. گیرنده‌های L4، L6 و L8 کد
 * ندارند؛ بی این شرط، نخستین قیمتی که مدیر در پنل برایشان می‌نوشت انتشار کل سایت را می‌خواباند. قیمتشان روی صفحه هست، فقط در
 * داده‌ی ساختاریافته نیست. کد ساخته نمی‌شود (قاعده‌ی ۲).
 */
export function schemaModels<T extends PricingInput & { sku: string | null }>(variants: T[], now: Date = new Date()): { v: T; price: PriceState }[] {
  return variants
    .map((v) => ({ v, price: computePrice(v, now) }))
    .filter(({ v, price }) => price.offer && price.effective !== null && schemaSku(v.sku) !== null);
}

/** برای فیلتر «موجود»: دست‌کم یک مدل موجود است. ⚠️ نشان موجودی روی کارت نه — «موجود» برای هر پنج مدل خوانده می‌شود. */
export function filterStock<S extends string>(p: { stockStatus: S; variants: { stockStatus: S }[] }): S {
  return p.variants.find((v) => v.stockStatus === 'in_stock')?.stockStatus ?? p.stockStatus;
}

/** نشانی یک مدل روی صفحه‌ی مشترک. ⚠️ فقط JSON-LD، سبد و واتساپ؛ هرگز <a> در HTML (check-crawl-traps: پیوند داخلی با ? ممنوع). */
export function modelPath(parentSlug: string, label: string): string {
  return `/products/${parentSlug}/?model=${modelKey(label)}`;
}

/** واژه‌های جستجوی داخلی: نام، کد و گونه‌ی نوشتاری هر مدل به همین یک صفحه می‌رسد؛ مدل‌ها مدخل جدا ندارند (قاعده‌ی ۱۱). */
export function searchAka(p: { aka: string[]; variants: { name: string; sku: string | null; aka: string[] }[] }): string[] {
  return [...p.aka, ...p.variants.flatMap((v) => [v.name, v.sku ?? '', ...v.aka])].filter(Boolean);
}

/** نشانی قدیمی هر مدل → صفحه‌ی مشترک. از داده‌ی وردپرس، نه فهرست دستی: با بیرون‌آوردن مدل از گروه، ریدایرکتش هم می‌رود. */
export function variantRedirects(products: { slug: string; variants: { slug: string }[] }[]): Record<string, string> {
  return Object.fromEntries(products.flatMap((p) => p.variants.map((v) => [`/products/${v.slug}`, `/products/${p.slug}/`])));
}

/**
 * دکمه‌های فیلتر انتخابگر مدل، از توضیح کوتاه خود مدل‌ها در وردپرس («۴ دکمه، دو سرعته، بی قارچی»؛ ۷ دی ۱۴۰۵).
 *
 * هر جای جمله یک ویژگی است: جای اول تعداد دکمه، جای دوم سرعت و … . فیلد تازه‌ی ACF نمی‌خواهد و متن همچنان در پنل عوض می‌شود.
 * ⚠️ اگر توضیح‌ها هم‌شکل نباشند (یکی سه بخش، دیگری چهار) هیچ فیلتری ساخته نمی‌شود؛ فیلترِ نیمه‌درست مدلی را پنهان می‌کند که
 * به کار خریدار می‌آید. زیر شش مدل هم نه: فهرست کوتاه با یک نگاه خوانده می‌شود.
 */
export function modelFacets(summaries: (string | null)[]): string[][] {
  if (summaries.length < 6) return [];
  const rows = summaries.map(modelTraits);
  const width = rows[0]!.length;
  if (width < 2 || rows.some((r) => r.length !== width)) return [];
  return rows[0]!
    .map((_, i) => [...new Set(rows.map((r) => r[i]!))].sort((a, b) => a.localeCompare(b, 'fa', { numeric: true })))
    .filter((values) => values.length > 1 && values.length < 6);
}

/** «۴ دکمه، دو سرعته، بی قارچی» → سه ویژگی. */
export function modelTraits(summary: string | null): string[] {
  return (summary ?? '').split('،').map((t) => t.trim()).filter(Boolean);
}
