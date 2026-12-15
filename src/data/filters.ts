// src/data/filters.ts
// ---------------------------------------------------------------------------
// معماری دولایه‌ی فیلتر: عمومی + تخصصیِ هر دسته.
//
// ═══════════════════════════════════════════════════════════════════════════
// چرا فیلتر عمومی به‌تنهایی شکست می‌خورد
// ═══════════════════════════════════════════════════════════════════════════
// «برند» و «موجودی» برای هر قطعه‌ای معنا دارند، اما هیچ‌کدام به سوال واقعی
// خریدار جواب نمی‌دهند. کسی که دنبال کمربند (روپ‌گاید) است، برندش را
// اغلب می‌داند؛ چیزی که نمی‌داند این است که کدام کمربند به گام درام و
// قطر سیم‌بکسل دستگاه او می‌خورد. فیلترکردن بر اساس برند، فهرست ۴۰تایی را
// به ۱۲تا کاهش می‌دهد و او همچنان باید ۱۲ صفحه را باز کند.
//
// در قطعه‌ی صنعتی، «مشخصه‌ی انتخاب» تقریباً همیشه یک عدد مهندسی است، نه
// یک برچسب تجاری. به همین دلیل هر دسته فیلترهای خودش را دارد.
//
// ═══════════════════════════════════════════════════════════════════════════
// قاعده‌ی حاکم
// ═══════════════════════════════════════════════════════════════════════════
//     نمای فیلتر یک دسته = همه‌ی فیلترهای عمومی + فیلترهای فنی همان دسته
//
// ═══════════════════════════════════════════════════════════════════════════
// چگونه به داده وصل می‌شود (نکته‌ی مهم پیاده‌سازی)
// ═══════════════════════════════════════════════════════════════════════════
// این‌ها فیلد جدید ACF نمی‌سازند. روی همان `technicalSpecs` موجود کار
// می‌کنند که یک آرایه‌ی label/value است. هر فیلتر با `specLabel` به یک
// برچسب مشخصات وصل می‌شود و مقادیر در زمان build از خودِ محصولات استخراج
// می‌شوند.
//
// دلیل این انتخاب: اگر برای هر مشخصه یک فیلد ACF جدا می‌ساختیم، تعریف
// فیلدها به ۸۰+ فیلد می‌رسید و مدیر محتوا برای هر قطعه باید از میان
// ده‌ها فیلد بی‌ربط عبور می‌کرد. با روش فعلی، افزودن یک فیلتر تازه فقط
// یک ردیف در همین فایل است و هیچ مهاجرت دیتابیسی لازم ندارد.
//
// ⚠️ `specLabel` باید *دقیقاً* با برچسبی که در وردپرس وارد می‌شود یکی
// باشد. برای همین `validateFilterLabels()` در زمان build هشدار می‌دهد اگر
// فیلتری تعریف شده اما هیچ محصولی آن برچسب را ندارد.
// ---------------------------------------------------------------------------

import type { CraneProduct } from '../lib/wp';

export type FacetKind = 'checkbox' | 'range';

export interface SpecFacet {
  /** شناسه‌ی یکتا — در پارامتر URL استفاده می‌شود. */
  id: string;
  /** عنوان نمایشی فیلتر. */
  label: string;
  /**
   * برچسب مشخصه در `technicalSpecs` محصول.
   * باید مو‌به‌مو با آنچه در وردپرس وارد می‌شود یکی باشد.
   */
  specLabel: string;
  kind: FacetKind;
  /** واحد — فقط برای نمایش کنار عدد. */
  unit?: string;
  /** توضیح کوتاه: چرا این مشخصه در انتخاب قطعه اهمیت دارد. */
  hint?: string;
}

/* =========================================================================
   لایه‌ی ۱ — فیلترهای عمومی
   =========================================================================
   همه‌جا اعمال می‌شوند: آرشیو /products، صفحات دسته، و نتایج جستجو.
   این‌ها روی فیلدهای اصلی محصول کار می‌کنند نه روی مشخصات فنی.
   ========================================================================= */
/* =========================================================================
   لایه‌ی ۲ — فیلترهای تخصصی هر دسته
   =========================================================================
   تحلیل مهندسی زیر بر پایه‌ی مشخصه‌هایی است که در انتخاب هر قطعه
   *تعیین‌کننده* هستند — یعنی اگر اشتباه باشند، قطعه نصب نمی‌شود یا
   زود خراب می‌شود.

   ⚠️ صداقت درباره‌ی این داده: این‌ها *پارامترهای انتخاب* هستند، نه
   مشخصات یک محصول خاص. یعنی می‌گوییم «برای انتخاب کمربند باید قطر
   سیم‌بکسل را بدانی» — که یک واقعیت مهندسی عمومی و قابل راستی‌آزمایی
   است. هیچ مقدار عددی‌ای اینجا اختراع نشده؛ مقادیر از خودِ محصولات
   واقعی در زمان build استخراج می‌شوند.
   ========================================================================= */
