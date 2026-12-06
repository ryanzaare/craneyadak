// src/pages/nav.json.ts — درخت دسته‌های منوی هدر، فایل استاتیک (۸ آذر ۱۴۰۵)
// ---------------------------------------------------------------------------
// هدر فقط پیوند گروه‌ها را در HTML دارد؛ دسته‌ها با باز شدن منو از همین فایل می‌آیند (دلیل اندازه‌گیری‌شده در
// Header.astro کنار مگا-منو). داده همان تاکسونومی وردپرس (taxonomy.generated، قاعده‌ی ۱۰). نشانی‌ها با «/» پایانی.
// ⚠️ JSON است نه HTML: نشانی تازه‌ای برای ایندکس گوگل نمی‌سازد (check-crawl-traps).
// ---------------------------------------------------------------------------
import { SILOS, categoryPath } from '../data/taxonomy';
import { withTrailingSlash } from '../lib/urls.mjs';
import { getAllProducts } from '../lib/wp';

// ⚠️ `count` = تعداد محصول منتشرشده‌ی دسته (O41 گام ۴، تصمیم کارفرما ۱۶ آذر ۱۴۰۵): منو فقط دسته‌های دارای محصول را
// نشان می‌دهد تا با رسیدن به ~۴۱ دسته، منو پر از لینک به صفحه‌ی خالی (noindex) نشود. فیلتر سمت Header است؛ دسته‌ی
// خالی از صفحه‌ی گروه، /categories/ و نقشه‌ی سایت همچنان در دسترس می‌ماند. «هر محصول» می‌شمارد، نه فقط «آماده»
// (indexability): کاربر به صفحه‌ای که محصول دارد می‌رسد، حتی اگر هنوز ایندکس‌پذیر نباشد.
export async function GET() {
  const counts = new Map<string, number>();
  for (const p of await getAllProducts()) for (const s of p.categorySlugs) counts.set(s, (counts.get(s) ?? 0) + 1);
  const data = SILOS.map((silo) => ({
    slug: silo.slug,
    categories: silo.categories.map((c) => ({
      name: c.name,
      href: withTrailingSlash(categoryPath({ ...c, silo })),
      count: counts.get(c.slug) ?? 0,
    })),
  }));
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
