// src/lib/wp.ts
// ---------------------------------------------------------------------------
// لایه‌ی داده‌ی Headless WordPress (WPGraphQL + ACF Pro) — فقط زمان BUILD.
//
// قانون حاکم بر کل این فایل: یا داده‌ی واقعی، یا هیچ. هیچ مقداری حدس زده،
// جایگزین یا «تقریب» نمی‌شود. نبود داده همیشه بهتر از داده‌ی ساختگی است.
//
// معماری: تمام fetchها فقط در `getStaticPaths()` (زمان build) اجرا می‌شوند.
// خروجی سایت `output: 'static'` می‌ماند و بازدیدکننده هیچ وابستگی زمان‌اجرا
// به وردپرس ندارد.
//
// وابستگی وردپرسی: فقط WPGraphQL + WPGraphQL for ACF. عمداً از
// `taxQuery`/`metaQuery` استفاده نشده (هرکدام یک افزونه‌ی جانبی می‌خواهند)؛
// کل کاتالوگ یک‌بار در هر build واکشی و در حافظه فیلتر می‌شود.
//
// متغیر محیطی: `WP_GRAPHQL_URL` (بدون پیشوند PUBLIC_ — فقط سرورِ بیلد).
// ---------------------------------------------------------------------------

/**
 * دسترسی امن به `process.env` بدون وابستگی به تایپ‌های Node.
 * `import.meta.env` مقادیر فایل `.env` را می‌دهد، اما در CI/سرویس دیپلوی
 * متغیرها معمولاً فقط در `process.env` تزریق می‌شوند.
 */
const nodeEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
  ?.env;

const WP_BASE_URL: string | null =
  nodeEnv?.WP_GRAPHQL_URL || (import.meta.env.WP_GRAPHQL_URL as string | undefined) || null;

import { normalizeCommunity, type CommunityEntry } from './community';
import { schemaSku } from './schema-sku';
import { withTrailingSlash } from './urls.mjs';
import { sanitizeHtml } from './sanitize-html';
import { productReadiness } from './indexability';
// ⚠️ نوع‌ها و محاسبه‌ی قیمت در pricing.ts (بدون وابستگی، قابل آزمون با node).
import { computePrice, schemaPriceValidUntil, type BuyMode, type StockStatus, type PriceState } from './pricing';
export { computePrice, schemaPriceValidUntil };
import { attachVariants, hasVariants, listPrice, filterStock, modelKey, modelPath, schemaModels, type VariantLink } from './variants';
export { hasVariants, listPrice, filterStock, modelKey, modelPath };
export type { BuyMode, StockStatus, PriceState };

import { SILOS, ALL_CATEGORIES } from '../data/taxonomy';

const REQUEST_TIMEOUT_MS = 20_000;
const MAX_ATTEMPTS = 3;
const PAGE_SIZE = 100;
const MAX_PAGES = 100;

/** واحد پول — تمام قیمت‌ها به ریال ذخیره و نمایش داده می‌شوند. */
export const CURRENCY = 'IRR' as const;

// نرمال‌سازی محتوای کاربر در ماژول جدا نگه داشته شده تا منطق اسکیمای
// QAPage/AggregateRating قابل تست مستقل باشد.
export type { CommunityEntry } from './community';

export interface CraneImage {
  url: string;
  altText: string;
  width: number | null;
  height: number | null;
  /**
   * عکس رسمی سازنده یا عکس نصب در محل.
   *
   * قرارداد تشخیص: متن جایگزین (alt) عکس اگر با «نصب» یا «field:» شروع
   * شود، عکس میدانی است. عمداً از روی alt خوانده می‌شود نه یک فیلد ACF
   * جدید: مدیر محتوا در همان کتابخانه‌ی رسانه‌ی وردپرس و بدون یادگیری
   * هیچ فیلد تازه‌ای می‌تواند علامت بزند، و alt به‌هرحال باید پر شود.
   */
  source: ImageSource;
}

/**
 * منبع تصویر — تفکیک عکس رسمی سازنده از عکس نصب واقعی.
 *
 * چرا این تفکیک مهم است: عکس کاتالوگ سازنده تمیز و استودیویی است و به
 * خریدار می‌گوید «قطعه چه شکلی است». عکس نصب واقعی چیز دیگری می‌گوید:
 * «این قطعه واقعاً روی یک دستگاه مثل مال تو کار می‌کند». دومی برای
 * خریدار صنعتی به‌مراتب متقاعدکننده‌تر است — اما فقط اگر بداند کدام
 * کدام است. مخلوط‌کردنشان هر دو را بی‌اثر می‌کند.
 */
export type ImageSource = 'manufacturer' | 'field';

export interface SpecRow {
  label: string;
  value: string;
}

export interface OemReference {
  oemBrand: string;
  oemPartNumber: string;
}

export interface CompatibleModel {
  craneBrand: string;
  modelName: string;
}

/**
 * مسیر خرید. عمداً پیش‌فرض `rfq` است.
 *
 * چرا: در خرید صنعتی B2B، مدیر خرید برای قطعه‌ی گران و نیازمند تطابق فنی،
 * پیش‌فاکتور رسمی می‌خواهد تا چرخه‌ی تایید داخلی را طی کند — نه درگاه
 * پرداخت. «افزودن به سبد» فقط برای اقلام موجودِ کم‌ریسک منطقی است. اگر
 * وردپرس چیزی نگوید، امن‌ترین حالت استعلام است، نه ادعای فروش فوری.
 */
// اصالت کالا (اصلی / غیر اصلی) — منطق خالص در authenticity.ts (آزمون‌شده).
import { parseAuthenticity, AUTHENTICITY_LABEL, type Authenticity } from './authenticity';
export { parseAuthenticity, AUTHENTICITY_LABEL };
export type { Authenticity };

export interface CraneProduct {
  name: string;
  slug: string;
  sku: string | null;
  /** توضیح کوتاه (excerpt وردپرس) — بدون HTML. */
  summary: string | null;
  /** متن کامل توضیحات (HTML مورد اعتماد از ویرایشگر وردپرس). */
  bodyHtml: string | null;

  brandSlug: string | null;
  brandNameFa: string | null;
  brandNameEn: string | null;
  categorySlugs: string[];

  /** قیمت عادی به ریال. `null` یعنی قیمت واقعی نداریم. */
  price: number | null;
  /** قیمت تخفیف‌خورده به ریال، فقط اگر واقعاً ثبت شده باشد. */
  salePrice: number | null;
  /** بازه‌ی اعتبار تخفیف (ISO date) — ممکن است خالی باشد یعنی بدون محدودیت. */
  saleStart: string | null;
  saleEnd: string | null;

  buyMode: BuyMode;
  stockStatus: StockStatus;

  /**
   * از کوئری اختیاریِ جدا (fetchAuthenticity) می‌آید، نه کوئری اصلی: فیلد تازه‌ی
   * وابسته به نسخه‌ی افزونه است و نبودنش نباید کل سایت را بخواباند. null = ثبت‌نشده
   * یا افزونه هنوز قدیمی است. اختیاری است: بدون برچسب چیزی نمایش داده نمی‌شود.
   */
  authenticity: Authenticity | null;
  /** نام‌های دیگر / گونه‌های نوشتاری جستجو (قاعده‌ی ۱۱، افزونه ۳.۳۳.۰). روی صفحه دیده می‌شوند و در جستجوی سایت. */
  aka: string[];

  /**
   * آخرین تغییر/تأیید مقدار قیمت و پایان اعتبارش (ISO) — از کوئری
   * اختیاریِ جدا (fetchPriceValidity). null = افزونه هنوز این را ندارد
   * یا قیمت هرگز تأیید نشده؛ هر دو یعنی «پرداخت‌پذیر نیست» (پیش‌فرض امن).
   */
  priceUpdatedAt: string | null;
  priceValidUntil: string | null;
  /** سقف یک پرداخت درگاه (ریال) از cranePaymentRules؛ null = نامعلوم/بدون سقف. computePrice از آن می‌خواند. */
  maxOnlineAmount: number | null;

  /**
   * شمار بازدید واقعی صفحه از وردپرس (class-product-views.php) — کوئری اختیاریِ جدا (fetchViewCounts).
   * null = افزونه هنوز این را ندارد؛ برای مرتب‌سازی «پربازدیدترین» صفر حساب می‌شود، نه عدد ساختگی.
   */
  viewCount: number | null;

  images: CraneImage[];
  oemCrossReference: OemReference[];
  compatibleModels: CompatibleModel[];
  technicalSpecs: SpecRow[];

  /** تاریخ آخرین به‌روزرسانی محتوا در وردپرس (ISO). */
  modified: string | null;

  /** شناسه‌ی عددی وردپرس — برای ارسال پرسش/گزارش به REST لازم است. */
  wpId: number | null;

  /** پرسش‌ها، گزارش‌های نصب و نظرهای تاییدشده. */
  community: CommunityEntry[];