/* ⚠️ `CATEGORY_FACETS` اینجا بود: فیلترهای فنی ۲۱ دسته، هاردکد در کد.
   یعنی افزودن دسته‌ای که فیلتر می‌خواست، **تغییر کد** لازم داشت — آخرین
   جایی که الگوی «هر محتوای تازه، یک تغییر بک‌اند» زنده مانده بود.

   حالا در `categoryMeta.spec_facets` در وردپرس است و
   `src/lib/category-facets.ts` آن را می‌خواند. مهاجرت تأیید شد:
   «۶۵ فیلتر روی ۲۱ دسته از وردپرس خوانده شد».

   طبق قاعده‌ی ۲، همان کامیتی که ورود را تأیید می‌کند، نقشه و پلِ موقت را
   با هم حذف می‌کند — نه «بعداً». */


/* ⚠️ `facetsForCategory()` هم با نقشه حذف شد. جایگزینش
   `getCategoryFacets()` در `src/lib/category-facets.ts` است که async است،
   چون از وردپرس می‌خواند. */

/* -------------------------------------------------------------------------
   استخراج مقادیر واقعی از محصولات
------------------------------------------------------------------------- */

export interface ResolvedFacet extends SpecFacet {
  /** مقادیر یکتای موجود (برای checkbox). */
  values: string[];
  /** کمینه/بیشینه‌ی عددی (برای range). */
  min: number | null;
  max: number | null;
  /** چند محصول این مشخصه را دارند. */
  count: number;
  /** شمار محصول هر مقدار (checkbox) — کنار گزینه نمایش داده می‌شود. */
  valueCounts: Record<string, number>;
}

/** عدد ابتدای یک مقدار مشخصات — «۱۶ mm» → 16 */
function numericValue(raw: string): number | null {
  const normalized = raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/,/g, '');
  const match = normalized.match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
}

/** مقدار یک مشخصه در یک محصول. */
export function specValue(product: CraneProduct, specLabel: string): string | null {
  const row = product.technicalSpecs.find((s) => s.label.trim() === specLabel.trim());
  return row ? row.value.trim() : null;
}

/**
 * فیلترهای تخصصی را با داده‌ی واقعی پر می‌کند.
 * فیلتری که هیچ محصولی مقدارش را ندارد، حذف می‌شود — فیلتر خالی فقط
 * نوار کناری را شلوغ می‌کند.
 */
export function resolveFacets(products: CraneProduct[], facets: SpecFacet[]): ResolvedFacet[] {
  const out: ResolvedFacet[] = [];

  for (const facet of facets) {
    const raw = products
      .map((p) => specValue(p, facet.specLabel))
      .filter((v): v is string => Boolean(v));

    if (raw.length === 0) continue;

    if (facet.kind === 'range') {
      const nums = raw.map(numericValue).filter((n): n is number => n !== null);
      if (nums.length === 0) continue;
      out.push({
        ...facet,
        values: [],
        min: Math.min(...nums),
        max: Math.max(...nums),
        count: nums.length,
        valueCounts: {},
      });
    } else {
      const unique = [...new Set(raw)].sort((a, b) => a.localeCompare(b, 'fa'));
      const valueCounts: Record<string, number> = {};
      for (const v of raw) valueCounts[v] = (valueCounts[v] ?? 0) + 1;
      out.push({ ...facet, values: unique, min: null, max: null, count: raw.length, valueCounts });
    }
  }

  return out;
}

/* ⚠️ `validateFilterLabels()` اینجا بود و حذف شد. دو دلیل:
     ۱) روی `CATEGORY_FACETS` کار می‌کرد که دیگر وجود ندارد.
     ۲) **هیچ‌جا صدا زده نمی‌شد** — یعنی هشداری که قرار بود بدهد، هرگز
        نمی‌داد. یک نگهبانِ خواب، از نبودِ نگهبان بدتر است چون توهم
        پوشش می‌سازد.

   همان بررسی حالا سر جای درستش انجام می‌شود: ابزار ورود، هر فیلتری را
   که «برچسب مشخصه» نداشته باشد در همان لحظه‌ی ورود گزارش می‌کند. */

/* ~~hasUsefulFilters~~ حذف شد (Frontend v2، فاز ۲): چیدمان دوستونی نوار کناری که این تابع از له‌شدنش
   جلوگیری می‌کرد دیگر وجود ندارد — فیلتر حالا نواری بالای فهرست است (CategoryFilterBar.astro). */

/* -------------------------------------------------------------------------
   فیلترهای خودکار از برچسب‌های مشترک مشخصات (کارفرما ۳ آذر ۱۴۰۵: «فیلترهای فروشگاه خیلی محدود است؛ با دیجی‌کالا
   مقایسه کن»). تا امروز فقط فیلترهایی که دستی در وردپرس (categoryMeta.spec_facets) تعریف شده بودند دیده می‌شدند،
   و آرشیو /products/ هیچ فیلتر مشخصه‌ای نداشت.
   ⚠️ قاعده‌ی «مفید بودن» — اندازه‌گیری‌شده روی ۶ محصول واقعی: بیشتر مقدارهای مشخصات متن آزاد و یکتا برای هر
   محصول‌اند (وزن «حدود ۲۱۰ گرم بدون باتری»، ابعاد). فیلتری که هر گزینه‌اش دقیقاً یک کالا است فیلتر نیست، فهرست
   است و فقط شلوغی می‌آورد. پس برچسب فقط وقتی فیلتر می‌شود که (۱) دست‌کم ۲ مقدار متفاوت داشته باشد و (۲) دست‌کم یک
   مقدارش بین ≥۲ کالا مشترک باشد؛ مقدار بلندتر از ۶۰ نویسه یعنی جمله، نه گزینه. امروز: «نوع» و «درجه حفاظت».
   ⚠️ شناسه از خود برچسب (هش پایدار) تا پیوند فیلترشده با افزودن کالای تازه نشکند.
------------------------------------------------------------------------- */
const MAX_AUTO = 8;
const MAX_VALUE_LEN = 60;

