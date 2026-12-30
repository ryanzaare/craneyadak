// src/lib/indexability.ts
// ---------------------------------------------------------------------------
// «آمادگی ایندکس» — تنها منبع تصمیم noindex برای محصول، دسته و برند (تصمیم کارفرما، ۱۸ مهر ۱۴۰۵):
//   • صفحه‌ی خالی/ناقص → noindex؛ به‌محض کامل‌شدن → *خودکار* ایندکس‌پذیر (build بعدی، بدون هیچ فهرست دستی).
// خالص و بدون وابستگی تا با ورودی خراب آزمون شود (indexability.test.mts).
//
// تعریف «کامل»:
//   محصول : نام + برند + دست‌کم یک دسته + دست‌کم یک تصویر + متن توضیحی (خلاصه+متن) ≥ ۱۰۰ کاراکتر؛ و نمایشی نباشد.
//           ⚠️ کد فنی (SKU) شرط *نیست*: کارفرما (۱۹ مهر ۱۴۰۵) گفت حدود نیمی از محصولات اصلاً کد فنی ندارند؛
//           شرط‌گذاشتن روی آن نیمی از کاتالوگ را برای همیشه noindex نگه می‌داشت. کدِ ساختگی هم ممنوع است (قاعده‌ی ۲).
//   دسته  : دست‌کم یک محصول *آماده*. (محتوای ≥ ۳۰۰ کلمه فقط وقتی POLICY.categoryByContent=true؛ فعلاً خاموش.)
//   برند  : دست‌کم یک محصول *آماده*، یا پروفایل کامل: ≥ ۱۵۰ کلمه *و* ≥ ۳ تصویر در متن (POLICY.brandByContent، از ۲۲ آذر ۱۴۰۵).
//   سیلو  : دست‌کم یک دسته‌ی فرزندِ *آماده* (یعنی دارای محصول کامل). تصمیم کارفرما ۱۹ مهر: همه‌ی برند/دسته/سیلو noindex تا محصول کامل بیاید.
// ⚠️ «محصول آماده» می‌شمرد، نه «هر محصولی»: محصول آزمایشی/ناقص یک دسته را ایندکس‌پذیر نمی‌کند.
// آستانه‌ها اینجا و فقط اینجا عوض می‌شوند.
// ---------------------------------------------------------------------------

export const THRESHOLDS = {
  productTextChars: 100,
  categoryWords: 300,
  brandWords: 150,
  /**
   * ⚠️ کلمه به‌تنهایی «پروفایل کامل» را نمی‌سنجد (۲۲ آذر ۱۴۰۵): در build آزمایشی، دماگ هم با متن قدیمی وردپرس (۱۵۰۰ کلمه، بی منبع،
   * بی عکس، با ظرفیت‌های تأییدنشده) همراه کونه‌کرین ایندکس‌پذیر شد. سه تصویر = قاعده‌ی ۱۵ (دو در متن + یکی پایانی)؛ هر برندی که
   * از content/ منتشر شود lint همین را، و منبع را، از پیش تضمین کرده است.
   */
  brandImages: 3,
} as const;

export interface ProductLike {
  name?: string | null;
  sku?: string | null;
  brandSlug?: string | null;
  categorySlugs?: readonly string[] | null;
  images?: readonly unknown[] | null;
  summary?: string | null;
  bodyHtml?: string | null;
  isDemo?: boolean;
}

export interface Readiness {
  ready: boolean;
  /** دلیل‌های ناقص‌بودن (فارسی) — در لاگ build چاپ می‌شود. */
  missing: string[];
}

const stripTags = (s: string) =>
  s
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function productReadiness(p: ProductLike): Readiness {
  const missing: string[] = [];
  if (p.isDemo) missing.push('نمونه‌ی نمایشی (DEMO-)');
  if (!p.name?.trim()) missing.push('نام');
  if (!p.brandSlug?.trim()) missing.push('برند');
  if (!p.categorySlugs?.length) missing.push('دسته');
  if (!p.images?.length) missing.push('تصویر');
  const text = stripTags(`${p.summary ?? ''} ${p.bodyHtml ?? ''}`);
  if (text.length < THRESHOLDS.productTextChars) missing.push(`متن توضیحی (${text.length} از ${THRESHOLDS.productTextChars} کاراکتر)`);
  return { ready: missing.length === 0, missing };
}