  /** نام کوتاه مدل (L6B) وقتی این محصول گونه‌ی یک صفحه‌ی مشترک است؛ وگرنه null. src/lib/variants.ts */
  variantLabel: string | null;
  /**
   * مدل‌های این صفحه‌ی مشترک، هر کدام با قیمت و موجودی خودش؛ خالی = محصول معمولی. ⚠️ پر باشد، خود این محصول هرگز به سبد
   * نمی‌رود (hasVariants) و قیمت کارتش listPrice است، نه computePrice.
   */
  variants: CraneProduct[];

  /**
   * داده‌ی نمایشی برای کار طراحی — محصول واقعی نیست.
   * این رکوردها روی صفحه نشان‌دار می‌شوند، `noindex` می‌گیرند و از نقشه‌ی
   * سایت حذف می‌شوند تا هرگز به‌عنوان موجودی واقعی ایندکس نشوند.
   */
  isDemo: boolean;
}

export function isWpConfigured(): boolean {
  return typeof WP_BASE_URL === 'string' && WP_BASE_URL.trim() !== '';
}

/**
 * خطای سطح GraphQL (نه شبکه) — یعنی سرور پاسخ داد اما خودِ کوئری را رد کرد.
 * این نوع خطا با تلاش مجدد درست نمی‌شود.
 */
export class WpGraphQLError extends Error {
  // عمداً از «parameter property» تایپ‌اسکریپت استفاده نشده: آن سینتکس نیاز
  // به ترنسپایل کامل دارد و در حالت strip-only (مثلاً اجرای مستقیم با Node
  // برای تست) پشتیبانی نمی‌شود. این شکل ساده همه‌جا کار می‌کند.
  readonly messages: string[];

  constructor(messages: string[]) {
    super(`خطای WPGraphQL: ${messages.join(' | ')}`);
    this.name = 'WpGraphQLError';
    this.messages = messages;
  }
}

/**
 * نسخه‌ی عمومی `wpQuery` برای ماژول‌های دیگر (مثل محتوای دسته‌بندی).
 * همان سیاست خطا: شکست شبکه‌ای retry، خطای GraphQL بدون retry و با توقف بیلد.
 */
export function wpQueryPublic<T>(query: string, variables: Record<string, unknown>): Promise<T | null> {
  return wpQuery<T>(query, variables);
}

/**
 * ⚠️ WPGraphQL هیچ فهرستی را بیش از ۱۰۰ مورد نمی‌دهد و خطا هم نمی‌دهد (۲۷ کاتالوگ همین‌طور محو شد، ۳۰ آذر ۱۴۰۵). فهرست پر و
 * بی pageInfo یعنی شاید بریده شده. فقط هشدار، نه خطا: پرتاب خطا اینجا را نردبان‌های کوئری می‌گیرند و کل فهرست خالی می‌شود.
 */
function warnIfTruncated(node: unknown, path = ''): void {
  if (!node || typeof node !== 'object') return;
  const o = node as Record<string, unknown>;
  if (Array.isArray(o.nodes) && o.nodes.length >= 100 && !('pageInfo' in o)) {
    console.warn(`\n⚠️ [wp] فهرست «${path}» به سقف ۱۰۰ رسید و صفحه‌بندی ندارد — موردهای بعدی در سایت نیستند.\n`);
  }
  for (const [k, v] of Object.entries(o)) warnIfTruncated(v, Array.isArray(node) ? path : `${path}/${k}`);
}

async function wpQuery<T>(query: string, variables: Record<string, unknown>): Promise<T | null> {
  if (!isWpConfigured()) return null;

  const endpoint = `${WP_BASE_URL!.replace(/\/+$/, '')}/graphql`;
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!res.ok) throw new Error(`WPGraphQL پاسخ HTTP ${res.status} ${res.statusText} داد`);

      const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
      if (json.errors?.length) {
        // بدون تلاش مجدد: خطای اسکیما/مجوز قطعی است و سه بار تکرارش فقط
        // زمان بیلد را هدر می‌دهد. فقط خطاهای شبکه‌ای ارزش retry دارند.
        throw new WpGraphQLError(json.errors.map((e) => e.message));
      }
      warnIfTruncated(json.data);
      return json.data ?? null;
    } catch (error) {
      if (error instanceof WpGraphQLError) throw error;
      lastError = error;
      if (attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 500 * 2 ** (attempt - 1)));
      }
    }
  }

  throw new Error(
    `[wp] دریافت داده از ${endpoint} پس از ${MAX_ATTEMPTS} تلاش شکست خورد. ` +
      `بیلد عمداً متوقف شد تا سایت با کاتالوگ خالی منتشر نشود. ` +
      `علت آخرین خطا: ${lastError instanceof Error ? lastError.message : String(lastError)}`
  );
}

/* ---------------------- نرمال‌سازی و کمک‌تابع‌ها ---------------------- */

function toArray<T>(value: { nodes?: T[] } | T[] | null | undefined): T[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return value.nodes ?? [];
}

/** ارقام فارسی/عربی → لاتین، حذف جداکننده‌ها. */
function normalizeDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[،,\s‌]/g, '')
    .trim();
}

/**
 * تبدیل ورودی قیمت به عدد — فقط وقتی واقعاً عدد باشد.
 * «تماس بگیرید» / «استعلام» / خالی → `null`.
 */
export function parsePrice(input: unknown): number | null {
  if (typeof input === 'number') return Number.isFinite(input) && input > 0 ? input : null;

  const text = asString(input);
  if (!text) return null;

  const normalized = normalizeDigits(text);
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * تبدیل هر مقدار ACF به رشته‌ی ساده.
 *
 * ⚠️ چرا این تابع لازم است (باگ واقعی، نه احتیاط تئوریک):
 * WPGraphQL for ACF بسته به نوع فیلد و نسخه‌ی افزونه، مقدار را در چند شکل
 * متفاوت برمی‌گرداند. مشخصاً فیلد `select` ممکن است رشته، آرایه‌ای با یک
 * عضو (`['rfq']`)، یا شیئی مثل `{ value, label }` باشد. کد قبلی فرض کرده
 * بود همیشه رشته است و روی اولین محصول واقعی با
 * «raw?.trim is not a function» شکست.
 *
 * درس: شکل پاسخ یک لایه‌ی خارجی باید تایید شود، نه فرض. این تابع همه‌ی
 * شکل‌های ممکن را به یک قرارداد واحد تبدیل می‌کند تا این دسته از خطا فقط
 * یک بار — همین‌جا — حل شود.
 */
function asString(input: unknown): string | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'string') return input.trim() || null;
  if (typeof input === 'number' || typeof input === 'boolean') return String(input);

  // آرایه (select تک‌مقداری گاهی آرایه‌ی یک‌عضوی برمی‌گرداند)
  if (Array.isArray(input)) return input.length > 0 ? asString(input[0]) : null;

  // شیء {value, label} یا {name}
  if (typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    for (const key of ['value', 'name', 'label', 'slug']) {
      if (key in obj) return asString(obj[key]);
    }
  }

  return null;
}

function cleanText(input: unknown): string | null {
  return asString(input);
}

/**
 * متن تک‌خطی (نام محصول، نام برند، alt): فاصله‌های پشت‌سرهم و نویسه‌ی nbsp یکی می‌شوند.
 *
 * ⚠️ چرا: عنوان SAGA1-L12 در وردپرس با سه فاصله ذخیره شده بود («SAGA1-L12   کاناله» — عددی از
 * وسطش پاک شده بود). مرورگر در H1 آن را یک فاصله نشان می‌دهد، پس هیچ‌کس نمی‌بیند؛ ولی همان رشته
 * خام وارد `name` در JSON-LD، BreadcrumbList و متن پیام واتساپ می‌شد. غلط تایپی ویرایشگر نباید به
 * داده‌ی ساختاریافته برسد. برای HTML بدنه (`bodyHtml`) به کار نرود — فاصله در <pre> معنا دارد.
 */
function cleanLine(input: unknown): string | null {
  const s = asString(input);
  return s === null ? null : s.replace(/[\s\u00a0]+/g, ' ').trim() || null;
}