/** هش کوتاه پایدار (FNV-1a، base36) — شناسه‌ی URL فیلتر خودکار. */
export function labelId(label: string): string {
  let h = 0x811c9dc5;
  for (const ch of label.trim()) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 0x01000193) >>> 0; }
  return `a${h.toString(36)}`;
}

export function autoFacets(products: Pick<CraneProduct, 'technicalSpecs'>[], excludeLabels: Iterable<string> = []): SpecFacet[] {
  const skip = new Set([...excludeLabels].map((l) => l.trim()));
  const byLabel = new Map<string, Map<string, number>>();
  for (const p of products) {
    for (const { label, value } of p.technicalSpecs) {
      const l = label.trim(); const v = value.trim();
      if (!l || !v || skip.has(l)) continue;
      const m = byLabel.get(l) ?? new Map<string, number>();
      m.set(v, (m.get(v) ?? 0) + 1);
      byLabel.set(l, m);
    }
  }
  return [...byLabel.entries()]
    .filter(([, vals]) => vals.size >= 2 && [...vals.values()].some((n) => n >= 2) && [...vals.keys()].every((v) => v.length <= MAX_VALUE_LEN))
    .map(([l, vals]) => ({ l, cover: [...vals.values()].reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.cover - a.cover || a.l.localeCompare(b.l, 'fa'))
    .slice(0, MAX_AUTO)
    .map(({ l }) => ({ id: labelId(l), label: l, specLabel: l, kind: 'checkbox' as const }));
}

/**
 * برچسب ردیف درجه‌ی حفاظت. ⚠️ نه فیلتر خودکار و نه فیلتر وردپرس: گروه «درجه حفاظت (IP)» نوار (filter-attrs.ts ipCode)
 * جایش را می‌گیرد و «NEMA 4 (IP65)» و «IP65» را یکی می‌شمارد؛ فیلتر مشخصه همان‌ها را گزینه‌های جدا نشان می‌داد.
 */
export const IP_LABEL = 'درجه حفاظت';

/** تعریف‌های فیلتر یک مجموعه کالا: وردپرس + خودکار، بی تکرار برچسب و بی ردیف IP. */
function facetDefs(products: Pick<CraneProduct, 'technicalSpecs'>[], wpFacets: SpecFacet[]): SpecFacet[] {
  const wp = wpFacets.filter((f) => f.specLabel.trim() !== IP_LABEL);
  return [...wp, ...autoFacets(products, [...wp.map((f) => f.specLabel), IP_LABEL])];
}

/** فیلترهای وردپرس + خودکار (بی تکرار برچسب)، با داده‌ی واقعی. هم نوار فیلتر و هم صفت‌های داده‌ی کارت از همین. */
export function allFacets(products: CraneProduct[], wpFacets: SpecFacet[]): ResolvedFacet[] {
  return resolveFacets(products, facetDefs(products, wpFacets));
}

/**
 * فیلترهای آرشیو /products/ (۲۳ آذر ۱۴۰۵): برای *هر دسته جدا* ساخته و یکی می‌شوند.
 * ⚠️ پیش از این allFacets روی کل فروشگاه با سقف ۸ گروه بود: پرشمارترین نوع کالا (امروز ریموت) همه‌ی جاها را
 * می‌گرفت و برچسب‌های سیم‌بکسل یا موتور یا هرگز ساخته نمی‌شدند یا با هم قاطی. حالا هر دسته فیلتر وردپرس خودش + خودکار
 * خودش را می‌آورد؛ برچسب تکراری (همان specLabel در دو دسته) یک گروه است. دیده‌شدن هر گروه در مرورگر با facetVisible.
 */
export function archiveFacets(products: CraneProduct[], wpBySlug: ReadonlyMap<string, SpecFacet[]>): ResolvedFacet[] {
  const slugs = [...new Set(products.flatMap((p) => p.categorySlugs))].sort();
  const seen = new Set<string>();
  const defs: SpecFacet[] = [];
  for (const slug of slugs) {
    const inCat = products.filter((p) => p.categorySlugs.includes(slug));
    for (const f of facetDefs(inCat, wpBySlug.get(slug) ?? [])) {
      const key = f.specLabel.trim();
      if (seen.has(key)) continue;
      seen.add(key);
      defs.push(f);
    }
  }
  return resolveFacets(products, defs);
}
