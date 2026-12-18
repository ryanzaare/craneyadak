// src/lib/brands.ts
// ---------------------------------------------------------------------------
// برندها از وردپرس — با تاکسونومی به‌عنوان ساختار پایه.
//
// ═══════════════════════════════════════════════════════════════════════════
// باگی که این فایل رفع می‌کند
// ═══════════════════════════════════════════════════════════════════════════
// فیلدهای ACF برند (رنگ، متن لوگو، انکرتکست سئو، توضیح سئو) از ابتدا در
// افزونه تعریف شده بودند و مدیر سایت هر ۱۸ برند را با داده‌ی دقیق پر کرده
// بود — اما فرانت‌اند *هیچ‌کدام* را نمی‌خواند. صفحات برند کاملاً از روی
// `src/data/taxonomy.ts` رندر می‌شدند.
//
// نتیجه‌ی عملی: رنگ اختصاصی هر برند نادیده گرفته می‌شد و همه‌ی کارت‌ها
// نارنجی می‌شدند، و توضیح سئویی که مدیر سایت نوشته بود هرگز روی سایت
// نمی‌آمد. این بدترین نوع خرابی است: کاربر داده را وارد می‌کند، هیچ خطایی
// نمی‌بیند، و داده جایی نمایش داده نمی‌شود.
//
// ═══════════════════════════════════════════════════════════════════════════
// چرا تاکسونومی حذف نشد
// ═══════════════════════════════════════════════════════════════════════════
// درخواست این بود که «فالبک‌های hardcode حذف شوند». فیلدهای *محتوایی*
// حذف شدند — از این پس رنگ و متن سئو فقط از وردپرس می‌آیند. اما دو چیز
// عمداً در تاکسونومی می‌مانند:
//
//   • `slug` و `brandClass` — این‌ها *ساختار* هستند نه محتوا. مسیر
//     `/brands/[slug]` و گروه‌بندی سه‌گانه‌ی برندها در زمان build تولید
//     می‌شوند. اگر این‌ها از شبکه بیایند، یک قطعی وردپرس یعنی سایتی بدون
//     هیچ صفحه‌ی برند.
//   • همان دو مورد به‌عنوان تور ایمنی: اگر برندی هنوز در وردپرس ساخته
//     نشده باشد، صفحه‌اش خالی نمی‌ماند.
//
// و مهم‌تر: هر برندی که از وردپرس داده نگیرد، در زمان build **با نام
// گزارش می‌شود**. فالبک بی‌صدا دقیقاً همان چیزی بود که این باگ را ساخت.
// ---------------------------------------------------------------------------

import { acfString, acfChoice } from './acf';
import { wpQueryPublic } from './wp';
import { BRANDS, type Brand, type BrandClass } from '../data/taxonomy';

/** برند غنی‌شده — ساختار از تاکسونومی، محتوا از وردپرس. */
export interface EnrichedBrand extends Brand {
  /** رنگ اختصاصی برند (HEX) از ACF. `null` یعنی در وردپرس ثبت نشده. */
  color: string | null;
  /** انکرتکست سئو برای لینک‌های داخلی. */
  seoAnchor: string | null;
  /** آیا داده‌ی وردپرس واقعاً پیدا شد؟ برای گزارش زمان build. */
  fromWordPress: boolean;
  /* حقایق هویتی برند — از `brandFields`، نه از محتوا. این‌ها با جابه‌جا
     شدن بلوک‌ها تکان نمی‌خورند و مستقیم وارد داده‌ی ساختاریافته می‌شوند. */
  foundedYear: string | null;
  headquarters: string | null;
  officialUrl: string | null;
  /** لوگوی رسمی برند از رسانه‌ی وردپرس (ACF `logo`). `null` = فقط نام متنی. */
  logo: BrandLogo | null;
}

export interface BrandLogo {
  url: string;
  width: number;
  height: number;
}