/* ═══════════════════════════════════════════════════════════════════════
   تطبیق دسته‌ی وردپرس با تاکسونومی — علتِ «هیچ محصولی اضافه نشده»
   ═══════════════════════════════════════════════════════════════════════
   محصول ریموت کنترل در وردپرس به دسته‌ی درست نسبت داده شده بود، اما
   صفحه‌ی /categories/control-safety/remote-control همچنان خالی بود.

   علت: تطبیق فقط بر اساس `slug` انجام می‌شد. وقتی مدیر سایت یک دسته را
   با نام فارسی («ریموت کنترل جرثقیل سقفی») در وردپرس می‌سازد، وردپرس
   اسلاگ را از همان نام فارسی تولید می‌کند. اسلاگ واقعی چیزی شبیه
   `%D8%B1%DB%8C%D9%85%D9%88%D8%AA-…` می‌شود، نه `remote-control` — و
   `categorySlugs.includes('remote-control')` هرگز true نمی‌شود.

   این *دقیقاً* همان باگی است که در برندها هم رخ داد. آن‌جا با تطبیق
   چندکلیدی حل شد؛ همان راه‌حل اینجا هم درست است.

   ⚠️ چرا این جایگزین ابزار همگام‌سازی نیست:
   این لایه محصول را روی صفحه‌ی درست نشان می‌دهد، اما اسلاگ فارسی در
   وردپرس همچنان باقی است. ابزار «همگام‌سازی دسته‌بندی‌ها» باید اجرا
   شود تا اسلاگ‌ها لاتین شوند. این لایه تور ایمنی است، نه راه‌حل.
   ═══════════════════════════════════════════════════════════════════════ */

/** نرمال‌سازی برای مقایسه: نیم‌فاصله، ی/ک عربی، فاصله‌ی چندتایی. */
function normalizeFa(value: string): string {
  return value
    .replace(/‌/g, ' ')       // نیم‌فاصله → فاصله
    .replace(/ي/g, 'ی')  // ي عربی → ی فارسی
    .replace(/ك/g, 'ک')  // ك عربی → ک فارسی
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** نام فارسی نرمال‌شده → اسلاگ لاتین تاکسونومی. */
const CATEGORY_BY_NAME = new Map<string, string>();
for (const silo of SILOS) {
  for (const category of silo.categories) {
    CATEGORY_BY_NAME.set(normalizeFa(category.name), category.slug);
    CATEGORY_BY_NAME.set(normalizeFa(category.keyword), category.slug);
    for (const alias of category.aka ?? []) {
      CATEGORY_BY_NAME.set(normalizeFa(alias), category.slug);
    }
  }
}
const CATEGORY_SLUGS = new Set(ALL_CATEGORIES.map((c) => c.slug));

/** ترم‌هایی که به هیچ دسته‌ای نخوردند — برای گزارش زمان build. */
const unmatchedTerms = new Map<string, string>();

function resolveCategorySlugs(
  nodes: { slug: string | null; name?: string | null }[]
): string[] {
  const out = new Set<string>();

  for (const node of nodes) {
    const rawSlug = cleanText(node?.slug);
    const rawName = cleanText(node?.name);

    // ۱) اسلاگ مستقیم — حالت درست و مطلوب.
    if (rawSlug && CATEGORY_SLUGS.has(rawSlug)) {
      out.add(rawSlug);
      continue;
    }

    // ۲) اسلاگِ درصد-کدشده را رمزگشایی و دوباره امتحان کن.
    if (rawSlug) {
      let decoded: string | null = null;
      try {
        decoded = decodeURIComponent(rawSlug);
      } catch {
        decoded = null; // اسلاگ ناقص — قابل رمزگشایی نیست، مهم نیست.
      }
      const bySlugName = decoded ? CATEGORY_BY_NAME.get(normalizeFa(decoded.replace(/-/g, ' '))) : undefined;
      if (bySlugName) {
        out.add(bySlugName);
        if (rawName) unmatchedTerms.set(rawSlug, rawName);
        continue;
      }
    }

    // ۳) نام فارسی ترم — آخرین و مطمئن‌ترین کلید.
    const byName = rawName ? CATEGORY_BY_NAME.get(normalizeFa(rawName)) : undefined;
    if (byName) {
      out.add(byName);
      if (rawSlug) unmatchedTerms.set(rawSlug, rawName ?? rawSlug);
      continue;
    }

    // ۴) هیچ‌کدام — ترم واقعاً ناشناخته است.
    if (rawSlug || rawName) {
      unmatchedTerms.set(rawSlug ?? rawName!, `⛔ ${rawName ?? rawSlug} — در تاکسونومی نیست`);
    }
  }

  return [...out];
}

/** حذف تگ‌های HTML برای متن خلاصه (که در متا دیسکریپشن هم می‌رود). */
function stripHtml(input: string | null | undefined): string | null {
  if (!input) return null;
  const text = input
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
  return text || null;
}

/** قالب‌بندی قیمت با جداکننده‌ی هزارگان فارسی. */
export function formatPrice(value: number): string {
  return `${value.toLocaleString('fa-IR')} ریال`;
}

/* ----------------------- شکل خام پاسخ WPGraphQL ----------------------- */

interface RawBrandNode {
  title: string | null;
  slug: string | null;
  brandFields?: { nameEn: string | null } | null;
}

interface RawImageNode {
  sourceUrl: string | null;
  altText: string | null;
  mediaDetails?: { width: number | null; height: number | null } | null;
}

interface RawProductNode {
  databaseId?: number | null;
  title: string | null;
  slug: string | null;
  excerpt: string | null;
  content: string | null;
  modified: string | null;
  craneCategories?: { nodes?: { slug: string | null; name?: string | null }[] } | null;
  productFields?: {
    sku: unknown;
    price: unknown;
    salePrice: unknown;
    saleStart: unknown;
    saleEnd: unknown;
    buyMode: unknown;
    stockStatus: unknown;
    brand: { nodes?: RawBrandNode[] } | RawBrandNode[] | null;
    gallery: { nodes?: RawImageNode[] } | RawImageNode[] | null;
    oemCrossReference: ({ oemBrand: string | null; oemPartNumber: string | null } | null)[] | null;
    compatibleModels: ({ craneBrand: string | null; modelName: string | null } | null)[] | null;
    technicalSpecs: ({ specLabel: string | null; specValue: string | null } | null)[] | null;
  } | null;
}

function parseBuyMode(raw: unknown): BuyMode {
  // ⚠️ ناشناخته = استعلامی (بی قیمت) — همان cyh_product_pricing. «invoice» از افزونه‌ی ۲۴ آذر ۱۴۰۵.
  const v = asString(raw)?.toLowerCase();
  return v === 'cart' || v === 'invoice' ? v : 'rfq';
}

function parseStockStatus(raw: unknown): StockStatus {
  const value = asString(raw)?.toLowerCase();
  if (value === 'in_stock') return 'in_stock';
  if (value === 'on_order') return 'on_order';
  return 'unknown';
}

function normalizeProduct(node: RawProductNode): CraneProduct | null {
  const name = cleanLine(node.title);
  const slug = cleanText(node.slug);
  // بدون عنوان یا اسلاگ نه کارت معتبری قابل رندر است نه گره‌ی Product معتبر.
  if (!name || !slug) return null;

  const f = node.productFields ?? null;
  const brand = toArray<RawBrandNode>(f?.brand)[0] ?? null;

  return {
    name,
    slug,
    sku: cleanText(f?.sku),
    summary: stripHtml(node.excerpt),
    bodyHtml: sanitizeHtml(cleanText(node.content) ?? '') || null,

    brandSlug: cleanText(brand?.slug),
    brandNameFa: cleanLine(brand?.title),
    brandNameEn: cleanText(brand?.brandFields?.nameEn),
    categorySlugs: resolveCategorySlugs(node.craneCategories?.nodes ?? []),

    price: parsePrice(f?.price),
    salePrice: parsePrice(f?.salePrice),
    saleStart: cleanText(f?.saleStart),
    saleEnd: cleanText(f?.saleEnd),

    buyMode: parseBuyMode(f?.buyMode),
    stockStatus: parseStockStatus(f?.stockStatus),
    authenticity: null,
    aka: [],
    priceUpdatedAt: null,
    priceValidUntil: null,
    maxOnlineAmount: null,
    viewCount: null,

    images: toArray<RawImageNode>(f?.gallery)
      .filter((img) => Boolean(img?.sourceUrl))
      .map((img) => {
        const alt = cleanLine(img.altText) ?? '';
        return {
          url: img.sourceUrl!,
          // alt جعلی ممنوع؛ اما نام واقعی محصول یک alt توصیفی و درست است.
          // پیشوند علامت‌گذاری از خودِ alt نمایش‌داده‌شده حذف می‌شود.
          altText: (alt.replace(FIELD_IMAGE_PREFIX, '').trim() || name),
          width: img.mediaDetails?.width ?? null,
          height: img.mediaDetails?.height ?? null,
          source: FIELD_IMAGE_PREFIX.test(alt) ? ('field' as const) : ('manufacturer' as const),
        };
      }),

    oemCrossReference: (f?.oemCrossReference ?? [])
      .filter((r): r is { oemBrand: string; oemPartNumber: string } =>
        Boolean(cleanText(r?.oemBrand) && cleanText(r?.oemPartNumber))
      )
      .map((r) => ({ oemBrand: r.oemBrand.trim(), oemPartNumber: r.oemPartNumber.trim() })),

    compatibleModels: (f?.compatibleModels ?? [])
      .filter((r): r is { craneBrand: string; modelName: string } =>
        Boolean(cleanText(r?.craneBrand) && cleanText(r?.modelName))
      )
      .map((r) => ({ craneBrand: r.craneBrand.trim(), modelName: r.modelName.trim() })),

    technicalSpecs: (f?.technicalSpecs ?? [])
      .filter((r): r is { specLabel: string; specValue: string } =>
        Boolean(cleanText(r?.specLabel) && cleanText(r?.specValue))
      )
      .map((r) => ({ label: r.specLabel.trim(), value: r.specValue.trim() })),

    // `community` در لایه‌ی اختیاری پر می‌شود — پایین.
    wpId: typeof node.databaseId === 'number' ? node.databaseId : null,
    community: [],

    modified: cleanText(node.modified),

    // -----------------------------------------------------------------------
    // وضعیت «نمایشی» از پیشوند کد فنی استنتاج می‌شود — نه از یک فیلد گراف‌کیوال.
    //
    // چرا این تغییر ضروری بود (این یک باگ واقعی بود که سایت را از کار انداخت):
    // نسخه‌ی قبل فیلد `isDemo` را مستقیم از گراف‌کیوال می‌خواست. آن فیلد را
    // پلاگین ما ثبت می‌کند. یعنی فرانت‌اند فقط زمانی بیلد می‌شد که *دقیقاً*
    // همان نسخه‌ی پلاگین روی وردپرس فعال باشد. لحظه‌ای که نسخه‌ی مخزن جلوتر
    // از نسخه‌ی نصب‌شده افتاد، کل سایت با این خطا از کار افتاد:
    //     Cannot query field "isDemo" on type "CraneProduct"
    // این یک خطای کوچک در یک فیلد نبود؛ یک اتصال سخت بین دو سیستمی بود که
    // جداگانه نسخه‌گذاری می‌شوند — یعنی یک کلاس کامل از خرابی.
    //
    // پیشوند `DEMO-` روی کد فنی، همان داده را بدون هیچ اتصالی می‌دهد:
    //   • کد فنی از قبل در همین کوئری خوانده می‌شود (هزینه‌ی اضافه: صفر)
    //   • همان چیزی است که کاربر و مدیر سایت با چشم می‌بینند
    //   • با هر نسخه‌ای از پلاگین کار می‌کند، حتی بدون پلاگین
    //   • اگر کسی دستی محصولی با کد DEMO-… بسازد، باز هم درست علامت می‌خورد
    //
    // متای `_cyh_demo` سمت وردپرس حذف نشده — همچنان مرجع دکمه‌ی «حذف
    // نمونه‌ها» در پنل است. فقط دیگر فرانت‌اند به آن وابسته نیست.
    // -----------------------------------------------------------------------
    isDemo: DEMO_SKU_PREFIX.test(cleanText(f?.sku) ?? ''),
    // از کوئری اختیاری fetchVariantLinks پر می‌شوند.
    variantLabel: null,
    variants: [],
  };
}

/**
 * الگوی کد فنیِ رکورد نمایشی. حساس به بزرگی/کوچکی حروف نیست و فقط ابتدای
 * رشته را می‌گیرد تا یک قطعه‌ی واقعی که تصادفاً «demo» در وسط کدش دارد
 * اشتباهاً نمایشی علامت نخورد.
 */
const DEMO_SKU_PREFIX = /^demo-/i;

/**
 * علامت عکس «نصب در محل».
 *
 * چرا از روی alt و نه یک فیلد ACF تازه: مدیر محتوا به‌هرحال باید alt را
 * پر کند (الزام دسترس‌پذیری و سئو). افزودن یک فیلد جدا یعنی یک مرحله‌ی
 * اضافه که فراموش می‌شود و در عمل هیچ عکسی علامت نمی‌خورد. با این
 * قرارداد، نوشتن «نصب: روی دماگ ۵ تن» هم عکس را دسته‌بندی می‌کند و هم
 * یک alt توصیفی واقعی می‌سازد.
 */
const FIELD_IMAGE_PREFIX = /^\s*(نصب|field)\s*[:：]\s*/i;

const ALL_PRODUCTS_QUERY = `
  query AllCraneProducts($first: Int!, $after: String) {
    craneProducts(first: $first, after: $after, where: { status: PUBLISH }) {
      pageInfo { hasNextPage endCursor }
      nodes {
        databaseId
        title
        slug
        excerpt
        content
        modified
        craneCategories { nodes { slug name } }
        productFields {
          sku
          price
          salePrice
          saleStart
          saleEnd
          buyMode
          stockStatus
          brand { nodes { ... on CraneBrand { title slug brandFields { nameEn } } } }
          gallery(first: 50) { nodes { sourceUrl altText mediaDetails { width height } } }
          oemCrossReference { oemBrand oemPartNumber }
          compatibleModels { craneBrand modelName }
          technicalSpecs { specLabel specValue }
        }
      }
    }
  }
`;

interface AllProductsResponse {
  craneProducts: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    nodes: RawProductNode[];
  } | null;
}

