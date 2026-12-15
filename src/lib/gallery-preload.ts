// src/lib/gallery-preload.ts
// preload عکس اول گالری محصول در <head> (Layout.preloadImage). دلیل: کامنت preloadImage در Layout.astro.
// ⚠️ گزینه‌های getImage باید عیناً همان <Image> در RemoteImage.astro باشد (width/height ۹۰۰، widths، fit، format،
// quality)؛ نشانی فایل از هش همین گزینه‌ها ساخته می‌شود. نگهبان: check-speed-traps (preload بی <img> هم‌نشان build را می‌شکند).
import { getImage } from 'astro:assets';

export const GALLERY_SIZES = '(max-width: 767px) calc(100vw - 2rem), (max-width: 1279px) 47vw, 592px';

/** همان ترتیب ProductGallery: عکس رسمی سازنده پیش از عکس نصب در محل. */
export function firstGalleryImage<T extends { source?: string | null }>(images: T[]): T | undefined {
  return images.find((img) => img.source !== 'field') ?? images[0];
}

export async function galleryPreload(src: string | undefined): Promise<{ srcset: string; sizes: string } | undefined> {
  if (!src || !/^https?:\/\//i.test(src)) return undefined;
  const width = 900;
  const out = await getImage({
    src, width, height: width, widths: [width / 2, width * 0.75, width, width * 1.125, width * 1.5].map((w) => Math.round(w)),
    sizes: GALLERY_SIZES, fit: 'contain', format: 'avif', quality: 72,
  });
  return out.srcSet?.attribute ? { srcset: out.srcSet.attribute, sizes: GALLERY_SIZES } : undefined;
}
