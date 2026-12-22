// scripts/content/catalog.mjs
// ---------------------------------------------------------------------------
// سیستم محتوا — کاتالوگ و دفترچه‌ی PDF سازنده (CPT «cyh_catalog»).
//
// چرا (کارفرما، ۲۲ آذر ۱۴۰۵: «چرا کاتالوگ محصولات را فراموش کردی؟»): وردپرس فقط یک کاتالوگ داشت که یک بار دستی در پنل به L10 و
// L12 وصل شد. شش صفحه‌ی L6B و L8B بعداً از همین مخزن ساخته شدند و هیچ گامی کاتالوگ را نمی‌پرسید؛ دفترچه‌ی خودشان هم روزها
// در ریشه‌ی پروژه مانده بود. حالا کاتالوگ هم یک فایل محتواست و lint محصول بی کاتالوگ را رد می‌کند (قاعده‌ی `catalog`).
//
// content/catalogs/<پوشه>/index.md — فقط frontmatter، بی متن:
//   kind: catalog
//   slug: saga1-l-series-user-manual      # نشانی فایل روی سایت: /catalogs/files/<slug>.pdf
//   title: …                              # عنوان کارت در /catalogs/ و صفحه‌ی محصول
//   file: saga1-l-series-user-manual.pdf  # کنار همین فایل؛ اگر نباشد، نوشته باید از پیش در وردپرس باشد
//   fileUrl: https://…/x.pdf              # به‌جای file کنار محتوا: نشانی PDF در سایت سازنده؛ file نام فایل در وردپرس می‌شود
//   sha256: …                             # با fileUrl اجباری: اثر انگشت همان فایلی که دیده و تأیید شده
//   docType: catalog | manual | datasheet
//   language: fa | en | other
//   brand: saga                           # یا، برای سازنده‌ای که برند سایت نیست:
//   maker: SEW-EURODRIVE                  # فقط نام؛ برند تازه و صفحه‌ی برند ساخته نمی‌شود (افزونه ۳.۴۷.۰)
//   products: [saga-saga1-l6b, …]         # اسلاگ محصول‌ها؛ اختیاری — بی آن سند در صفحه‌ی برند و /catalogs/ دیده می‌شود
//
// ⚠️ چرا fileUrl (۲۳ آذر ۱۴۰۵، کاتالوگ رکسون و ایکوزی): این مخزن عمومی است و کامیت PDF یعنی بازنشر سند سازنده در GitHub. اشتال
// را کارفرما دستی در پنل انداخت. حالا خط انتشار PDF را هنگام انتشار از سازنده می‌گیرد و فقط در وردپرس می‌گذارد. sha256 برای
// این است که سازنده فایل را عوض کند یا صفحه‌ی خطا بدهد، چیزی که ندیده‌ایم منتشر نشود.
//
// ⚠️ فهرست محصول و برند فقط *اضافه* می‌شود: پیوندی که کارفرما در پنل ساخته با نبودنش در فایل پاک نمی‌شود. برداشتن پیوند،
// عوض کردن عنوان و حذف کاتالوگ کار پنل است.
// ---------------------------------------------------------------------------
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { call } from './publish.mjs';

const DOC_TYPES = ['catalog', 'manual', 'datasheet'];
const LANGS = ['fa', 'en', 'other'];
const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()) : []);

/** مسیر PDF روی دیسک؛ null اگر فایل در frontmatter نیست یا از سایت سازنده می‌آید (fileUrl). */
export function catalogFile(doc) {
  return doc.meta.file && !doc.meta.fileUrl ? path.join(path.dirname(doc.file), String(doc.meta.file)) : null;
}

/**
 * @param {{ file: string, meta: any, blocks: any[], errors?: string[] }} doc
 * @param {{ registry?: {slug:string, kind:string, file:string}[] }} [ctx]
 */
