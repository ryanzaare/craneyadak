// src/lib/video-schema.ts
// ---------------------------------------------------------------------------
// VideoObject برای ویدیوهای آپارات داخل صفحه، تا گوگل خود صفحه‌ی ما را نتیجه‌ی ویدیو بشناسد.
//
// چرا (۲۴ آذر ۱۴۰۵): Search Console با «Search type: Video» برای craneyadak.com در سه ماه صفر نمایش داشت، در حالی که
// ویدیوهای ما روی خود آپارات در گوگل رتبه گرفته بودند. یعنی همه‌ی اعتبار ویدیو به صفحه‌ی آپارات می‌رفت، نه به صفحه‌ی
// کالا. بلوک ویدیو تا کلیک فقط یک «جلد» است (facade؛ قفل سرعت در ContentBlocks.astro)، پس گوگل iframeای نمی‌بیند و
// بی داده‌ی ساخت‌یافته راهی برای فهمیدن ویدیو ندارد.
//
// داده از API عمومی آپارات در زمان build خوانده می‌شود (عنوان، توضیح، جلد، تاریخ، مدت). کارفرما ویدیو را در آپارات
// ویرایش می‌کند؛ نوشتن دوباره‌ی همین داده در وردپرس یعنی دو منبع که از هم جدا می‌شوند.
//
// ⚠️ گوگل VideoObject بی thumbnailUrl یا uploadDate را نامعتبر می‌داند و در Search Console خطا می‌دهد. پس اگر آپارات
// جواب ندهد یا یکی از این دو نباشد، هیچ اسکیمایی ساخته نمی‌شود (null) — اسکیمای ناقص بدتر از نبودنش است. صفحه همچنان
// ساخته می‌شود؛ ویدیو فقط سایت را به build وابسته نمی‌کند.
// ---------------------------------------------------------------------------

export interface AparatVideo {
  title?: unknown;
  description?: unknown;
  big_poster?: unknown;
  small_poster?: unknown;
  create_date?: unknown;
  duration?: unknown;
  frame?: unknown;
}

export interface VideoObjectLd {
  '@type': 'VideoObject';
  name: string;
  description: string;
  thumbnailUrl: string;
  uploadDate: string;
  duration?: string;
  embedUrl: string;
  url: string;
}

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** توضیح آپارات معمولاً با نشانی صفحه و امضای برند تمام می‌شود؛ برای اسکیما فقط متن، تا ۳۰۰ نویسه. */
export function cleanDescription(raw: string): string {
  const text = raw
    .replace(/&mdash;/g, '—')
    .replace(/&[a-z]+;/g, ' ')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^https?:\/\//.test(l))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > 300 ? `${text.slice(0, 297).trimEnd()}…` : text;
}

/**
 * پاسخ API آپارات ← VideoObject، یا null اگر داده‌ی لازم گوگل کامل نیست.
 * create_date آپارات به وقت تهران و بی منطقه‌ی زمانی است («2026-12-15 21:23:43»)؛ +03:30 صریح افزوده می‌شود
 * (ایران از ۱۴۰۱ ساعت تابستانی ندارد). تاریخ بی منطقه‌ی زمانی را گوگل هشدار می‌دهد.
 */
export function aparatVideoObject(
  v: AparatVideo | null | undefined,
  opts: { id: string; pageUrl: string; fallbackName: string },
): VideoObjectLd | null {
  if (!v) return null;
  const thumb = str(v.big_poster) || str(v.small_poster);
  const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(str(v.create_date));
  if (!/^https:\/\//.test(thumb) || !m) return null;
  const name = str(v.title) || opts.fallbackName;
  if (!name) return null;
  const secs = typeof v.duration === 'number' ? v.duration : Number(str(v.duration));
  const out: VideoObjectLd = {
    '@type': 'VideoObject',
    name,
    description: cleanDescription(str(v.description)) || name,
    thumbnailUrl: thumb,
    uploadDate: `${m[1]}T${m[2]}+03:30`,
    embedUrl: `https://www.aparat.com/video/video/embed/videohash/${opts.id}/vt/frame`,
    url: opts.pageUrl,
  };
  if (Number.isFinite(secs) && secs > 0) out.duration = `PT${Math.round(secs)}S`;
  return out;
}

// یک درخواست برای هر ویدیو در کل build (چند صفحه ممکن است یک ویدیو داشته باشند).
const cache = new Map<string, Promise<AparatVideo | null>>();

export function fetchAparatVideo(id: string): Promise<AparatVideo | null> {
  if (!/^[A-Za-z0-9]+$/.test(id)) return Promise.resolve(null);
  let p = cache.get(id);
  if (!p) {
    p = (async () => {
      try {
        const res = await fetch(`https://www.aparat.com/etc/api/video/videohash/${id}`, { signal: AbortSignal.timeout(10_000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { video?: AparatVideo };
        if (!json.video || !str(json.video.big_poster)) throw new Error('پاسخ بی ویدیو (حذف یا خصوصی؟)');
        return json.video;
      } catch (e) {
        // ⚠️ بلند گفته می‌شود: VideoObject که بی‌صدا نمی‌آید همان «سبز ولی کور» است که قاعده‌ی ۶ از آن می‌ترسد.
        console.warn(`⚠️ VideoObject ساخته نشد — آپارات ${id}: ${(e as Error).message}`);
        return null;
      }
    })();
    cache.set(id, p);
  }
  return p;
}