/* ------------------------- بررسی اولیه‌ی اسکیما ------------------------- */

/**
 * کوئری کاوش سبک — عمداً از introspection (`__schema` / `__type`) استفاده
 * نمی‌کند.
 *
 * ⚠️ درس گرفته‌شده: نسخه‌ی اول این بررسی با introspection نوشته شده بود و
 * روی سرور واقعی شکست خورد، چون WPGraphQL به‌صورت پیش‌فرض introspection را
 * برای درخواست‌های عمومی می‌بندد. نتیجه این شد که خودِ ابزارِ تشخیص، جلوی
 * دیدن مشکل اصلی را گرفت. یک کوئری واقعی و کوچک، همان اطلاعات را بدون هیچ
 * وابستگی به تنظیمات سرور می‌دهد.
 */
const SCHEMA_PROBE_QUERY = `
  query CraneSchemaProbe {
    craneProducts(first: 1) { nodes { slug } }
  }
`;

let preflightDone = false;

/**
 * پیش از واکشی کاتالوگ، با یک کوئری واقعی و کوچک بررسی می‌کند که بک‌اند
 * اسکیمای مورد انتظار را دارد؛ و اگر نداشت، خطای قابل‌اقدام تولید می‌کند.
 *
 * چرا لازم است: پیام خام WPGraphQL («Cannot query field craneProducts…
 * Did you mean craneParts?») طوری به‌نظر می‌رسد که انگار کوئری فرانت‌اند
 * غلط است. نیست — علت سمت وردپرس است: پلاگین فعال نیست، نسخه‌اش قدیمی
 * است، یا افزونه‌ی دیگری نوع پستی با نام مشابه ثبت کرده.
 */
async function assertSchemaReady(): Promise<void> {
  if (preflightDone || !isWpConfigured()) return;

  try {
    await wpQuery<{ craneProducts: unknown }>(SCHEMA_PROBE_QUERY, {});
    preflightDone = true;
    return;
  } catch (error) {
    if (!(error instanceof WpGraphQLError)) throw error;

    const raw = error.messages.join(' | ');
    const missingType = /Cannot query field|Unknown type/i.test(raw);
    if (!missingType) throw error;

    // WPGraphQL خودش نام‌های مشابه را پیشنهاد می‌دهد؛ همان بهترین سرنخ برای
    // فهمیدن این است که کدام افزونه نوع پست را با نام دیگری ثبت کرده.
    const suggestions = [...raw.matchAll(/"([A-Za-z]*[Cc]rane[A-Za-z]*)"/g)]
      .map((m) => m[1])
      .filter((name) => name !== 'craneProducts');
    const unique = [...new Set(suggestions)];

    throw new Error(
      `[wp] اسکیمای وردپرس با پلاگین crane-yadak-headless هم‌خوانی ندارد.\n` +
        `  • پاسخ سرور: ${raw}\n` +
        (unique.length
          ? `  • نام‌های مشابهی که روی سرور وجود دارند: ${unique.join(', ')}\n`
          : '') +
        `\n` +
        `  این خطای کد فرانت‌اند نیست؛ سمت وردپرس باید بررسی شود:\n` +
        `  ۱) آیا افزونه‌ی «Crane Yadak — Headless Backend» در wp-admin ← افزونه‌ها «فعال» است؟\n` +
        `  ۲) آیا نسخه‌ی نصب‌شده همان zip فعلی است؟ پوشه‌ی قدیمی را کامل حذف کنید،\n` +
        `     بعد zip جدید را نصب کنید (نصب روی نسخه‌ی قبلی گاهی ناقص انجام می‌شود).\n` +
        `  ۳) آیا افزونه‌ی دیگری نوع پست مشابهی ثبت کرده که تداخل ایجاد می‌کند؟\n` +
        `     (نام‌های بالا سرنخ‌اند — مثلاً cranePart در برابر craneProduct)\n` +
        `  ۴) پس از هر تغییر، Settings ← Permalinks را یک‌بار ذخیره کنید.`
    );
  }
}

/** کش سطح ماژول: کل کاتالوگ فقط یک‌بار در هر build از شبکه گرفته می‌شود. */
let catalogPromise: Promise<CraneProduct[]> | null = null;

