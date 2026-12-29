// scripts/content/publish.mjs
// ---------------------------------------------------------------------------
// سیستم محتوا — مرحله‌ی ۳: سند کامپایل‌شده ← وردپرس (docs/content-system.md).
//
//   ۱. هر تصویر (گالری + داخل متن): اثر انگشت SHA-256 → POST /crane-yadak/v1/content/media
//        exists / exists-unverified ← نشانی موجود؛ missing ← بارگذاری با /wp/v2/media + media-meta (اثر انگشت و alt)؛
//        conflict (هم‌نام، محتوای دیگر) ← توقف: نسخه‌ی تازه = نام تازه (قاعده‌ی ۴).
//   ۲. نشانگرهای {{asset:…}} در بدنه‌ی بلوک‌ها ← نشانی واقعی وردپرس.
//   ۳. POST /crane-yadak/v1/content/import — پیش‌فرض dry-run؛ نوشتن فقط با apply.
//   ۴. apply: نوشته‌ای که فایلش «publish» می‌گوید ولی در وردپرس پیش‌نویس مانده ← /wp/v2/<نوع>/<id> منتشر می‌شود.
//   ۵. apply: هویت برند (brandFields فایل: توضیح متا، کشور، سال، دفتر، سایت) ← فیلدهای ACF همان برند با /wp/v2/brand/<id>.
//
// احراز: «رمز برنامه»ی وردپرس (Application Password) از متغیرهای محیطی WP_APP_USER / WP_APP_PASSWORD — در GitHub
// Secrets، هرگز در مخزن و هرگز در خروجی چاپ نمی‌شود. fetch تزریق‌پذیر است تا بدون شبکه آزموده شود.
// ---------------------------------------------------------------------------
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

/** ریشه‌ی payload ← مسیر REST نوع نوشته. دسته ترم است و وضعیت ندارد. */
const REST_TYPE = { products: 'product', brands: 'brand', articles: 'posts' };

const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif' };

export function authHeader(user, pass) {
  // رمز برنامه‌ی وردپرس با فاصله نمایش داده می‌شود؛ با یا بی فاصله پذیرفته است.
  return `Basic ${Buffer.from(`${user}:${String(pass).replace(/\s+/g, '')}`).toString('base64')}`;
}

/** ریشه‌ی REST از نشانی سایت وردپرس. */
export function restBase(siteUrl) {
  return `${String(siteUrl).replace(/\/+$/, '').replace(/\/(graphql|wp-json)$/, '')}/wp-json`;
}

/**
 * `variants:` فایل صفحه‌ی مشترک ← موجودیت‌های وردپرس مدل‌ها (O86).
 * `image:` مدل (نام یکی از عکس‌های gallery همین صفحه) = گالری تک‌عکسی خود مدل؛ انتخابگر مدل با آن عکس بزرگ را عوض می‌کند (۷ دی ۱۴۰۵).
 * ⚠️ بی blocks و بی specs، و بی `image` گالری هم فرستاده نمی‌شود: مدلی که پیش‌تر صفحه‌ی خودش را داشت (L6B، L8B) متن و عکسش در پنل می‌ماند؛ با برداشتن
 * variant_of همان صفحه برمی‌گردد. stock_status فقط هنگام ساختن نوشته می‌شود و «موجود» است (کارفرما، ۸ دی ۱۴۰۵)؛ پس از آن مال پنل است.
 */
export function variantEntities(m) {
  return Object.fromEntries((m.variants ?? []).map((v) => [v.slug, {
    _post: { title: v.title, excerpt: v.excerpt ?? '', status: 'publish' },
    _product: { variant_of: m.slug, variant_label: v.label, stock_status: 'in_stock', ...(v.sku ? { sku: v.sku } : {}), ...(m.authenticity ? { authenticity: m.authenticity } : {}), ...(v.aka?.length ? { aka: v.aka } : {}), ...(v.image ? { gallery: [{ file: v.image.split('/').pop() }] } : {}), brand: m.brand, categories: m.categories },
  }]));
}

const needsVariants = (payload) => Object.values(payload.products ?? {}).some((e) => e?._product?.variant_of);

/**
 * ⚠️ افزونه‌ی پیش از ۳.۴۸.۰ کلید variant_of را بی‌صدا نادیده می‌گیرد: مدل‌ها با صفحه‌ی خالی جدا منتشر می‌شدند و چون اثر انگشت
 * همان فایل ذخیره می‌شد، پس از به‌روزرسانی افزونه هم «بی‌تغییر» می‌ماندند. پس پیش از هر نوشتن و هر بارگذاری پرسیده می‌شود.
 */