export function lintCatalog(doc, ctx = {}) {
  const out = [];
  const err = (rule, msg) => out.push({ level: 'error', rule, msg });
  const warn = (rule, msg) => out.push({ level: 'warn', rule, msg });
  const m = doc.meta;
  for (const e of doc.errors ?? []) err('syntax', e);
  if (!m.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(m.slug))) err('slug', `slug لاتین کوچک با خط تیره لازم است (است: «${m.slug ?? ''}»)`);
  if ((ctx.registry ?? []).some((o) => o.kind === 'catalog' && o.file !== doc.file && String(o.slug) === String(m.slug))) err('slug-dup', `slug «${m.slug}» تکراری است`);
  if (!m.title) err('title', 'title ندارد');
  if (/نمایند(?:گی|ه|ه‌ی)\s*(?:رسمی|مجاز|انحصاری)/.test(String(m.title ?? ''))) err('dealer-claim', 'ادعای نمایندگی رسمی/مجاز (CLAUDE.md قاعده‌ی ۳)');
  if (!DOC_TYPES.includes(m.docType)) err('catalog', `docType باید یکی از ${DOC_TYPES.join('، ')} باشد`);
  if (!LANGS.includes(m.language)) err('catalog', `language باید یکی از ${LANGS.join('، ')} باشد`);
  if (!m.brand && !String(m.maker ?? '').trim()) err('catalog', 'brand (اسلاگ برند) یا maker (نام سازنده‌ی بیرون از برندها) ندارد');
  if (m.brand && m.maker) err('catalog', 'brand و maker با هم نمی‌آیند — برند سایت نام خودش را دارد');
  // بی محصول مجاز است (کارفرما، ۲۳ آذر ۱۴۰۵): صفحه‌ی برند هم کاتالوگ نشان می‌دهد. ولی محصولی که در مخزن هست باید وصل شود؛
  // فراموشی سمت محصول را قاعده‌ی `catalog` در lint.mjs می‌گیرد.
  if (!list(m.products).length) warn('catalog', 'products خالی است — فقط در صفحه‌ی برند و /catalogs/ دیده می‌شود');
  for (const s of list(m.products)) if (ctx.registry && !ctx.registry.some((o) => o.kind === 'product' && o.slug === s)) warn('catalog', `محصول «${s}» در مخزن نیست — باید از پیش در وردپرس باشد`);
  if (doc.blocks.length) err('catalog', 'متن دارد — نوشته‌ی کاتالوگ در وردپرس جای متن ندارد و این متن هیچ‌جا دیده نمی‌شود');
  if ((m.file || m.fileUrl) && !/^[a-z0-9-]+\.pdf$/.test(String(m.file ?? ''))) err('catalog', `نام فایل «${m.file ?? ''}» باید لاتین کوچک با پسوند pdf باشد`);
  if (m.fileUrl) {
    if (!/^https:\/\/[^\s]+\.pdf$/i.test(String(m.fileUrl))) err('catalog', 'fileUrl باید نشانی https یک PDF باشد');
    if (!/^[0-9a-f]{64}$/.test(String(m.sha256 ?? ''))) err('catalog', 'fileUrl بی sha256 — اثر انگشت فایلِ دیده‌شده لازم است (shasum -a 256)');
  }
  const abs = catalogFile(doc);
  if (abs) {
    if (!existsSync(abs)) err('asset-missing', `فایل ${m.file} کنار محتوا نیست`);
    // ⚠️ امضای فایل، نه پسوند: صفحه‌ی خطای HTML که با نام pdf ذخیره شده باشد هم پسوند درست دارد.
    else if (readFileSync(abs).subarray(0, 5).toString('latin1') !== '%PDF-') err('catalog', `فایل ${m.file} PDF نیست`);
  }
  return out;
}

/**
 * کاتالوگ ← وردپرس. خروجی هم‌شکل پاسخ import افزونه: { ok, rows, written }.
 * @param {object} doc خروجی compileFile
 * @param {{ fetch: typeof fetch, base: string, auth: string, apply?: boolean, create?: boolean, read?: (p:string)=>Buffer, log?: (s:string)=>void }} opt
 */