async function fetchAllProducts(): Promise<CraneProduct[]> {
  if (!isWpConfigured()) {
    console.warn(
      '[wp] WP_GRAPHQL_URL تنظیم نشده — صفحات محصول ساخته نمی‌شوند و صفحات ' +
        'دسته‌بندی/برند با «حالت خالیِ صادقانه» بیلد می‌شوند. نگاه کنید به .env.example'
    );
    return [];
  }

  // تشخیص زودهنگام و دقیق ناهماهنگی اسکیما، پیش از اولین کوئری کاتالوگ.
  await assertSchemaReady();

  const products: CraneProduct[] = [];
  let after: string | null = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    const data: AllProductsResponse | null = await wpQuery<AllProductsResponse>(
      ALL_PRODUCTS_QUERY,
      { first: PAGE_SIZE, after },
    );
    const connection = data?.craneProducts;
    if (!connection) break;

    for (const node of connection.nodes ?? []) {
      const product = normalizeProduct(node);
      if (product) products.push(product);
    }

    if (!connection.pageInfo?.hasNextPage || !connection.pageInfo.endCursor) break;
    after = connection.pageInfo.endCursor;
  }

  reportCatalogHealth(products);
  return products;
}

/**
 * گزارش سلامت کاتالوگ در لاگ بیلد.
 *
 * هدف: مشکلات داده‌ای که باعث «صفحه‌ی ضعیف» می‌شوند در سکوت رد نشوند.
 * این‌ها بیلد را نمی‌شکنند (داده‌ی ناقص یک واقعیت عملیاتی است، نه باگ کد)
 * اما باید دیده شوند.
 */
function reportCatalogHealth(products: CraneProduct[]): void {
  const noSku = products.filter((p) => !p.sku).length;
  const noImage = products.filter((p) => p.images.length === 0).length;
  const noCategory = products.filter((p) => p.categorySlugs.length === 0).length;
  const noBrand = products.filter((p) => !p.brandSlug).length;
  const cartWithoutPrice = products.filter((p) => p.buyMode === 'cart' && p.price === null);

  console.info(`[wp] ${products.length} محصول منتشرشده واکشی شد.`);

  // ── گزارش تطبیق دسته‌ها ──────────────────────────────────────────
  // این گزارش وجود دارد چون همین خرابی یک‌بار کاملاً بی‌صدا اتفاق افتاد:
  // محصول در وردپرس به دسته نسبت داده شده بود، صفحه‌ی دسته خالی بود، و
  // هیچ خطایی هیچ‌جا چاپ نمی‌شد.
  if (unmatchedTerms.size > 0) {
    const broken = [...unmatchedTerms.entries()].filter(([, v]) => v.startsWith('⛔'));
    const rescued = [...unmatchedTerms.entries()].filter(([, v]) => !v.startsWith('⛔'));

    if (rescued.length > 0) {
      console.warn(
        `\n⚠️  ${rescued.length} دسته در وردپرس اسلاگ لاتین ندارد و با نام فارسی تطبیق داده شد:\n` +
          rescued.map(([slug, name]) => `    • «${name}»  اسلاگ فعلی: ${slug.slice(0, 40)}`).join('\n') +
          `\n\n  محصول‌ها درست نمایش داده می‌شوند، اما این وضعیت پایدار نیست.\n` +
          `  در پنل: محصولات کرین یدک ← «همگام‌سازی دسته‌بندی‌ها» را اجرا کنید\n` +
          `  تا اسلاگ‌ها لاتین شوند.\n`
      );
    }
    if (broken.length > 0) {
      console.warn(
        `\n⛔ ${broken.length} دسته در وردپرس هست که در تاکسونومی سایت وجود ندارد:\n` +
          broken.map(([slug, name]) => `    • ${name} (${slug.slice(0, 40)})`).join('\n') +
          `\n  محصولات این دسته‌ها روی هیچ صفحه‌ی دسته‌ای دیده نمی‌شوند.\n` +
          `  یا نام دسته را در وردپرس با تاکسونومی یکی کنید، یا به من بگویید\n` +
          `  تا دسته‌ی جدید به تاکسونومی اضافه شود.\n`
      );
    }
  }

  // دسته‌هایی که صفحه دارند اما هیچ محصولی ندارند — «محتوای نازک».
  const populated = new Set(products.flatMap((p) => p.categorySlugs));
  const emptyCats = ALL_CATEGORIES.filter((c) => !populated.has(c.slug));
  if (emptyCats.length > 0) {
    console.info(
      `\n[seo] ${emptyCats.length} از ${ALL_CATEGORIES.length} دسته هنوز هیچ محصولی ندارد.\n` +
        `      این صفحات «محتوای نازک» محسوب می‌شوند و رتبه نمی‌گیرند.\n` +
        `      این خطا نیست — وضعیت طبیعی کاتالوگی است که در حال پر شدن است.\n`
    );
  }

  const demo = products.filter((p) => p.isDemo);
  if (demo.length > 0) {
    console.warn(
      `[wp] ⚠ ${demo.length} محصول «نمایشی» در کاتالوگ هست (کد فنی با پیشوند DEMO-).\n` +
        `      این‌ها فقط برای کار طراحی‌اند: روی صفحه نشان‌دار، noindex و خارج از sitemap.\n` +
        `      پیش از انتشار نهایی سایت، از پنل وردپرس «حذف کامل داده‌ی نمایشی» را بزنید.`
    );
  }
  if (noCategory) console.warn(`[wp] ⚠ ${noCategory} محصول بدون دسته‌بندی — در هیچ صفحه‌ی دسته دیده نمی‌شوند.`);
  if (noSku) console.warn(`[wp] ⚠ ${noSku} محصول بدون کد فنی — جستجوی Part Number آن‌ها را پیدا نمی‌کند.`);
  if (noImage) console.warn(`[wp] ⚠ ${noImage} محصول بدون تصویر.`);
  if (noBrand) console.warn(`[wp] ⚠ ${noBrand} محصول بدون برند.`);

  // محصول ناقص → noindex و خارج از sitemap؛ دلیلش را همین‌جا ببین تا «چرا ایندکس نمی‌شود؟» حدس نباشد.
  const notReady = products.filter((p) => !p.isDemo && !productReadiness(p).ready);
  if (notReady.length) {
    console.warn(
      `[seo] ${notReady.length} محصول ناقص است و noindex می‌ماند تا کامل شود:\n` +
        notReady.map((p) => `    • ${p.sku || p.slug}: نیاز دارد به ${productReadiness(p).missing.join('، ')}`).join('\n')
    );
  }

  // این یکی جدی است: حالت «افزودن به سبد» بدون قیمت واقعی یعنی دکمه‌ی خرید
  // بدون مبلغ — هم بی‌معنا برای کاربر، هم داده‌ی متناقض برای اسکیما.
  if (cartWithoutPrice.length) {
    console.warn(
      `[wp] ⚠ ${cartWithoutPrice.length} محصول در حالت «خرید آنلاین» ولی بدون قیمت: ` +
        `${cartWithoutPrice.slice(0, 5).map((p) => p.slug).join(', ')}` +
        `${cartWithoutPrice.length > 5 ? ' …' : ''} — این‌ها به‌صورت «استعلام» رندر می‌شوند.`
    );
  }

  // هشدار انقضای تخفیف: سایت استاتیک است و تخفیف منقضی تا بیلد بعدی می‌ماند.
  const soon = new Date(Date.now() + 48 * 3600 * 1000);
  const expiring = products.filter(
    (p) => p.saleEnd && new Date(p.saleEnd) <= soon && new Date(p.saleEnd) >= new Date()
  );
  if (expiring.length) {
    console.warn(
      `[wp] ⚠ تخفیف ${expiring.length} محصول ظرف ۴۸ ساعت آینده منقضی می‌شود. ` +
        `چون خروجی استاتیک است، تا بیلد بعدی روی سایت باقی می‌ماند — وب‌هوک بازسازی را فعال کنید.`
    );
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// لایه‌ی «غنی‌سازی اختیاری» — و درسی که دوبار به‌سختی گرفته شد.
//
// دو بار پشت سر هم، افزودن یک فیلد تازه به کوئری اصلی کل سایت را از کار
// انداخت:
//     Cannot query field "isDemo" on type "CraneProduct"
//     Cannot query field "..." on type "ProductFields"
//
// علت هر دو یکی بود: مخزن کد و افزونه‌ی وردپرس *جداگانه* نسخه می‌خورند،
// اما کوئری اصلی طوری نوشته شده بود که هر فیلد تازه را واجب می‌کرد. یعنی
// هر قابلیت جدید بک‌اند، تا لحظه‌ی نصب افزونه، سایت را کاملاً می‌خواباند.
//
// بار اول با حذف وابستگی (استنتاج از پیشوند کد فنی) رفع شد. اما آن راه
// فقط برای همان یک فیلد جواب می‌داد؛ `community` واقعاً
// داده‌ی سمت سرور لازم دارند و از هیچ چیزِ موجود قابل استنتاج نیستند.
//
// راه‌حل ساختاری: کوئری *دو تکه* می‌شود.
//   • کوئری پایه — فقط فیلدهایی که همیشه وجود دارند. شکستش یعنی خرابی
//     واقعی و بیلد باید متوقف شود.
//   • کوئری اختیاری — فیلدهای وابسته به نسخه‌ی افزونه. اگر اسکیما آن‌ها را
//     نشناسد، *به‌جای خطا* خالی برمی‌گردد و سایت بدون آن بخش ساخته می‌شود.
//
// نتیجه: از این پس هیچ قابلیت جدید بک‌اندی نمی‌تواند بیلد را بخواباند.
// بدترین حالت ممکن این است که آن بخش تا نصب افزونه نمایش داده نشود.
// ═══════════════════════════════════════════════════════════════════════════

const OPTIONAL_QUERY = `
  query CraneProductExtras($first: Int!, $after: String) {
    craneProducts(first: $first, after: $after, where: { status: PUBLISH }) {
      pageInfo { hasNextPage endCursor }
      nodes {
        databaseId
        slug
        community {
          id type author content date craneModel serviceMonths rating
          answer answerAuthor answerDate
        }
      }
    }
  }
`;

interface RawExtras {
  databaseId?: number | null;
  slug?: string | null;
  community?: unknown;
}

/**
 * تلاش برای واکشی فیلدهای اختیاری. **هرگز throw نمی‌کند.**
 * شکست = افزونه هنوز به‌روز نشده، که یک حالت کاملاً عادی است.
 */
async function fetchOptionalExtras(): Promise<Map<string, { community: CommunityEntry[]; wpId: number | null }>> {
  const map = new Map<string, { community: CommunityEntry[]; wpId: number | null }>();
  if (!isWpConfigured()) return map;

  try {
    let after: string | null = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const data: any = await wpQuery(OPTIONAL_QUERY, { first: PAGE_SIZE, after });
      const conn = data?.craneProducts;
      if (!conn) break;

      for (const node of (conn.nodes ?? []) as RawExtras[]) {
        const slug = cleanText(node?.slug);
        if (!slug) continue;

        map.set(slug, {
          community: normalizeCommunity(node?.community),
          wpId: typeof node?.databaseId === 'number' ? node.databaseId : null,
        });
      }

      if (!conn.pageInfo?.hasNextPage) break;
      after = conn.pageInfo.endCursor ?? null;
    }
  } catch (error) {
    // عمداً بلعیده می‌شود. یک پیام روشن چاپ می‌شود تا سکوت هم نباشد.
    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `\n📋 قابلیت‌های اختیاری بک‌اند در دسترس نیستند — سایت بدون آن‌ها ساخته می‌شود.\n` +
        `   (پرسش‌وپاسخ، گزارش نصب و نظرها نمایش داده نمی‌شوند.)\n` +
        `   برای فعال‌شدن، آخرین نسخه‌ی افزونه‌ی «کرین یدک» را روی وردپرس نصب کنید.\n` +
        `   جزئیات: ${message.slice(0, 200)}\n`
    );
  }

  return map;
}

