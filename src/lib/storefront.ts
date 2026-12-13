// src/lib/storefront.ts
// ---------------------------------------------------------------------------
// انتخاب محصولات برای ویترین صفحه‌ی اصلی.
//
// مسئله‌ای که حل می‌کند: صفحه‌ی اصلی قبلی هیچ محصولی نشان نمی‌داد — فقط یک
// نوار جستجو. کاربر صنعتی که وارد می‌شد هیچ نشانه‌ای نمی‌دید که این‌جا
// واقعاً کالایی هست؛ حسِ «انبار خالی». اما راه‌حل، پرکردن صفحه با کارت‌های
// ساختگی نیست: اگر محصول واقعی وجود نداشته باشد، بخش اصلاً رندر نمی‌شود.
// ---------------------------------------------------------------------------
import { getAllProducts, computePrice, type CraneProduct } from './wp';
import { newestFirst } from './shelves';

export interface StorefrontSections {
  /** اقلام دارای تخفیف واقعی و فعال. */
  onSale: CraneProduct[];
  /** اقلام موجود در انبار با قیمت واقعی — قابل خرید فوری. */
  inStock: CraneProduct[];
  /** تازه‌ترین کالاهای افزوده‌شده (src/lib/shelves.ts) — قیمت‌دار یا نه؛ قفسه‌های بعدی تکراری‌ها را کنار می‌گذارند. */
  latest: CraneProduct[];
  /**
   * پربازدیدترین‌ها با شمار بازدید واقعی وردپرس (class-product-views.php). فقط کالای دارای بازدید ثبت‌شده؛
   * بی‌داده = آرایه‌ی خالی = بخش رندر نمی‌شود (هیچ کالایی بی‌دلیل «پربازدید» خوانده نمی‌شود).
   */
  popular: CraneProduct[];
  /** آیا اصلاً محصولی برای نمایش وجود دارد؟ */
  hasAny: boolean;
}

const LIMIT = 8;

function byModifiedDesc(a: CraneProduct, b: CraneProduct): number {
  const at = a.modified ? Date.parse(a.modified) : 0;
  const bt = b.modified ? Date.parse(b.modified) : 0;
  return bt - at;
}

/**
 * بخش‌های ویترین. هر بخش فقط محصولات واقعی دارد و اگر خالی باشد،
 * مصرف‌کننده آن را رندر نمی‌کند.
 */
export async function getStorefront(): Promise<StorefrontSections> {
  const all = await getAllProducts();

  const onSale = all.filter((p) => computePrice(p).onSale).sort(byModifiedDesc).slice(0, LIMIT);

  const inStock = all
    .filter((p) => computePrice(p).payable)
    .filter((p) => !onSale.some((s) => s.slug === p.slug))
    .sort(byModifiedDesc)
    .slice(0, LIMIT);

  const latest = [...all].sort(newestFirst).slice(0, LIMIT);

  const popular = all
    .filter((p) => (p.viewCount ?? 0) > 0)
    .sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0) || byModifiedDesc(a, b))
    .slice(0, LIMIT);

  return {
    onSale,
    inStock,
    latest,
    popular,
    hasAny: all.length > 0,
  };
}