/** بلوک: فقط فیلدهای متنی شناخته‌شده؛ هر چیزی با needsReview=true شمرده نمی‌شود (پیش‌نویس است). */
export interface BlockLike {
  needsReview?: boolean;
  heading?: string;
  bodyHtml?: string;
  asideHtml?: string;
  intro?: string;
  calloutBody?: string;
  rows?: readonly { cells: readonly string[] }[];
  faqs?: readonly { question: string; answer: string }[];
  parts?: readonly { partName: string; failureReason: string }[];
  specs?: readonly { label: string; value: string }[];
}

const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

export function blocksWordCount(blocks: readonly BlockLike[] | null | undefined): number {
  let n = 0;
  for (const b of blocks ?? []) {
    if (b.needsReview) continue;
    const parts: string[] = [b.heading ?? '', stripTags(b.bodyHtml ?? ''), stripTags(b.asideHtml ?? ''), b.intro ?? '', b.calloutBody ?? ''];
    for (const r of b.rows ?? []) parts.push(r.cells.join(' '));
    for (const f of b.faqs ?? []) parts.push(f.question, f.answer);
    for (const x of b.parts ?? []) parts.push(x.partName, x.failureReason);
    for (const s of b.specs ?? []) parts.push(s.label, s.value);
    n += words(parts.join(' '));
  }
  return n;
}

/** تصویرهای داخل متن بلوک‌های نهایی (نه پیش‌نویس). */
export function blocksImageCount(blocks: readonly BlockLike[] | null | undefined): number {
  return (blocks ?? []).filter((b) => !b.needsReview).reduce((n, b) => n + (`${b.bodyHtml ?? ''}${b.asideHtml ?? ''}`.match(/<img\b/gi)?.length ?? 0), 0);
}

/**
 * ⚠️ آیا محتوا بی هیچ محصولی برای ایندکس کافی است؟ برای برند و دسته *جدا* تصمیم گرفته شده است:
 *   • برند: بله (۲۲ آذر ۱۴۰۵، با پروفایل کونه‌کرین؛ تصمیم O18 که کارفرما مدیریتش را سپرد). صفحه‌ی برند بدون محصول هم پاسخ
 *     خودِ جستجوست: «قطعات کونه کرین» یعنی معرفی، شناسایی مدل و استعلام با پلاک.
 *   • دسته: نه (کارفرما، ۱۹ مهر ۱۴۰۵). کسی که نام کالا را جستجو می‌کند کالا می‌خواهد؛ دسته‌ی بی محصول پاسخش نیست.
 * آستانه‌ی دسته و آزمون‌هایش مانده‌اند و فقط پشت کلید خودشان خاموش‌اند. سیلو تابع دسته‌های فرزند است.
 */
export const POLICY = { brandByContent: true, categoryByContent: false } as const;

/**
 * ⚠️ استثنای صریح و تک‌نشانی (کارفرما، ۲۸ آذر ۱۴۰۵: «Add exception»؛ دسته‌ی دوم ۲۹ آذر: «wire-rope-hoist approved»؛ دسته‌ی سوم ۳۰ آذر: «yes, do both»، control-switch؛ دسته‌ی چهارم ۱ دی: «Yes, index it»، gearbox-motor؛ دسته‌ی پنجم ۷ دی: «I approve all three for the crane hook page»، crane-hook؛ دسته‌ی ششم ۶ دی، گفتاری و مشروط به موافقت عامل seo که حاصل شد: «make it indexable if the um, SEO agent agrees»، brake-magnet؛ دسته‌ی هفتم ۷ دی: «i approve all your suggestions»، در پاسخ به درخواست صریح ایندکس همین صفحه، loading-equipment؛ دسته‌ی هشتم ۷ دی: «Yes, you can allow Google»، wire-rope؛ دسته‌ی نهم ۸ دی: «open the panel and do the step 1 yourself»، پاسخ به درخواست ایندکس همین صفحه، brake-wheel-disc؛ دسته‌ی دهم ۸ دی: «i approve those changes»، rectifier؛ دسته‌ی یازدهم ۹ دی: «i approve»، پاسخ به درخواست ایندکس همین صفحه، manual-chain-hoist؛ دسته‌ی دوازدهم ۹ دی: «approve all three»، پاسخ به درخواست ایندکس همین صفحه، rope-guide؛ دسته‌ی سیزدهم ۹ دی: «Yes, index it»، contactor؛ دسته‌ی چهاردهم ۹ دی: «Yes, index it»، microswitch): دسته‌های زیر محتوای تخصصی نهایی (≥ ۳۰۰ واژه‌ی منبع‌دار،
 * سه عکس و نمودار) دارد و بی محصول ایندکس می‌شود. فهرست *عمداً* کوتاه و دستی است — `categoryByContent: true` همه‌ی ~۳۳ دسته‌ی
 * قالبی (~۷۸۸ واژه‌ی متن قالب) را ایندکس می‌کرد و بودجه‌ی خزش کم (O51) را هدر می‌داد. هر افزودن به این فهرست تصمیم کارفرماست.
 * سیلو از این فهرست بهره نمی‌برد؛ سیلوی دارای متن تخصصی خودش فهرست جدا دارد (CONTENT_SILOS، پایین).
 * هماهنگ با CONTENT_CATEGORIES در scripts/build-audit.mjs (آنجا عمداً کپی است تا نگهبان از منطق این فایل مستقل بماند).
 */