let extrasPromise: Promise<Awaited<ReturnType<typeof fetchOptionalExtras>>> | null = null;

/*
 * اعتبار قیمت — کوئری اختیاریِ **جدا** از OPTIONAL_QUERY.
 *
 * ⚠️ جدا، نه یک فیلد دیگر در OPTIONAL_QUERY: اگر افزونه‌ی نصب‌شده این دو
 * فیلد را نداشته باشد، کل آن کوئری می‌افتد و پرسش‌وپاسخ و نظرها هم با
 * قیمت ناپدید می‌شوند. هر قابلیت وابسته به نسخه، پله‌ی خودش.
 *
 * شکست این کوئری = هیچ قلمی پرداخت‌پذیر نیست (پیش‌فرض امن): «قیمت
 * تأییدنشده» و «افزونه‌ی قدیمی» هر دو یعنی نمی‌دانیم قیمت تازه است.
 */
const PRICE_VALIDITY_QUERY = `
  query CranePriceValidity($first: Int!, $after: String) {
    craneProducts(first: $first, after: $after, where: { status: PUBLISH }) {
      pageInfo { hasNextPage endCursor }
      nodes { slug priceUpdatedAt priceValidUntil }
    }
  }
`;

async function fetchPriceValidity(): Promise<Map<string, { updatedAt: string | null; validUntil: string | null }>> {
  const map = new Map<string, { updatedAt: string | null; validUntil: string | null }>();
  if (!isWpConfigured()) return map;

  try {
    let after: string | null = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const data: any = await wpQuery(PRICE_VALIDITY_QUERY, { first: PAGE_SIZE, after });
      const conn = data?.craneProducts;
      if (!conn) break;
      for (const node of conn.nodes ?? []) {
        const slug = cleanText(node?.slug);
        if (slug) map.set(slug, { updatedAt: cleanText(node?.priceUpdatedAt), validUntil: cleanText(node?.priceValidUntil) });
      }
      if (!conn.pageInfo?.hasNextPage) break;
      after = conn.pageInfo.endCursor ?? null;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `\n💳 اعتبار قیمت از وردپرس خوانده نشد — هیچ قلمی آنلاین پرداخت‌پذیر نمایش داده نمی‌شود\n` +
        `   (قیمت‌ها به‌صورت «آخرین قیمت» می‌مانند). آخرین نسخه‌ی افزونه را نصب کنید.\n` +
        `   جزئیات: ${message.slice(0, 200)}\n`,
    );
  }
  return map;
}

let validityPromise: ReturnType<typeof fetchPriceValidity> | null = null;

/*
 * قاعده‌های پرداخت (سقف درگاه + متن «فقط پیش‌فاکتور») — پله‌ی جدای خودش، همان دلیل اعتبار قیمت.
 * شکست/افزونه‌ی قدیمی = null: قاعده‌ی خودکار سقف در صفحه خاموش است، ولی سرور هنگام پرداخت مستقل
 * می‌سنجد و قلم بالای سقف را به پیش‌فاکتور می‌برد — پس بدترین حالت «دکمه‌ی خرید و سپس انتقال»، نه پرداخت ناموفق.
 */
export interface PaymentRules {
  maxOnlineAmount: number | null;
  invoiceNote: string | null;
}
const PAYMENT_RULES_QUERY = `query CranePaymentRules { cranePaymentRules { maxOnlineAmount invoiceNote } }`;

async function fetchPaymentRules(): Promise<PaymentRules> {
  const none: PaymentRules = { maxOnlineAmount: null, invoiceNote: null };
  if (!isWpConfigured()) return none;
  try {
    const data: any = await wpQuery(PAYMENT_RULES_QUERY, {});
    const r = data?.cranePaymentRules;
    const max = Number(r?.maxOnlineAmount);
    return {
      maxOnlineAmount: Number.isFinite(max) && max > 0 ? max : null,
      invoiceNote: cleanLine(r?.invoiceNote),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `\n💳 قاعده‌های پرداخت (سقف درگاه) از وردپرس خوانده نشد — قاعده‌ی خودکار «بالای سقف = پیش‌فاکتور» در صفحه‌ها خاموش است\n` +
        `   (سرور هنگام پرداخت هنوز می‌سنجد). آخرین نسخه‌ی افزونه را نصب کنید. جزئیات: ${message.slice(0, 200)}\n`,
    );
    return none;
  }
}

let rulesPromise: ReturnType<typeof fetchPaymentRules> | null = null;
export function getPaymentRules(): Promise<PaymentRules> {
  rulesPromise ??= fetchPaymentRules();
  return rulesPromise;
}

/*
 * اصالت کالا (اصلی / غیر اصلی) — کوئری اختیاریِ **جدا**، همان دلیل اعتبار قیمت:
 * افزونه‌ی قدیمی این فیلد را نمی‌شناسد و نباید پرسش‌وپاسخ یا قیمت را با خود ببرد.
 * شکست = هیچ برچسبی نمایش داده نمی‌شود (هرگز پیش‌فرض «اصلی» نه) و audit ساخت خطا می‌دهد.
 */
const AUTHENTICITY_QUERY = `
  query CraneAuthenticity($first: Int!, $after: String) {
    craneProducts(first: $first, after: $after, where: { status: PUBLISH }) {
      pageInfo { hasNextPage endCursor }
      nodes { slug productFields { authenticity } }
    }
  }
`;

