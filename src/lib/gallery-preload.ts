// src/lib/gallery-preload.ts
// preload عکس اول گالری محصول در <head> (Layout.preloadImage). دلیل: کامنت preloadImage در Layout.astro.
// ⚠️ گزینه‌های getImage باید عیناً همان <Image> در RemoteImage.astro باشد (width/height ۹۰۰، widths، fit، format،
// quality)؛ نشانی فایل از هش همین گزینه‌ها ساخته می‌شود. نگهبان: check-speed-traps (preload بی <img> هم‌نشان build را می‌شکند).
import { getImage } from 'astro:assets';

export const GALLERY_SIZES = '(max-width: 767px) calc(100vw - 2rem), (max-width: 1279px) 47vw, 592px';

// ⚠️ کیفیت AVIF قاب گالری ۵۴، نه ۷۲ پیش‌فرض (۲۴ آذر ۱۴۰۵، اندازه‌گیری‌شده). Performance موبایل SAGA1-L12 و L10 ۰٫۹۸ بود و
// L6 ۰٫۹۹، با HTML بزرگ‌تر. LCP همان عکس اول گالری است و Lighthouse موبایل (۴۱۲px × DPR ۱٫۷۵) نسخه‌ی ۶۷۵w را می‌گیرد.
// LCP فقط با حجم همین فایل پله‌ای عوض می‌شود: ≤۲۵٫۴KB ⇒ ۲۱۰۵ms (۰٫۹۹)، ≥۲۷٫۳KB ⇒ ۲۲۵۴ms (۰٫۹۸). کوچک کردن HTML به
// اندازه‌ی ۸KB فقط FCP را بهتر کرد، نه LCP. حذف preload فونت امتیاز را به ۰٫۹۷ رساند. با q72، L12 ۳۲٫۵KB و L10 ۳۶٫۷KB بود؛
// با q54 به ۲۱ و ۲۳٫۶KB رسیدند. در مقایسه‌ی ۱:۱ برش‌ها تفاوت دیده نمی‌شد و برچسب‌های ریز خوانا ماندند.
// جزئیات قطعه از نمای ۱۶۰۰px با q72 دیده می‌شود: بزرگ‌نمایی هاور دسکتاپ و <dialog>، که این ثابت به آن‌ها دست نمی‌زند.
// نگهبان: check-speed-traps (نسخه‌ی موبایل عکس preload‌شده بالای ۲۴KiB، build را می‌شکند).
export const GALLERY_QUALITY = 54;

/** همان ترتیب ProductGallery: عکس رسمی سازنده پیش از عکس نصب در محل. */
export function firstGalleryImage<T extends { source?: string | null }>(images: T[]): T | undefined {
  return images.find((img) => img.source !== 'field') ?? images[0];
}

/**
 * عکس‌های گالری به ترتیب نمایش. انتخابگر مدل هم شماره‌ی اسلاید را از همین می‌گیرد، نه از ترتیب خام وردپرس.
 * ⚠️ سقف ۸ برای صفحه‌ی چند مدل کم بود (۷ دی ۱۴۰۵): XACA491 عکس نهم بود، بی‌صدا بریده شد و با انتخابش عکس مدل پیشین می‌ماند.
 */
export function galleryImages<T extends { source?: string | null }>(images: T[], models = 0): T[] {
  return [...images.filter((i) => i.source !== 'field'), ...images.filter((i) => i.source === 'field')].slice(0, Math.max(8, models + 3));
}

export async function galleryPreload(src: string | undefined): Promise<{ srcset: string; sizes: string } | undefined> {
  if (!src || !/^https?:\/\//i.test(src)) return undefined;
  const width = 900;
  const out = await getImage({
    src, width, height: width, widths: [width / 2, width * 0.75, width, width * 1.125, width * 1.5].map((w) => Math.round(w)),
    sizes: GALLERY_SIZES, fit: 'contain', format: 'avif', quality: GALLERY_QUALITY,
  });
  return out.srcSet?.attribute ? { srcset: out.srcSet.attribute, sizes: GALLERY_SIZES } : undefined;
}
