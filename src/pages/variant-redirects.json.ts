// src/pages/variant-redirects.json.ts — نشانی مدل‌های صفحه‌ی مشترک ← خود صفحه (۳ دی ۱۴۰۵، O86)
// ---------------------------------------------------------------------------
// خوراک postbuild: scripts/variant-redirects.mjs این فایل را از dist می‌خواند و generate-htaccess، normalize-links و
// check-internal-links همان نقشه را به کار می‌برند. ⚠️ از وردپرس می‌آید، نه legacy-redirects.mjs: فهرست دستی پیش از نصب افزونه یا
// انتشار صفحه‌ی مشترک، دو صفحه‌ی زنده را به ۴۰۴ می‌فرستاد؛ این یکی فقط وقتی پر می‌شود که صفحه‌ی مشترک واقعاً ساخته شده است.
// ---------------------------------------------------------------------------
import { getAllProducts } from '../lib/wp';
import { variantRedirects } from '../lib/variants';

export async function GET() {
  return new Response(JSON.stringify(variantRedirects(await getAllProducts())), { headers: { 'Content-Type': 'application/json' } });
}