async function assertVariantSupport(f, base, json) {
  const probe = await call(f, `${base}/crane-yadak/v1/content/import`, { method: 'POST', headers: json, body: JSON.stringify({ payload: { products: { 'cyh-support-probe': {} } }, apply: false, create: false, force: false }) }, 'سنجش نسخه‌ی افزونه');
  if (!(probe?.supports ?? []).includes('variant_of')) throw new Error('افزونه‌ی وردپرس مدل‌های صفحه‌ی مشترک را نمی‌شناسد — نخست نسخه‌ی ۳.۴۸.۰ یا تازه‌تر را نصب کنید؛ هیچ چیزی نوشته نشد');
}

export async function call(fetchImpl, url, init, label) {
  const res = await fetchImpl(url, init);
  let body = null;
  try {
    body = await res.json();
  } catch {
    /* بدنه‌ی غیر JSON */
  }
  if (!res.ok) {
    const msg = body?.message ?? body?.code ?? `HTTP ${res.status}`;
    throw new Error(`${label}: ${msg} (${res.status})`);
  }
  return body;
}

/**
 * @param {object} doc     خروجی compileFile (assets با abs)
 * @param {object} payload خروجی build برای همان سند
 * @param {{ fetch: typeof fetch, base: string, auth: string, apply?: boolean, create?: boolean, force?: boolean, read?: (p:string)=>Buffer, log?: (s:string)=>void }} opt
 */