// ⚠️ آرگومان `where` عمداً حذف شد.
//
// نسخه‌ی قبل `where: { status: PUBLISH }` داشت. اگر آن آرگومان روی این
// CPT پشتیبانی نشود، *کل کوئری* خطای اسکیما می‌دهد، catch پایین آن را
// می‌بلعد، و همه‌ی برندها بی‌صدا به داده‌ی محلی برمی‌گردند — دقیقاً همان
// چیزی که روی سایت دیده شد. کوئری بدون آرگومان به‌طور پیش‌فرض فقط
// محتوای منتشرشده‌ی عمومی را برمی‌گرداند، پس آن آرگومان لازم هم نبود.
/*
 * ⚠️ نردبان دو پله‌ای — و دلیلش یک شکست واقعی است.
 *
 * سه فیلد هویتی تازه (`foundedYear`، `headquarters`، `officialUrl`) به یک
 * کوئری *تک‌شکلی* اضافه شدند. تا لحظه‌ای که افزونه‌ی جدید نصب شود، آن سه
 * فیلد در اسکیما نبودند — و چون فقط یک شکل وجود داشت، **کل کوئری برند
 * افتاد**.
 *
 * نتیجه روی build واقعی: هر ۱۸ برند به داده‌ی محلی برگشتند (رنگ و
 * توضیح سئویشان رفت) و **برند «بریما» که فقط در وردپرس وجود داشت،
 * صفحه‌اش کاملاً ناپدید شد.**
 *
 * این دقیقاً همان تله‌ای است که با `media` و `supplyStatus` افتادیم و در
 * `docs/architecture.md` هم نوشته شده. فیلد تازه، پله‌ی تنزل خودش را
 * می‌خواهد — بدون استثنا.
 */
const CORE_BRAND_FIELDS = `
          nameEn
          logoText
          brandColor
          seoAnchor
          seoDesc
          brandClass
          country
`;

// ⚠️ لوگو (۲۷ آذر ۱۴۰۵) پله‌ی خودش را دارد، نه داخل CORE: فیلد `logo` فقط پس از نصب افزونه‌ی ۳.۴۱
// و Sync گروه ACF در اسکیماست. بی این پله، نبودِ آن کل کوئری را می‌شکست و همه‌ی برندها به داده‌ی
// محلی برمی‌گشتند (همان دامِ media و supplyStatus در docs/architecture.md).
const LOGO_FIELD = `logo { node { sourceUrl mediaDetails { width height } } }`;

const BRAND_SHAPES = [
  {
    name: 'با لوگو',
    query: `query CraneBrands($first: Int!) {
      craneBrands(first: $first) { nodes { databaseId title slug brandFields {
        ${CORE_BRAND_FIELDS}
        foundedYear
        headquarters
        officialUrl
        ${LOGO_FIELD}
      } } }
    }`,
  },
  {
    name: 'با فیلدهای هویتی تازه',
    query: `query CraneBrands($first: Int!) {
      craneBrands(first: $first) { nodes { databaseId title slug brandFields {
        ${CORE_BRAND_FIELDS}
        foundedYear
        headquarters
        officialUrl
      } } }
    }`,
  },
  {
    name: 'بدون فیلدهای هویتی تازه',
    query: `query CraneBrands($first: Int!) {
      craneBrands(first: $first) { nodes { databaseId title slug brandFields { ${CORE_BRAND_FIELDS} } } }
    }`,
  },
];

interface RawBrand {
  databaseId?: number | null;
  title?: string | null;
  slug?: string | null;
  brandFields?: {
    nameEn?: string | null;
    logoText?: string | null;
    brandColor?: string | null;
    seoAnchor?: string | null;
    seoDesc?: string | null;
    foundedYear?: string | null;
    headquarters?: string | null;
    officialUrl?: string | null;
    logo?: { node?: { sourceUrl?: string | null; mediaDetails?: { width?: number | null; height?: number | null } | null } | null } | null;
    brandClass?: string | null;
    country?: string | null;
  } | null;
}

/* ⚠️ قبلاً اینجا یک `clean` محلی بود که می‌گفت:
       if (typeof value !== 'string') return null;
   یعنی `brandClass: ["oem"]` را — که شکل واقعی هر select در ACF است —
   رد می‌کرد و `null` می‌داد. نتیجه: گروهِ هر برند از فهرست هاردکد خوانده
   می‌شد و ویرایش کارفرما در پنل **بی‌صدا دور ریخته می‌شد**.
   حالا از مرز مشترک می‌آید. */
const clean = acfString;

