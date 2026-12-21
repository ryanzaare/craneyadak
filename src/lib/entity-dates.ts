// src/lib/entity-dates.ts
// ---------------------------------------------------------------------------
// تاریخ آخرین تغییر *خود* برند و دسته، برای dateModified صفحه و lastmod در sitemap.
//
// چرا (۳۰ آذر ۱۴۰۵): تا امروز lastmod این صفحه‌ها فقط از محصول/مقاله‌ی پیوندشده قرض گرفته می‌شد؛ بازنویسی متن یک برند
// بی تغییر محصول، به گوگل خبر نمی‌داد.
//
// ⚠️ کوئری جدا، نه فیلدی در کوئری برند/دسته: `contentModified` فقط با افزونه‌ی ۳.۴۴.۰ به بعد هست. درون کوئری اصلی، نبودش کل
// برندها یا دسته‌ها را می‌انداخت (همان دام media و supplyStatus). این‌جا بدترین حالت «بی تاریخ خودی» است و sitemap به
// تاریخ محصول‌ها برمی‌گردد.
// ---------------------------------------------------------------------------
import { wpQueryPublic } from './wp';

type Kind = 'brand' | 'category';

const QUERIES: Record<Kind, { query: string; root: string; field: string }> = {
  brand: {
    root: 'craneBrands',
    field: 'modifiedGmt',
    query: `query BrandDates($first: Int!) { craneBrands(first: $first) { nodes { slug modifiedGmt } } }`,
  },
  category: {
    root: 'craneCategories',
    field: 'contentModified',
    query: `query CategoryDates($first: Int!) { craneCategories(first: $first) { nodes { slug contentModified } } }`,
  },
};

const cache = new Map<Kind, Promise<Map<string, string>>>();

async function fetchDates(kind: Kind): Promise<Map<string, string>> {
  const { query, root, field } = QUERIES[kind];
  const out = new Map<string, string>();
  try {
    const data = await wpQueryPublic<Record<string, { nodes?: Record<string, unknown>[] } | undefined>>(query, { first: 100 });
    for (const node of data?.[root]?.nodes ?? []) {
      const day = /^(\d{4}-\d{2}-\d{2})T/.exec(String(node[field] ?? ''))?.[1];
      if (typeof node.slug === 'string' && day) out.set(node.slug, day);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[wp] تاریخ تغییر ${kind === 'brand' ? 'برندها' : 'دسته‌ها'} خوانده نشد؛ lastmod از محصول‌های پیوندشده می‌آید. ${message.slice(0, 160)}`);
  }
  return out;
}

/** YYYY-MM-DD (UTC) یا null. هرگز throw نمی‌کند. */
export async function entityModified(kind: Kind, slug: string): Promise<string | null> {
  if (!cache.has(kind)) cache.set(kind, fetchDates(kind));
  return (await cache.get(kind)!).get(slug) ?? null;
}
