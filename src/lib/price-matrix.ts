// src/lib/price-matrix.ts
// ---------------------------------------------------------------------------
// جدول «قیمت ست، فرستنده و گیرنده‌ی هر مدل» در صفحه‌ی برند (۱۰ دی ۱۴۰۵). منطق خالص، بی شبکه — آزمون: price-matrix.test.mts.
//
// چرا: رقیب همین جدول را دستی می‌نویسد و هر ماه به‌روز می‌کند. قیمت ما در پنل وردپرس است و منقضی می‌شود، پس عدد دستی در متن صفحه
// پس از چند روز غلط می‌شد. این جدول در هر build از همان محصول‌ها ساخته می‌شود.
//
// ردیف از نامک ساخته می‌شود: `<مدل>` = ست، `<مدل>-transmitter` = فرستنده، `<مدل>-receiver` = گیرنده. مدل‌های صفحه‌ی مشترک
// (variants.ts) هم خوانده می‌شوند، چون گیرنده‌ی L4 تا L8B فقط آن‌جاست.
// ⚠️ برندی که چنین نامک‌هایی ندارد هیچ جدولی نمی‌گیرد (MIN_ROWS)؛ جدول یک‌ردیفه همان کارت است.
// ---------------------------------------------------------------------------
import { computePrice, schemaPriceValidUntil, type PriceState, type PricingInput } from './pricing.ts';

export const MIN_ROWS = 3;

export interface MatrixProduct extends PricingInput {
  slug: string;
  name: string;
  sku: string | null;
  variants: MatrixProduct[];
}

export interface MatrixCell {
  /** صفحه‌ی خود کالا؛ برای مدل صفحه‌ی مشترک، نشانی همان صفحه (بی `?model=`: check-crawl-traps). */
  slug: string;
  price: PriceState;
}

export interface MatrixRow {
  model: string;
  set: MatrixCell;
  transmitter: MatrixCell | null;
  receiver: MatrixCell | null;
}

const PART = /-(transmitter|receiver)$/;

export function priceMatrix(products: MatrixProduct[], now: Date = new Date()): MatrixRow[] {
  const cells = new Map<string, MatrixCell>();
  for (const p of products) {
    // ⚠️ صفحه‌ی مشترک خودش قیمت یک مدل نیست («از …»)؛ فقط مدل‌هایش خوانده می‌شوند.
    if (p.variants.length > 0) for (const v of p.variants) cells.set(v.slug, { slug: p.slug, price: computePrice(v, now) });
    else cells.set(p.slug, { slug: p.slug, price: computePrice(p, now) });
  }
  const rows = products
    .filter((p) => p.variants.length === 0 && !PART.test(p.slug) && p.sku)
    .map((p) => ({
      model: p.sku!,
      set: cells.get(p.slug)!,
      transmitter: cells.get(`${p.slug}-transmitter`) ?? null,
      receiver: cells.get(`${p.slug}-receiver`) ?? null,
    }))
    .filter((r) => r.transmitter || r.receiver)
    .sort((a, b) => a.model.localeCompare(b.model, 'en', { numeric: true }));
  // ⚠️ جدول با منقضی شدن همه‌ی قیمت‌ها پنهان نمی‌شود (یافته‌ی seo، ۱۰ دی ۱۴۰۵): متن صفحه به «لیست قیمت» اشاره می‌کند و اگر مدیر
  // قیمت‌ها را تازه نکند، بخش و H2 آن بی خبر ناپدید می‌شد. خانه‌ها «استعلام» می‌شوند.
  return rows.length >= MIN_ROWS ? rows : [];
}

/**
 * آخرین روزی (Y-m-d) که همه‌ی عددهای جدول درست‌اند.
 * ⚠️ schemaPriceValidUntil، نه price.validUntil: پایان تخفیف هم قیمت را عوض می‌کند، و این تاریخ باید با PriceTag و JSON-LD یکی باشد.
 */
export function matrixValidUntil(rows: MatrixRow[]): string | null {
  const dates = rows
    .flatMap((r) => [r.set, r.transmitter, r.receiver])
    .map((c) => (c ? schemaPriceValidUntil(c.price) : null))
    .filter((d): d is string => d !== null);
  return dates.length ? dates.reduce((a, b) => (b < a ? b : a)) : null;
}