export async function publishCatalog(doc, opt) {
  const { fetch: f, base, auth, apply = false, create = false, log = () => {} } = opt;
  const read = opt.read ?? ((p) => readFileSync(p));
  const json = { 'content-type': 'application/json', authorization: auth };
  const m = doc.meta;
  const slug = String(m.slug);
  const row = (field, msg) => ['catalog', slug, field, msg];
  const get = async (type, slugs, label) => {
    const r = await call(f, `${base}/wp/v2/${type}?slug=${slugs.map(encodeURIComponent).join(',')}&status=any&per_page=100&context=edit`, { headers: json }, label);
    return Array.isArray(r) ? r : [];
  };

  // ── شناسه‌ها ──
  const brand = m.brand ? (await get('brand', [m.brand], `برند ${m.brand}`)).find((x) => x.slug === m.brand) : null;
  if (m.brand && !brand) throw new Error(`برند «${m.brand}» در وردپرس پیدا نشد`);
  const want = list(m.products);
  // ⚠️ بی محصول، پرس‌وجو نمی‌شود: ?slug= خالی در REST فیلتر نیست و همه‌ی محصول‌ها را برمی‌گرداند.
  const found = want.length ? await get('product', want, 'محصول‌های کاتالوگ') : [];
  const ids = want.map((s) => found.find((x) => x.slug === s)?.id);
  const absent = want.filter((_s, i) => !ids[i]);
  // ⚠️ محصول تازه در همان push ساخته می‌شود (cli کاتالوگ‌ها را آخر می‌فرستد)؛ پس نبودش فقط در dry-run عادی است.
  if (absent.length && apply) throw new Error(`این محصول‌ها در وردپرس نیستند: ${absent.join('، ')}`);
  if (absent.length) log(`   📚 ${absent.join('، ')} — هنوز در وردپرس نیست؛ در apply پس از ساخته شدن وصل می‌شود`);

  const existing = (await get('cyh_catalog', [slug], `کاتالوگ ${slug}`)).find((x) => x.slug === slug);
  if (!existing && !create) return { ok: false, errors: 1, written: 0, rows: [row('—', '✗ در وردپرس نیست؛ ساختن به --create نیاز دارد')] };
  if (!existing && !m.file) throw new Error(`کاتالوگ «${slug}» در وردپرس نیست و فایل PDF هم در مخزن ندارد`);

  // ── فایل ──
  let fileId = null;
  if (m.file) {
    const name = path.posix.basename(String(m.file));
    const remote = !!m.fileUrl;
    let buf = remote ? null : read(catalogFile(doc));
    const sha256 = remote ? String(m.sha256) : createHash('sha256').update(buf).digest('hex');
    const lookup = await call(f, `${base}/crane-yadak/v1/content/media`, { method: 'POST', headers: json, body: JSON.stringify({ files: [{ name, sha256 }] }) }, 'وضعیت PDF');
    const r = (lookup.files ?? []).find((x) => x.name === name);
    if (!r || !['exists', 'exists-unverified', 'missing', 'conflict'].includes(r.status)) throw new Error(`پاسخ ناشناخته برای «${name}»: ${r?.status ?? 'بی پاسخ'}`);
    if (r.status === 'conflict') throw new Error(`«${name}» با همین نام ولی محتوای دیگر در وردپرس هست — نسخه‌ی تازه نام تازه می‌خواهد`);
    if (r.status !== 'missing') {
      fileId = r.id;
      log(`   📄 ${name} — موجود (#${r.id})`);
    } else if (!apply) log(`   📄 ${name} — بارگذاری می‌شود (${remote ? `از ${new URL(m.fileUrl).host}` : `${(buf.length / 1048576).toFixed(1)} مگابایت`})`);
    else {
      if (remote) {
        const res = await f(String(m.fileUrl));
        if (!res.ok) throw new Error(`دریافت ${name} از سازنده: HTTP ${res.status}`);
        buf = Buffer.from(await res.arrayBuffer());
        // ⚠️ پیش از بارگذاری، نه پس از آن: فایلی که عوض شده هرگز به وردپرس نمی‌رسد.
        if (createHash('sha256').update(buf).digest('hex') !== sha256) throw new Error(`«${name}» در سایت سازنده با فایل تأییدشده فرق دارد — فایل تازه را ببینید و sha256 را به‌روز کنید`);
      }
      const up = await call(f, `${base}/wp/v2/media`, { method: 'POST', headers: { authorization: auth, 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="${name}"` }, body: buf }, `بارگذاری ${name}`);
      await call(f, `${base}/crane-yadak/v1/content/media-meta`, { method: 'POST', headers: json, body: JSON.stringify({ id: up.id, sha256, alt: '' }) }, `اثر انگشت ${name}`);
      fileId = up.id;
      log(`   📄 ${name} — بارگذاری شد (#${up.id})`);
    }
  }

  // ── تغییرها ──
  const now = existing?.acf ?? {};
  const union = (a, b) => [...new Set([...(Array.isArray(a) ? a : []).map(Number), ...b])];
  const products = union(now.products, ids.filter(Boolean));
  const target = {
    ...(fileId ?? now.file ? { file: fileId ?? now.file } : {}),
    doc_type: m.docType,
    language: m.language,
    // فهرست خالی برند هم مانند محصول فرستاده نمی‌شود.
    ...(brand ? { brand: union(now.brand, [brand.id]) } : { maker: String(m.maker).trim() }),
    // ⚠️ فهرست خالی فرستاده نمی‌شود: ACF فیلد اختیاری relationship را هم با [] رد می‌کند («باید حاوی حداقل 1 مورد باشد»، ۴۰۰؛
    // اولین کاتالوگ اشتال، ۲۳ آذر ۱۴۰۵). نبود کلید یعنی بی محصول.
    ...(products.length ? { products } : {}),
  };
  const changed = Object.fromEntries(Object.entries(target).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(Array.isArray(v) ? union(now[k], []) : now[k])));
  if (existing && !Object.keys(changed).length) return { ok: true, written: 0, rows: [row('—', 'از پیش همین است')] };
  const summary = existing ? `به‌روز: ${Object.keys(changed).join('، ')} (${products.length} محصول)` : `ساخته می‌شود (${want.length} محصول)`;
  if (!apply) return { ok: true, written: 0, rows: [row('—', summary)] };

  // ⚠️ به‌روزرسانی هم همه‌ی فیلدها را می‌فرستد، نه فقط تغییرکرده‌ها: file، doc_type و language در ACF اجباری‌اند و REST
  // acf ناقص را با ۴۰۰ «پارامتر نامعتبر: acf» رد می‌کند (اولین انتشار «426»، ۲۲ آذر ۱۴۰۵). برند فیلد اجباری ندارد؛ برای همین
  // publish.mjs با فیلد تنها کار می‌کند.
  const done = await call(
    f,
    `${base}/wp/v2/cyh_catalog${existing ? `/${existing.id}` : ''}`,
    { method: 'POST', headers: json, body: JSON.stringify(existing ? { acf: target } : { title: m.title, slug, status: 'publish', acf: target }) },
    `کاتالوگ ${slug}`,
  );
  // ⚠️ پاسخ سنجیده می‌شود: وردپرس کلید ناشناخته‌ی acf را بی‌صدا نادیده می‌گیرد و ۲۰۰ می‌دهد (درس هویت برند، publish.mjs).
  const lost = Object.entries(target).filter(([k, v]) => (Array.isArray(v) ? v.some((id) => !union(done?.acf?.[k], []).includes(id)) : String(done?.acf?.[k] ?? '') !== String(v))).map(([k]) => k);
  if (lost.length) throw new Error(`کاتالوگ «${slug}» نوشته نشد: ${lost.join('، ')}`);
  if (done.slug !== slug) throw new Error(`کاتالوگ با نشانی «${done.slug}» ساخته شد، نه «${slug}»`);
  return { ok: true, written: 1, rows: [row('—', summary)] };
}