export const CONTENT_CATEGORIES: readonly string[] = ['electric-chain-hoist', 'wire-rope-hoist', 'control-switch', 'gearbox-motor', 'crane-hook', 'brake-magnet', 'loading-equipment', 'wire-rope', 'brake-wheel-disc', 'rectifier', 'manual-chain-hoist', 'rope-guide', 'contactor', 'microswitch'];

export interface PageInput {
  readyProducts: number;
  contentWords: number;
  /** برای آزمون؛ پیش‌فرض کلید همان نوع صفحه در POLICY. */
  contentAlone?: boolean;
  /** بازنویسی عمدی کارفرما (INDEX_EMPTY_CATEGORIES=1 برای دسته). */
  override?: boolean;
}

function pageReadiness(input: PageInput, minWords: number, policy: boolean): Readiness {
  if (input.override) return { ready: true, missing: [] };
  const contentAlone = input.contentAlone ?? policy;
  const ready = input.readyProducts > 0 || (contentAlone && input.contentWords >= minWords);
  return {
    ready,
    missing: ready ? [] : [contentAlone ? `بدون محصول کامل و محتوای نهایی (${input.contentWords} از ${minWords} کلمه)` : 'بدون محصول کامل (سیاست: محتوا به‌تنهایی ایندکس نمی‌کند)'],
  };
}

/** `slug` اختیاری است؛ بی آن فقط محصول کامل (یا کلید POLICY) دسته را باز می‌کند. */
export const categoryReadiness = (i: PageInput & { slug?: string }) =>
  pageReadiness(i, THRESHOLDS.categoryWords, POLICY.categoryByContent || (!!i.slug && CONTENT_CATEGORIES.includes(i.slug)));
/** `contentImages` اجباری است تا هیچ فراخوانی بی‌صدا فقط کلمه را نسنجد. */
export const brandReadiness = (i: PageInput & { contentImages: number }): Readiness => {
  const enough = i.contentImages >= THRESHOLDS.brandImages;
  return pageReadiness({ ...i, contentAlone: (i.contentAlone ?? POLICY.brandByContent) && enough }, THRESHOLDS.brandWords, false);
};

/**
 * سیلو (والد دسته‌ها). متن مقدمه‌ی عمومی سیلو «محتوا» حساب نمی‌شود — کارفرما: «محتوا ندارد، noindex».
 * سیلو فقط وقتی ایندکس‌پذیر است که دست‌کم یک فرزندش آماده باشد. `children` = آمادگی هر دسته‌ی فرزند.
 *
 * ⚠️ استثنای جدا و تک‌نشانی (کارفرما، ۷ دی ۱۴۰۵: «approve»، O108): سیلوی فهرست‌شده در CONTENT_SILOS با متن تخصصی *خودش* در بلوک‌ها
 * (≥ ۳۰۰ واژه و ≥ ۳ تصویر) بی محصول ایندکس می‌شود. مقدمه‌ی عمومی همچنان شمرده نمی‌شود. lifting-rigging بیشترین نمایش سایت را داشت
 * و با noindex از نتایج می‌افتاد. دومی brake (کارفرما، ۸ دی ۱۴۰۵: «approve»، O118): تنها صفحه‌ای که برای «ترمز جرثقیل» نمایش داشت. افزودن نامک تازه تصمیم کارفرماست؛ کپی عمدی فهرست در scripts/build-audit.mjs.
 */
export const CONTENT_SILOS: readonly string[] = ['lifting-rigging', 'brake'];

export function siloReadiness(children: readonly boolean[], override = false, own?: { slug: string; contentWords: number; contentImages: number }): Readiness {
  if (override || children.some(Boolean)) return { ready: true, missing: [] };
  if (own && CONTENT_SILOS.includes(own.slug) && own.contentWords >= THRESHOLDS.categoryWords && own.contentImages >= THRESHOLDS.brandImages) return { ready: true, missing: [] };
  return { ready: false, missing: ['دسته‌ی فرزند دارای محصول کامل'] };
}