/** لوگو فقط با نشانی https و ابعاد مثبت پذیرفته می‌شود؛ بی ابعاد، تصویر CLS می‌سازد. */
function cleanLogo(value: unknown): BrandLogo | null {
  const node = (value as { node?: { sourceUrl?: unknown; mediaDetails?: { width?: unknown; height?: unknown } | null } | null } | null)?.node;
  const url = typeof node?.sourceUrl === 'string' ? node.sourceUrl.trim() : '';
  const width = Number(node?.mediaDetails?.width);
  const height = Number(node?.mediaDetails?.height);
  if (!/^https:\/\//.test(url) || !(width > 0) || !(height > 0)) return null;
  return { url, width, height };
}

/** مقادیر مجاز — همان choices در ACF. */
const BRAND_CLASS_VALUES = ['control', 'electrical', 'oem'] as const;

/**
 * اعتبارسنجی رنگ. فقط HEX معتبر پذیرفته می‌شود.
 *
 * چرا: این مقدار مستقیم داخل صفت `style` می‌نشیند. یک مقدار دلخواه از
 * پنل مدیریت که بدون بررسی به CSS تزریق شود، یک بردار تزریق است. علاوه
 * بر آن، یک رنگ نامعتبر باعث می‌شود کارت *بدون* رنگ رندر شود و کسی
 * نفهمد چرا.
 */
function cleanHex(value: unknown): string | null {
  const raw = clean(value);
  if (!raw) return null;
  const hex = raw.startsWith('#') ? raw : `#${raw}`;
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex) ? hex : null;
}

let brandsPromise: Promise<EnrichedBrand[]> | null = null;

/**
 * کلیدهای تطبیق یک رکورد وردپرس.
 *
 * ⚠️ چرا فقط اسلاگ کافی نیست — این علت اصلی خرابی بود:
 * وقتی مدیر سایت یک برند را با عنوان فارسی («دماگ») در وردپرس می‌سازد،
 * وردپرس اسلاگ را از همان عنوان فارسی می‌سازد. یعنی اسلاگ واقعی
 * `%D8%AF%D9%85%D8%A7%DA%AF` می‌شود، نه `demag`. تطبیق بر اساس اسلاگ
 * هیچ‌وقت جواب نمی‌داد و همه‌ی ۱۸ برند بی‌صدا به داده‌ی محلی برمی‌گشتند.
 *
 * حالا با سه کلید تطبیق داده می‌شود: اسلاگ، نام انگلیسی ACF، و عنوان
 * پست. هر کدام که بخورد کافی است.
 */
function matchKeys(node: RawBrand): string[] {
  const keys = [
    clean(node?.slug),
    clean(node?.brandFields?.nameEn),
    clean(node?.title),
    clean(node?.brandFields?.logoText),
  ];
  return keys.filter((k): k is string => Boolean(k)).map((k) => k.toLowerCase().trim());
}