export async function publishDoc(doc, payload, opt) {
  const { fetch: f, base, auth, apply = false, create = false, force = false, log = () => {} } = opt;
  const read = opt.read ?? ((p) => readFileSync(p));
  const json = { 'content-type': 'application/json', authorization: auth };

  if (needsVariants(payload)) await assertVariantSupport(f, base, json);

  // ── ۱. تصاویر ── (یکتا بر اساس نام فایل؛ گالری و داخل متن ممکن است یک فایل را دوبار ارجاع دهند)
  const byName = new Map();
  for (const a of doc.assets) {
    const name = path.posix.basename(a.file);
    if (byName.has(name)) continue;
    const buf = read(a.abs);
    byName.set(name, { ...a, name, buf, sha256: createHash('sha256').update(buf).digest('hex') });
  }
  const urls = new Map();
  const pending = new Set(); // dry-run: تصاویری که apply بارگذاری خواهد کرد
  if (byName.size) {
    const lookup = await call(f, `${base}/crane-yadak/v1/content/media`, { method: 'POST', headers: json, body: JSON.stringify({ files: [...byName.values()].map(({ name, sha256 }) => ({ name, sha256 })) }) }, 'وضعیت تصاویر');
    const answered = new Set((lookup.files ?? []).map((r) => r.name));
    const silent = [...byName.keys()].filter((n) => !answered.has(n));
    if (silent.length) throw new Error(`سرور درباره‌ی این تصاویر پاسخ نداد: ${silent.join('، ')}`);
    for (const r of lookup.files ?? []) {
      const a = byName.get(r.name);
      // ⚠️ وضعیت ناشناخته (یا تصویری که سرور اصلاً درباره‌اش پاسخ نداد) «ناموجود» فرض نمی‌شود — آزمون نشان داد نسخه‌ی اول
      // در این حالت بی‌صدا دوباره بارگذاری می‌کرد.
      if (!['exists', 'exists-unverified', 'missing', 'conflict'].includes(r.status)) throw new Error(`پاسخ ناشناخته برای تصویر «${r.name}»: ${r.status}`);
      if (r.status === 'conflict') throw new Error(`تصویر «${r.name}» با همین نام ولی محتوای دیگر در وردپرس هست — نسخه‌ی تازه نام تازه می‌خواهد`);
      if (r.status === 'exists' || r.status === 'exists-unverified') {
        urls.set(r.name, r.url);
        log(`   🖼  ${r.name} — موجود${r.status === 'exists-unverified' ? ' (بارگذاری دستی، بی اثر انگشت)' : ''}`);
        continue;
      }
      if (!apply) {
        pending.add(r.name);
        log(`   🖼  ${r.name} — بارگذاری می‌شود`);
        continue;
      }
      const up = await call(f, `${base}/wp/v2/media`, {
        method: 'POST',
        headers: { authorization: auth, 'content-type': MIME[path.extname(r.name).toLowerCase()] ?? 'application/octet-stream', 'content-disposition': `attachment; filename="${r.name}"` },
        body: a.buf,
      }, `بارگذاری ${r.name}`);
      const meta = await call(f, `${base}/crane-yadak/v1/content/media-meta`, { method: 'POST', headers: json, body: JSON.stringify({ id: up.id, sha256: a.sha256, alt: a.alt }) }, `اثر انگشت ${r.name}`);
      urls.set(r.name, meta.url ?? up.source_url);
      log(`   🖼  ${r.name} — بارگذاری شد (#${up.id})`);
    }
  }

  // ── ۲. نشانگرها ──
  const resolved = JSON.parse(JSON.stringify(payload));
  const unresolved = new Set();
  const swap = (s) =>
    s.replace(/\{\{asset:([^}]+)\}\}/g, (m, file) => {
      const u = urls.get(path.posix.basename(file));
      if (!u) unresolved.add(file);
      return u ?? m;
    });
  for (const root of ['products', 'brands', 'categories', 'articles']) {
    for (const entity of Object.values(resolved[root] ?? {})) {
      for (const b of entity.blocks ?? []) {
        if (b.body) b.body = swap(b.body);
        if (b.aside) b.aside = swap(b.aside);
      }
    }
  }
  // ⚠️ در apply هیچ نشانگری نباید بماند — <img src="{{asset:…}}"> روی سایت یعنی تصویر شکسته.
  if (apply && unresolved.size) throw new Error(`نشانی این تصاویر پیدا نشد: ${[...unresolved].join('، ')}`);

  // ⚠️ dry-run و تصویر گالری تازه (۲۹ آبان ۱۴۰۵): dry-run تصویری بارگذاری نمی‌کند، پس سرور گالری محصول تازه را «در
  // کتابخانه نیست» رد می‌کرد و workflow پیش از apply می‌ایستاد — اولین محصول با عکس تازه (فرستنده و گیرنده‌ی L12)
  // هرگز منتشر نمی‌شد. در dry-run همان ردیف‌ها از گالری ارسالی برداشته و جدا گزارش می‌شوند؛ apply هرگز چنین نمی‌کند
  // (آنجا پیش از این مرحله بارگذاری شده‌اند و هر کمبودی خطای واقعی است).
  if (!apply && pending.size) {
    for (const entity of Object.values(resolved.products ?? {})) {
      const g = entity?._product?.gallery;
      if (!Array.isArray(g)) continue;
      const kept = g.filter((x) => !pending.has(path.posix.basename(typeof x === 'string' ? x : x.file ?? '')));
      if (kept.length !== g.length) log(`   🖼  گالری: ${g.length - kept.length} تصویر تازه در apply بارگذاری و پیوست می‌شود`);
      entity._product.gallery = kept;
    }
    // ⚠️ همین دام برای تصویر شاخص مقاله (۳۰ آذر ۱۴۰۵): عکس جلد تازه‌ی ۷ مقاله در dry-run «در کتابخانه نیست» خورد و
    // Content پیش از apply قرمز شد. تصویر شاخصِ هنوز بارگذاری‌نشده فقط در dry-run از بار برداشته می‌شود؛ apply بالاتر
    // آن را بارگذاری کرده و کمبود آنجا خطای واقعی است.
    for (const [rootKey, group] of Object.entries(resolved)) {
      if (rootKey.startsWith('_') || !group || typeof group !== 'object') continue;
      for (const entity of Object.values(group)) {
        const f = entity?._post?.featured;
        if (typeof f === 'string' && pending.has(path.posix.basename(f))) {
          log(`   🖼  تصویر شاخص «${path.posix.basename(f)}» تازه است؛ در apply بارگذاری و پیوست می‌شود`);
          delete entity._post.featured;
        }
      }
    }
  }

  // ── ۳. ورود ──
  const { _source, _assets, _brandFields = {}, ...body } = resolved;
  const importBody = (forced) => ({ method: 'POST', headers: json, body: JSON.stringify({ payload: body, apply, create, force: forced }) });
  const result = await call(f, `${base}/crane-yadak/v1/content/import`, importBody(force), 'ورود محتوا');
  if (!apply) {
    for (const slug of Object.keys(_brandFields)) log(`   🏷  ${slug} — هویت برند در apply سنجیده و نوشته می‌شود: ${Object.keys(_brandFields[slug]).join('، ')}`);
    return result;
  }
  if (!result.ok) return result;

  // ── ۴. پیش‌نویس ← منتشر ──
  // ⚠️ (۲۱ آذر ۱۴۰۵) import افزونه status را فقط هنگام *ساختن* می‌نویسد. فرستنده‌ی L6B با «status: draft» ساخته شد؛ پس از
  // برداشتن آن خط، import «نوشته شد» گفت، workflow و deploy سبز شدند، ولی نوشته پیش‌نویس ماند و صفحه ۴۰۴ بود — و صفحه‌ی ست
  // به آن لینک زنده داشت. پس هر موجودیتی که فایلش «publish» می‌گوید و در وردپرس هنوز پیش‌نویس است، این‌جا منتشر می‌شود.
  // برعکسش (publish ← draft) عمداً انجام نمی‌شود: برداشتن صفحه‌ی زنده از سایت تصمیم انسان در پنل است.
  // امن نسبت به ویرایش پنل: import بالا مالکیت را سنجیده و در صورت ویرایش دستی با ok=false برگشته است.
  let touched = 0;
  for (const [root, type] of Object.entries(REST_TYPE)) {
    for (const [slug, entity] of Object.entries(body[root] ?? {})) {
      if (entity?._post?.status !== 'publish') continue;
      const found = await call(f, `${base}/wp/v2/${type}?slug=${encodeURIComponent(slug)}&status=draft&context=edit`, { headers: json }, `وضعیت ${slug}`);
      const draft = Array.isArray(found) ? found.find((x) => x.slug === slug) : null;
      if (!draft) continue;
      const done = await call(f, `${base}/wp/v2/${type}/${draft.id}`, { method: 'POST', headers: json, body: JSON.stringify({ status: 'publish' }) }, `انتشار ${slug}`);
      if (done?.status !== 'publish') throw new Error(`«${slug}» پیش‌نویس ماند (وضعیت: ${done?.status ?? 'نامعلوم'})`);
      log(`   🚀 ${slug} — از پیش‌نویس به منتشرشده (#${draft.id})`);
      touched++;
    }
  }

  // ── ۵. هویت برند ──
  // import افزونه برای برند فقط عنوان و بلوک‌ها را می‌نویسد. توضیح زیر H1 و توضیح متا از گروه ACF «هویت برند» می‌آید و بی این
  // گام، صفحه‌ی کونه‌کرین با متن تازه ولی توضیح متای قدیمی منتشر می‌شد. گروه show_in_rest دارد؛ نسخه‌ی تازه‌ی افزونه لازم نیست.
  // ⚠️ فقط کلیدهای همان فایل فرستاده می‌شوند (رنگ و گروه برند که در پنل تعیین شده دست نمی‌خورد) و پاسخ با خواسته مقایسه
  // می‌شود: وردپرس کلید ناشناخته‌ی acf را بی‌صدا نادیده می‌گیرد و ۲۰۰ می‌دهد.
  // null در فایل یعنی «این فیلد پاک شود» (سال تأسیس بی‌منبع بریما، ۲۳ آذر ۱۴۰۵): حذف کلید از فایل مقدار قدیمی وردپرس را نگه می‌داشت
  // و عدد ساختگی در متن و JSON-LD می‌ماند. ACF رشته‌ی خالی می‌خواهد، نه null.
  for (const [slug, raw] of Object.entries(_brandFields)) {
    const want = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v ?? '']));
    const found = await call(f, `${base}/wp/v2/brand?slug=${encodeURIComponent(slug)}&context=edit`, { headers: json }, `هویت برند ${slug}`);
    const post = Array.isArray(found) ? found.find((x) => x.slug === slug) : null;
    if (!post) throw new Error(`هویت برند: «${slug}» در وردپرس پیدا نشد`);
    const changed = Object.entries(want).filter(([k, v]) => String(post.acf?.[k] ?? '') !== v);
    if (!changed.length) {
      log(`   🏷  ${slug} — هویت برند از پیش همین است`);
      continue;
    }
    // ⚠️ name_en در گروه ACF اجباری است و ACF درخواستی را که فیلد اجباری ندارد کامل رد می‌کند («acf نامعتبر»، ۴۰۰)، حتی وقتی
    // مقدارش در وردپرس هست. پس همیشه همراه می‌رود. کونه‌کرین فقط چون name_en آن عوض می‌شد رد نشد؛ اشتال رد شد.
    const required = post.acf?.name_en ? { name_en: post.acf.name_en } : {};
    const acf = { ...required, ...Object.fromEntries(changed) };
    const done = await call(f, `${base}/wp/v2/brand/${post.id}`, { method: 'POST', headers: json, body: JSON.stringify({ acf }) }, `هویت برند ${slug}`);
    const lost = changed.filter(([k, v]) => String(done?.acf?.[k] ?? '') !== v).map(([k]) => k);
    if (lost.length) throw new Error(`هویت برند «${slug}» نوشته نشد: ${lost.join('، ')}`);
    log(`   🏷  ${slug} — نوشته شد: ${changed.map(([k]) => k).join('، ')}`);
    touched++;
  }
  // ⚠️ تغییر وضعیت یا هویت برند post_modified را جلو می‌برد و قفل مالکیت آن را «ویرایش در پنل» می‌بیند؛ انتشار بعدی بی force رد می‌شد.
  // ورود دوباره‌ی همان محتوا زمان همگام‌سازی را تازه می‌کند. force این‌جا چیزی را بازنویسی نمی‌کند که بالا نوشته نشده باشد.
  if (touched) {
    const again = await call(f, `${base}/crane-yadak/v1/content/import`, importBody(true), 'همگام‌سازی پس از انتشار');
    if (!again.ok) return again;
  }
  return result;
}
