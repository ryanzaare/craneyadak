// src/lib/catalogs.ts — کاتالوگ و دفترچه‌های PDF سازنده (CPT cyh_catalog، افزونه ۳.۳۲.۰)
// ---------------------------------------------------------------------------
// کارفرما (۳۰ آبان ۱۴۰۵): «صفحه‌ای فقط برای کاتالوگ‌ها، و در هر صفحه‌ی محصول گزینه‌ی اختیاری دانلود کاتالوگ همان
// محصول». یک بارگذاری در وردپرس (منوی «کاتالوگ‌ها»)، دو نمایش: /catalogs/ و جعبه‌ی دانلود صفحه‌ی محصول.
//
// ⚠️ کوئری جدا، نه داخل CORE_FIELDS محصول (CLAUDE.md «نردبان کوئری»): افزونه‌ی قدیمی‌تر از ۳.۳۲.۰ نوع CraneCatalog را
// ندارد؛ شکست این کوئری فقط یعنی «کاتالوگی نیست» و یک هشدار build — صفحه‌ی محصول و کل سایت سالم می‌مانند.
// ⚠️ فقط سند دارای فایل واقعی نمایش داده می‌شود (درس datasheet حذف‌شده: عنوان بی فایل = ادعای ساختگی).
// ---------------------------------------------------------------------------
import { wpQueryPublic } from './wp';

import { normalizeCatalog, type Catalog, type RawCatalog } from './catalog-shape';
export { DOC_TYPE_LABEL, LANG_LABEL, formatSize, type Catalog } from './catalog-shape';

// ⚠️ first در products: WPGraphQL بی آن فقط ۱۰ مورد اول را می‌دهد، بی هیچ خطایی — نگهبان: check-architecture بررسی ۱۲.
const query = (extra: string) => /* GraphQL */ `
  query Catalogs($first: Int!, $after: String) {
    craneCatalogs(first: $first, after: $after, where: { status: PUBLISH }) {
      pageInfo { hasNextPage endCursor }
      nodes {
        slug
        title
        catalogFields {
          file { node { mediaItemUrl fileSize mimeType } }
          docType
          language
          brand { nodes { ... on CraneBrand { slug title } } }
          ${extra}
          products(first: 100) { nodes { ... on CraneProduct { slug } } }
        }
      }
    }
  }
`;

// ⚠️ پله‌ی جدا برای `maker` (افزونه‌ی ۳.۴۷.۰): روی افزونه‌ی قدیمی‌تر پرسیدنش کل کوئری را می‌شکست و همه‌ی کاتالوگ‌ها از
// سایت می‌رفتند.
const QUERY = query('maker');
const QUERY_WITHOUT_MAKER = query('');

interface CatalogPage {
  craneCatalogs?: { nodes?: RawCatalog[]; pageInfo?: { hasNextPage: boolean; endCursor: string | null } };
}

let memo: Promise<Catalog[]> | null = null;

export function getCatalogs(): Promise<Catalog[]> {
  return (memo ??= (async () => {
    try {
      /* ⚠️ صفحه‌بندی، نه `first: 200` (۳۰ آذر ۱۴۰۵): WPGraphQL هر عددی بالای ۱۰۰ را بی هیچ خطایی به ۱۰۰ می‌بُرد. با رسیدن
         کاتالوگ‌ها به ۱۲۷ سند، ۲۷ تای قدیمی‌تر از سایت محو شدند — از جمله دفترچه‌ی ساگا سری L — و دکمه‌ی دانلود از صفحه‌ی
         محصول‌ها رفت، دو پیوند PDF صفحه‌ی اشتال هم ۴۰۴ شد. نگهبان: check-architecture بررسی ۱۳ و check-internal-links. */
      const all = async (q: string) => {
        const raw: RawCatalog[] = [];
        let after: string | null = null;
        do {
          const data: CatalogPage | null = await wpQueryPublic<CatalogPage>(q, { first: 100, after });
          const page = data?.craneCatalogs;
          raw.push(...(page?.nodes ?? []));
          after = page?.pageInfo?.hasNextPage ? (page.pageInfo.endCursor ?? null) : null;
        } while (after);
        return raw;
      };
      const raw = await all(QUERY).catch((e) => {
        console.warn(`\n📚 نام سازنده خوانده نشد (افزونه‌ی ۳.۴۷.۰؟): ${(e as Error).message}\n`);
        return all(QUERY_WITHOUT_MAKER);
      });
      return raw.map(normalizeCatalog).filter((c): c is Catalog => c !== null);
    } catch (e) {
      console.warn(`\n📚 کاتالوگ‌ها خوانده نشد (افزونه‌ی ۳.۳۲.۰ و Sync گروه «Catalog Fields»؟): ${(e as Error).message}\n`);
      return [];
    }
  })());
}

export async function catalogsForProduct(slug: string): Promise<Catalog[]> {
  return (await getCatalogs()).filter((c) => c.productSlugs.includes(slug));
}

/** همه‌ی سندهای یک برند، با یا بی محصول (کارفرما، ۲۳ آذر ۱۴۰۵: کاتالوگ اشتال پیش از اولین محصولش). */
export async function catalogsForBrand(slug: string): Promise<Catalog[]> {
  return (await getCatalogs()).filter((c) => c.brandSlug === slug);
}