async function fetchBrands(): Promise<EnrichedBrand[]> {
  let byslug = new Map<string, RawBrand>();
  let raw: RawBrand[] = [];

  const failures: string[] = [];

  for (const shape of BRAND_SHAPES) {
    try {
      const data = await wpQueryPublic<{ craneBrands?: { nodes?: RawBrand[] } }>(shape.query, {
        first: 100,
      });
      raw = data?.craneBrands?.nodes ?? [];

      for (const node of raw) {
        for (const key of matchKeys(node)) {
          // اولین تطبیق برنده است تا یک برند، برند دیگری را بازنویسی نکند.
          if (!byslug.has(key)) byslug.set(key, node);
        }
      }

      if (shape !== BRAND_SHAPES[0]) {
        /* هر پله چیزی را کم دارد؛ پیام باید همان را بگوید (پیام قبلی همیشه «سال تأسیس» را می‌گفت،
           حتی وقتی فقط لوگو نبود). */
        const lost = shape === BRAND_SHAPES[BRAND_SHAPES.length - 1]
          ? 'لوگو، سال تأسیس، دفتر مرکزی و سایت رسمی خوانده نمی‌شوند (افزونه‌ی ۳.۰.۱+ نصب است؟)'
          : 'لوگوی برندها خوانده نمی‌شود (افزونه‌ی ۳.۴۱+ نصب و گروه «Brand Fields» در ACF همگام‌سازی شده؟)';
        console.warn(
          `\n📋 «${shape.name}» استفاده شد — ${lost}\n` +
            `   علت: ${failures[0] ?? 'نامشخص'}\n`
        );
      }
      break;
    } catch (error) {
      failures.push((error instanceof Error ? error.message : String(error)).slice(0, 160));
    }
  }

  if (failures.length === BRAND_SHAPES.length) {
    // همان الگوی «غنی‌سازی اختیاری» بقیه‌ی پروژه: نبود فیلدهای برند
    // نباید کل بیلد را بخواباند. اما ساکت هم نمی‌ماند.
    console.warn(
      `\n📋 هیچ شکلی از کوئری برند کار نکرد — از ساختار محلی استفاده می‌شود.\n` +
        `   ⚠️ برندهایی که فقط در وردپرس تعریف شده‌اند، صفحه‌شان ساخته نمی‌شود.\n` +
        failures.map((f) => `     • ${f}`).join('\n') + `\n`
    );
    byslug = new Map();
  }

  /* ═══════════════════════════════════════════════════════════════════════
     اجتماع دو منبع — رفع باگی که برند نوزدهم را نامرئی کرده بود
     ═══════════════════════════════════════════════════════════════════════
     ⚠️ نسخه‌ی قبل `BRANDS.map(...)` بود: یعنی فهرست *هجده‌تایی محلی* را
     می‌پیمود و هرکدام را با داده‌ی وردپرس غنی می‌کرد. نتیجه‌ی منطقی‌اش
     این بود که برندی که فقط در وردپرس وجود دارد — مثل «بریما» که تازه
     اضافه شد — هرگز در حلقه نمی‌افتاد و روی هیچ صفحه‌ای دیده نمی‌شد.
     هیچ خطایی هم چاپ نمی‌شد، چون از دید کد اصلاً وجود نداشت.

     این دقیقاً همان اشتباهی است که در دسته‌ها هم رخ داد: فهرست محلی
     مرجعِ *وجود* گرفته شده بود، در حالی که وردپرس باید مرجع باشد.

     حالا خروجی، اجتماع دو مجموعه است:
       • هر برندی که در وردپرس هست  → نمایش داده می‌شود (حتی اگر در
         تاکسونومی نباشد).
       • هر برندی که در تاکسونومی هست ولی هنوز در وردپرس نه → با داده‌ی
         محلی نمایش داده می‌شود و در خروجی build نام‌به‌نام گزارش می‌شود.

     تاکسونومی از این پس فقط «تور ایمنی» است، نه دروازه‌بان.
     ═══════════════════════════════════════════════════════════════════════ */

  /** گروه معتبر یا پیش‌فرض امن. */
  function toBrandClass(value: unknown): BrandClass {
    return acfChoice(acfString(value)?.toLowerCase(), BRAND_CLASS_VALUES, 'oem');
  }

  /** اسلاگ لاتین از نام انگلیسی — برای برندی که اسلاگ وردپرسش فارسی است. */
  function latinSlug(node: RawBrand): string | null {
    const candidate = clean(node?.slug);
    if (candidate && /^[a-z0-9-]+$/i.test(candidate)) return candidate.toLowerCase();
    const en = clean(node?.brandFields?.nameEn) ?? clean(node?.brandFields?.logoText);
    if (!en) return null;
    return en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || null;
  }

  const enriched: EnrichedBrand[] = [];
  const usedWpIds = new Set<number>();

  // ── ۱) برندهای تاکسونومی، غنی‌شده با وردپرس ──
  for (const base of BRANDS) {
    const wp =
      byslug.get(base.slug) ??
      byslug.get(base.nameEn.toLowerCase()) ??
      byslug.get(base.nameFa.toLowerCase()) ??
      byslug.get(base.logoText.toLowerCase());
    const f = wp?.brandFields;
    if (wp?.databaseId) usedWpIds.add(wp.databaseId);

    enriched.push({
      ...base,
      nameFa: clean(wp?.title) ?? base.nameFa,
      nameEn: clean(f?.nameEn) ?? base.nameEn,
      logoText: clean(f?.logoText) ?? base.logoText,
      seoDesc: clean(f?.seoDesc) ?? base.seoDesc,
      foundedYear: clean(f?.foundedYear) ?? null,
      headquarters: clean(f?.headquarters) ?? null,
      officialUrl: clean(f?.officialUrl) ?? null,
      logo: cleanLogo(f?.logo),
      country: clean(f?.country) ?? base.country,
      /* ⚠️ گروه: وردپرس فقط وقتی برنده است که *صریحاً* مقداری ثبت شده باشد.
         باگی که اینجا رخ داد: فیلد ACF با `default_value: 'oem'` ساخته شده
         بود. ACF برای هر رکوردی که آن فیلد را هرگز ذخیره نکرده، همان مقدار
         پیش‌فرض را برمی‌گرداند — یعنی هر ۱۹ برند «oem» گزارش می‌شدند و چون
         وردپرس اولویت داشت، گروه‌های کنترل و برقی خالی می‌شدند.
         پیش‌فرض از فیلد حذف شد؛ این `clean()` هم تضمین می‌کند رشته‌ی خالی
         به‌عنوان انتخاب واقعی تفسیر نشود. */
      brandClass: clean(f?.brandClass) ? toBrandClass(f?.brandClass) : base.brandClass,
      color: cleanHex(f?.brandColor),
      seoAnchor: clean(f?.seoAnchor),
      fromWordPress: Boolean(wp),
    });
  }

  // ── ۲) برندهایی که فقط در وردپرس هستند ──
  const known = new Set(enriched.map((b) => b.slug));
  const wpOnly: string[] = [];

  for (const node of raw) {
    if (node?.databaseId && usedWpIds.has(node.databaseId)) continue;

    const slug = latinSlug(node);
    const f = node?.brandFields;
    const nameFa = clean(node?.title);
    // بدون اسلاگ لاتین نمی‌توان آدرس صفحه ساخت، و بدون نام چیزی برای
    // نمایش نیست. چنین رکوردی رد می‌شود اما گزارش هم می‌شود.
    if (!slug || known.has(slug) || !nameFa) continue;

    known.add(slug);
    wpOnly.push(`${nameFa} (${slug})`);

    enriched.push({
      slug,
      nameFa,
      nameEn: clean(f?.nameEn) ?? nameFa,
      logoText: clean(f?.logoText) ?? (clean(f?.nameEn) ?? nameFa).toUpperCase(),
      brandClass: toBrandClass(f?.brandClass),
      country: clean(f?.country) ?? '',
      seoDesc: clean(f?.seoDesc) ?? '',
      foundedYear: clean(f?.foundedYear) ?? null,
      headquarters: clean(f?.headquarters) ?? null,
      officialUrl: clean(f?.officialUrl) ?? null,
      logo: cleanLogo(f?.logo),
      color: cleanHex(f?.brandColor),
      seoAnchor: clean(f?.seoAnchor),
      fromWordPress: true,
    });
  }

  if (wpOnly.length > 0) {
    console.log(
      `[wp] ✓ ${wpOnly.length} برند فقط از وردپرس اضافه شد: ${wpOnly.join('، ')}`
    );
  }

  // ── گزارش زمان build ─────────────────────────────────────────────
  // فالبک بی‌صدا همان چیزی بود که باعث شد این باگ هفته‌ها دیده نشود.
  const missing = enriched.filter((b) => !b.fromWordPress);
  const noColor = enriched.filter((b) => b.fromWordPress && !b.color);

  if (missing.length > 0) {
    // تشخیص دقیق: چه چیزی *واقعاً* از وردپرس آمد. بدون این، تنها چیزی
    // که می‌دیدیم «داده نیامد» بود و علتش قابل حدس نبود.
    const wpKeys = raw.map((n) => `${clean(n?.slug) ?? '?'}  ←  «${clean(n?.title) ?? '?'}»`);
    console.warn(
      `\n⚠️  ${missing.length} از ${BRANDS.length} برند با رکورد وردپرس تطبیق نخورد:\n` +
        missing.map((b) => `    • ${b.nameFa} (انتظار: ${b.slug})`).join('\n') +
        `\n\n  وردپرس این ${raw.length} رکورد را برگرداند:\n` +
        (raw.length === 0
          ? `    (هیچ‌کدام — یا برندها منتشر نشده‌اند، یا کوئری خطا داده است)\n`
          : wpKeys.map((k) => `    ${k}`).join('\n') + '\n') +
        `\n  رایج‌ترین علت: اسلاگ برند در وردپرس فارسی است. عنوان فارسی\n` +
        `  اسلاگ فارسی می‌سازد و با اسلاگ لاتین تاکسونومی تطبیق نمی‌خورد.\n` +
        `  راه‌حل: در فهرست برندها دکمه‌ی «اصلاح آدرس‌ها» را بزنید، یا اسلاگ\n` +
        `  هر برند را دستی به معادل لاتین تغییر دهید.\n`
    );
  }
  if (noColor.length > 0) {
    console.warn(
      `\n⚠️  ${noColor.length} برند رنگ اختصاصی ندارد و با رنگ پیش‌فرض سایت رندر می‌شود:\n` +
        noColor.map((b) => `    • ${b.nameFa} (${b.slug})`).join('\n') + '\n'
    );
  }
  if (missing.length === 0 && noColor.length === 0) {
    console.log(`[wp] ✓ هر ${enriched.length} برند با داده‌ی کامل وردپرس بارگذاری شد.`);
  }

  return enriched;
}

export function getBrands(): Promise<EnrichedBrand[]> {
  brandsPromise ??= fetchBrands();
  return brandsPromise;
}