async function fetchAuthenticity(): Promise<Map<string, Authenticity | null>> {
  const map = new Map<string, Authenticity | null>();
  if (!isWpConfigured()) return map;
  try {
    let after: string | null = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const data: any = await wpQuery(AUTHENTICITY_QUERY, { first: PAGE_SIZE, after });
      const conn = data?.craneProducts;
      if (!conn) break;
      for (const node of conn.nodes ?? []) {
        const slug = cleanText(node?.slug);
        if (slug) map.set(slug, parseAuthenticity(node?.productFields?.authenticity));
      }
      if (!conn.pageInfo?.hasNextPage) break;
      after = conn.pageInfo.endCursor ?? null;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `\n🏷️ برچسب «اصلی / غیر اصلی» از وردپرس خوانده نشد — هیچ محصولی برچسب ندارد.\n` +
        `   آخرین نسخه‌ی افزونه را نصب کنید (برچسب اختیاری است؛ سایت بدون آن ساخته می‌شود).\n` +
        `   جزئیات: ${message.slice(0, 200)}\n`,
    );
  }
  return map;
}

let authenticityPromise: ReturnType<typeof fetchAuthenticity> | null = null;

/*
 * نام‌های دیگر (aka) — کوئری اختیاریِ **جدا** (قاعده‌ی ۱۱، ۷ آذر ۱۴۰۵؛ نردبان کوئری): افزونه‌ی پیش از ۳.۳۳.۰ این
 * فیلد را ندارد؛ شکست = هیچ نام دیگری، سایت سالم. هر خط فیلد یک گونه.
 */
const AKA_QUERY = `
  query CraneAka($first: Int!, $after: String) {
    craneProducts(first: $first, after: $after, where: { status: PUBLISH }) {
      pageInfo { hasNextPage endCursor }
      nodes { slug productFields { aka } }
    }
  }
`;

async function fetchAka(): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (!isWpConfigured()) return map;
  try {
    let after: string | null = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const data: any = await wpQuery(AKA_QUERY, { first: PAGE_SIZE, after });
      const conn = data?.craneProducts;
      if (!conn) break;
      for (const node of conn.nodes ?? []) {
        const slug = cleanText(node?.slug);
        const raw = typeof node?.productFields?.aka === 'string' ? node.productFields.aka : '';
        const list = [...new Set(raw.split(/\r?\n/).map((v: string) => v.trim()).filter(Boolean))] as string[];
        if (slug && list.length) map.set(slug, list);
      }
      if (!conn.pageInfo?.hasNextPage) break;
      after = conn.pageInfo.endCursor ?? null;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`\n🔤 «نام‌های دیگر» محصولات خوانده نشد (افزونه‌ی ۳.۳۳.۰ و Sync «Product Fields»؟): ${message.slice(0, 200)}\n`);
  }
  return map;
}

/*
 * شمار بازدید — کوئری اختیاریِ **جدا**، به همان دلیل fetchPriceValidity: فیلد `viewCount` فقط از افزونه‌ی ۳.۳۶.۰
 * هست و نبودش نباید قیمت و پرسش‌وپاسخ را با خود ببرد. شکست = همه‌جا null = «پربازدیدترین» همان ترتیب build.
 */
const VIEW_COUNT_QUERY = `
  query CraneViewCounts($first: Int!, $after: String) {
    craneProducts(first: $first, after: $after, where: { status: PUBLISH }) {
      pageInfo { hasNextPage endCursor }
      nodes { slug viewCount }
    }
  }
`;

async function fetchViewCounts(): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (!isWpConfigured()) return map;
  try {
    let after: string | null = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const data: any = await wpQuery(VIEW_COUNT_QUERY, { first: PAGE_SIZE, after });
      const conn = data?.craneProducts;
      if (!conn) break;
      for (const node of conn.nodes ?? []) {
        const slug = cleanText(node?.slug);
        const n = Number(node?.viewCount);
        if (slug && Number.isFinite(n) && n >= 0) map.set(slug, Math.trunc(n));
      }
      if (!conn.pageInfo?.hasNextPage) break;
      after = conn.pageInfo.endCursor ?? null;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`\n👁 شمار بازدید خوانده نشد (افزونه‌ی ۳.۳۶.۰ لازم است) — «پربازدیدترین» همان ترتیب پیش‌فرض می‌ماند: ${message.slice(0, 160)}\n`);
  }
  return map;
}

/*
 * مدل‌های صفحه‌ی مشترک (۳ دی ۱۴۰۵، افزونه‌ی ۳.۴۸.۰) — کوئری اختیاریِ **جدا**.
 *
 * ⚠️ برخلاف کوئری‌های اختیاری بالا، فقط «فیلد ناشناخته» (افزونه‌ی قدیمی) خالی برمی‌گردد؛ خطای شبکه build را می‌شکند. اگر این‌جا
 * بلعیده می‌شد، پنج مدل با صفحه‌ی نازک جدا، نشانی sitemap جدا و بی ریدایرکت منتشر می‌شدند و گوگل همان را می‌دید. نسخه‌ی قبلی
 * سایت بهتر از آن است.
 */
const VARIANTS_QUERY = `
  query CraneVariants($first: Int!, $after: String) {
    craneProducts(first: $first, after: $after, where: { status: PUBLISH }) {
      pageInfo { hasNextPage endCursor }
      nodes { slug variantOf variantLabel }
    }
  }
`;

async function fetchVariantLinks(): Promise<Map<string, VariantLink>> {
  const map = new Map<string, VariantLink>();
  if (!isWpConfigured()) return map;
  let after: string | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    let data: any;
    try {
      data = await wpQuery(VARIANTS_QUERY, { first: PAGE_SIZE, after });
    } catch (error) {
      if (!(error instanceof WpGraphQLError) || !/Cannot query field/i.test(error.message)) throw error;
      console.warn('\n🧩 صفحه‌ی مشترک چند مدل در وردپرس نیست (افزونه‌ی ۳.۴۸.۰ لازم است) — هر محصول صفحه‌ی خودش را دارد.\n');
      return map;
    }
    const conn = data?.craneProducts;
    if (!conn) break;
    for (const node of conn.nodes ?? []) {
      const slug = cleanText(node?.slug);
      const parent = cleanText(node?.variantOf);
      if (slug && parent) map.set(slug, { parent, label: cleanText(node?.variantLabel) ?? '' });
    }
    if (!conn.pageInfo?.hasNextPage) break;
    after = conn.pageInfo.endCursor ?? null;
  }
  return map;
}

let catalogWithExtras: Promise<CraneProduct[]> | null = null;
let variantsPromise: ReturnType<typeof fetchVariantLinks> | null = null;
let viewsPromise: ReturnType<typeof fetchViewCounts> | null = null;
let akaPromise: ReturnType<typeof fetchAka> | null = null;

/**
 * محصولات سایت: هر کدام یک صفحه و یک کارت. مدل‌های صفحه‌ی مشترک این‌جا نیستند؛ در `variants` محصول صفحه‌ی مشترک‌اند.
 * یک بار ساخته می‌شود، وگرنه هشدار رابطه‌ی خراب برای هر صفحه تکرار می‌شد.
 */
export function getAllProducts(): Promise<CraneProduct[]> {
  catalogWithExtras ??= buildCatalog();
  return catalogWithExtras;
}

async function buildCatalog(): Promise<CraneProduct[]> {
  catalogPromise ??= fetchAllProducts();
  extrasPromise ??= fetchOptionalExtras();
  validityPromise ??= fetchPriceValidity();
  authenticityPromise ??= fetchAuthenticity();
  akaPromise ??= fetchAka();
  viewsPromise ??= fetchViewCounts();
  variantsPromise ??= fetchVariantLinks();

  const [products, extras, validity, authenticity, aka, views, rules, links] = await Promise.all([
    catalogPromise,
    extrasPromise,
    validityPromise,
    authenticityPromise,
    akaPromise,
    viewsPromise,
    getPaymentRules(),
    variantsPromise,
  ]);
  if (extras.size === 0 && validity.size === 0 && authenticity.size === 0 && aka.size === 0 && views.size === 0 && links.size === 0 && rules.maxOnlineAmount === null) return products;

  // ادغام — بدون تغییر آرایه‌ی اصلی.
  const merged = products.map((product) => {
    const extra = extras.get(product.slug);
    const v = validity.get(product.slug);
    return {
      ...product,
      ...(extra ? { community: extra.community, wpId: extra.wpId } : {}),
      ...(v ? { priceUpdatedAt: v.updatedAt, priceValidUntil: v.validUntil } : {}),
      authenticity: authenticity.get(product.slug) ?? null,
      aka: aka.get(product.slug) ?? [],
      viewCount: views.get(product.slug) ?? null,
      maxOnlineAmount: rules.maxOnlineAmount,
    };
  });
  return attachVariants(merged, links, (m) => console.warn(`[wp] ⚠ ${m}`));
}

export async function getProductsByCategory(categorySlug: string): Promise<CraneProduct[]> {
  return (await getAllProducts()).filter((p) => p.categorySlugs.includes(categorySlug));
}

export async function getProductsByBrand(brandSlug: string): Promise<CraneProduct[]> {
  return (await getAllProducts()).filter((p) => p.brandSlug === brandSlug);
}

