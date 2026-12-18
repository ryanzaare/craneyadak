// src/pages/catalogs/files/[slug].pdf.ts — نسخه‌ی هم‌دامنه‌ی PDF کاتالوگ برای «دانلود مستقیم»
// ---------------------------------------------------------------------------
// ⚠️ چرا (کارفرما، ۱ آذر ۱۴۰۵: «دکمه‌ی دانلود مستقیم در صفحه‌ی محصول»): فایل اصلی روی admin.craneyadak.com است و
// مرورگرها ویژگی `download` را برای پیوند دامنه‌ی دیگر نادیده می‌گیرند — دکمه PDF را باز می‌کرد، دانلود نه. راه بی تغییر
// افزونه: در build همان فایل یک بار واکشی و در dist/catalogs/files/<slug>.pdf نوشته می‌شود؛ پیوند هم‌دامنه با `download`
// واقعاً ذخیره می‌کند. منبع یگانه همچنان وردپرس است (بارگذاری در منوی «کاتالوگ‌ها»).
// ⚠️ شکست واکشی یک فایل = build قرمز، نه پیوند شکسته‌ی بی‌صدا روی سایت.
// ---------------------------------------------------------------------------
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCatalogs } from '../../../lib/catalogs';

export const getStaticPaths: GetStaticPaths = async () =>
  (await getCatalogs()).map((c) => ({ params: { slug: c.slug }, props: { url: c.url } }));

/* ⚠️ ۲۷ آذر ۱۴۰۵: یک قطع اتصال («other side closed» / «fetch failed») وسط دانلود یکی از ~۶۰ PDF کل build را
   می‌انداخت — سه build پیاپی، هر بار فایلی دیگر. فقط خطای *شبکه* دوباره امتحان می‌شود (۳ بار با مکث)؛ HTTP غیر ۲۰۰ و
   فایل غیر PDF همچنان بی‌درنگ build را قرمز می‌کنند (قاعده‌ی بالا: پیوند شکسته‌ی بی‌صدا نه). */
async function download(url: string): Promise<Uint8Array> {
  for (let attempt = 1; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(url);
      if (!res.ok) throw Object.assign(new Error(`کاتالوگ ${url}: HTTP ${res.status}`), { final: true });
      return new Uint8Array(await res.arrayBuffer());
    } catch (error) {
      if ((error as { final?: boolean }).final || attempt >= 3) throw error;
      console.warn(`[catalog] ⚠ ${url}: ${(error as Error).message} — تلاش ${attempt + 1} از ۳`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

export const GET: APIRoute = async ({ props }) => {
  const buf = await download(props.url as string);
  if (String.fromCharCode(...buf.slice(0, 5)) !== '%PDF-') throw new Error(`کاتالوگ ${props.url}: فایل PDF نیست`);
  return new Response(buf, { headers: { 'Content-Type': 'application/pdf' } });
};
