// src/pages/nav.json.ts — درخت دسته‌های منوی هدر، فایل استاتیک (۸ آذر ۱۴۰۵)
// ---------------------------------------------------------------------------
// هدر فقط پیوند گروه‌ها را در HTML دارد؛ دسته‌ها با باز شدن منو از همین فایل می‌آیند (دلیل اندازه‌گیری‌شده در
// Header.astro کنار مگا-منو). داده همان تاکسونومی وردپرس (taxonomy.generated، قاعده‌ی ۱۰). نشانی‌ها با «/» پایانی.
// ⚠️ JSON است نه HTML: نشانی تازه‌ای برای ایندکس گوگل نمی‌سازد (check-crawl-traps).
// ---------------------------------------------------------------------------
import { SILOS, categoryPath } from '../data/taxonomy';
import { withTrailingSlash } from '../lib/urls.mjs';

export function GET() {
  const data = SILOS.map((silo) => ({
    slug: silo.slug,
    categories: silo.categories.map((c) => ({ name: c.name, href: withTrailingSlash(categoryPath({ ...c, silo })) })),
  }));
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