/** محصولات یک سیلو = اجتماع محصولات همه‌ی دسته‌های فرزند آن. */
export async function getProductsBySilo(categorySlugs: string[]): Promise<CraneProduct[]> {
  const set = new Set(categorySlugs);
  return (await getAllProducts()).filter((p) => p.categorySlugs.some((s) => set.has(s)));
}

/**
 * محصولات مرتبط: هم‌دسته‌ای‌ها، با اولویت هم‌برند بودن.
 * فقط محصولات واقعی — اگر چیزی نبود، آرایه‌ی خالی و بخش رندر نمی‌شود.
 */
export async function getRelatedProducts(product: CraneProduct, limit = 4): Promise<CraneProduct[]> {
  const all = await getAllProducts();
  const sameCategory = all.filter(
    (p) => p.slug !== product.slug && p.categorySlugs.some((s) => product.categorySlugs.includes(s))
  );
  return sameCategory
    .sort((a, b) => Number(b.brandSlug === product.brandSlug) - Number(a.brandSlug === product.brandSlug))
    .slice(0, limit);
}

/** مسیر متعارف صفحه‌ی محصول. */
export function productPath(product: Pick<CraneProduct, 'slug'>): string {
  return `/products/${product.slug}`;
}

/** لینک فرم استعلام با پارامترهای از پیش پرشده. */
export function inquiryHref(product: CraneProduct): string {
  const params = new URLSearchParams();
  if (product.sku) params.set('sku', product.sku);
  if (product.brandNameEn) params.set('brand', product.brandNameEn);
  const qs = params.toString();
  return qs ? `/contact?${qs}` : '/contact';
}

/**
 * `ItemList` صفحه‌ی برند و دسته: فقط جا، نام و نشانی هر محصول.
 *
 * ⚠️ تا ۸ دی ۱۴۰۵ هر ردیف یک `Product` کامل بود. گوگل نتیجه‌ی محصول را فقط در صفحه‌ی یک محصول می‌پذیرد و Search Console روی /brands/saga/
 * خطای بحرانی «Either offers, review, or aggregateRating should be specified» داد. قیمت و کد فقط در صفحه‌ی خود محصول است.
 */
export function productListItems(products: readonly CraneProduct[], siteUrl: string): Record<string, unknown>[] {
  return products.map((product, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: product.name,
    url: withTrailingSlash(`${siteUrl}${productPath(product)}`),
  }));
}

/**
 * ساخت گره‌ی Schema.org `Product`.
 *
 * قانون: هیچ فیلدی که مقدار واقعی ندارد ساخته نمی‌شود.
 * - `offers` فقط با قیمت عددی واقعی.
 * - `availability` فقط وقتی وردپرس صراحتاً وضعیت را اعلام کرده باشد؛
 *   `unknown` یعنی کلید اصلاً نوشته نمی‌شود (حدس‌زدن InStock ریسک جریمه دارد).
 * - `aggregateRating` و `review` هرگز — تا وقتی نظر واقعی مشتری وجود ندارد.
 */
export function productJsonLd(
  product: CraneProduct,
  siteUrl: string,
  price: PriceState
): Record<string, unknown> {
  const url = `${siteUrl}${productPath(product)}`;

  const node: Record<string, unknown> = {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    url,
  };

  if (product.summary) node.description = product.summary;
  const sku = schemaSku(product.sku);
  if (sku) node.sku = sku;
  // ⚠️ فقط تصویر اول (تصمیم کارفرما، ۱۸ آبان ۱۴۰۵): از تصویر دوم به بعد اینفوگرافیک‌اند —
  // متن، جدول، شماره تلفن. Product.image در Rich Result/Merchant باید خود کالا را نشان دهد؛
  // اینفوگرافیک آنجا یعنی تصویر بی‌کیفیت یا ردشده. images[0] طبق قاعده‌ی ۹ نمای استودیویی تمیز است.
  if (product.images.length > 0) node.image = [product.images[0].url];

  if (product.brandNameEn || product.brandNameFa) {
    node.brand = {
      '@type': 'Brand',
      name: product.brandNameEn ?? product.brandNameFa,
      ...(product.brandNameEn && product.brandNameFa ? { alternateName: product.brandNameFa } : {}),
    };
  }

  // کدهای معادل OEM + مدل‌های سازگار + مشخصات فنی → additionalProperty.
  // این‌ها واقعی و قابل راستی‌آزمایی‌اند و ارزش سئویی بالایی دارند.
  const properties = [
    // برچسب اصالت (مدیریت): روی صفحه هم دیده می‌شود، پس مجاز است. ثبت‌نشده = نیامدن.
    ...(product.authenticity
      ? [{ '@type': 'PropertyValue', name: 'اصالت کالا', value: AUTHENTICITY_LABEL[product.authenticity] }]
      : []),
    ...product.oemCrossReference.map((r) => ({
      '@type': 'PropertyValue',
      name: `کد معادل ${r.oemBrand}`,
      value: r.oemPartNumber,
    })),
    ...product.compatibleModels.map((m) => ({
      '@type': 'PropertyValue',
      name: `سازگار با ${m.craneBrand}`,
      value: m.modelName,
    })),
    ...product.technicalSpecs.map((s) => ({
      '@type': 'PropertyValue',
      name: s.label,
      value: s.value,
    })),
  ];
  if (properties.length > 0) node.additionalProperty = properties;

  /*
   * ⚠️ Offer فقط برای قلم دارای **پیشنهاد جاری** (ایست ۲، ۷ مهر ۱۴۰۵؛ PriceState.offer).
   *
   * «آخرین قیمت» قلم ناموجود یا منقضی روی صفحه نمایش داده می‌شود ولی
   * هرگز این‌جا نمی‌آید: Offer در JSON-LD یعنی «با این قیمت می‌فروشیم» و
   * گوگل آن را قیمت جاری می‌خواند. پیشنهاد جاری یعنی موجود در انبار،
   * پس availability همیشه InStock است.
   *
   * priceValidUntil همیشه هست: اگر rebuild از کار بیفتد و صفحه‌ی کهنه
   * بماند، گوگل از روی همین تاریخ خودش به قیمت منقضی اعتماد نمی‌کند.
   * scripts/check-product-offers.mjs نبودش را در build می‌گیرد.
   */
  // ⚠️ offer، نه payable (۲۴ آذر ۱۴۰۵): قلم «فقط پیش‌فاکتور» (بالای سقف درگاه یا دستی) هم با همین قیمت و همین
  // اعتبار فروخته می‌شود؛ فقط راه پرداخت فرق دارد. Offer در schema.org شرط پرداخت آنلاین ندارد.
  // ⚠️ صفحه‌ی مشترک چند مدل خودش قیمت ندارد (حتی اگر در پنل عددی رویش مانده باشد)؛ Offer هر مدل در productGroupJsonLd است.
  if (price.offer && price.effective !== null && !hasVariants(product)) {
    const offer: Record<string, unknown> = {
      '@type': 'Offer',
      price: price.effective,
      priceCurrency: CURRENCY,
      availability: 'https://schema.org/InStock',
      url,
    };
    const validUntil = schemaPriceValidUntil(price);
    if (validUntil) offer.priceValidUntil = validUntil;
    node.offers = offer;
  }

  return node;
}

/**
 * Schema.org صفحه‌ی مشترک چند مدل: `ProductGroup` با یک `Product` برای هر مدلِ دارای پیشنهاد جاری.
 *
 * قواعد گوگل (راهنمای Product variants، خوانده‌شده ۳ دی ۱۴۰۵): هر گونه `sku` یکتا و نشانی یکتا (`?model=`) دارد، canonical همه خود
 * صفحه است، و AggregateOffer برای گونه مجاز نیست. ⚠️ `variesBy` عمداً نیامده: گوگل فقط رنگ، اندازه، سن، جنسیت، جنس و طرح را
 * می‌پذیرد و «مدل» در آن فهرست نیست.
 * هیچ مدلی پیشنهاد جاری ندارد (قیمت‌ها منقضی یا استعلامی) = همان Product ساده‌ی بی Offer؛ گونه‌ی بی قیمت در گوگل خطاست.
 */
export function productGroupJsonLd(product: CraneProduct, siteUrl: string, now: Date = new Date()): Record<string, unknown> {
  const base = productJsonLd(product, siteUrl, computePrice(product, now));
  const offered = schemaModels(product.variants, now);
  if (offered.length === 0) return base;
  return {
    ...base,
    '@type': 'ProductGroup',
    productGroupID: product.slug,
    hasVariant: offered.map(({ v, price }) => {
      const node = productJsonLd(v, siteUrl, price);
      const url = `${siteUrl}${modelPath(product.slug, v.variantLabel!)}`;
      return {
        ...node,
        '@id': `${siteUrl}${productPath(product)}#${modelKey(v.variantLabel!)}`,
        url,
        image: node.image ?? base.image,
        offers: { ...(node.offers as object), url },
      };
    }),
  };
}
