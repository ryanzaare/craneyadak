// scripts/content/publish.test.mjs — بخشی از npm run test:content
// fetch ساختگی؛ هر قاعده روی پاسخ خراب هم آزموده می‌شود (قاعده‌ی ۶).
import { publishDoc, authHeader, restBase, variantEntities } from './publish.mjs';

let failed = 0;
const ok = (cond, msg) => {
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`);
  if (!cond) failed++;
};
const rejects = async (p, re, msg) => {
  try {
    await p;
    ok(false, `${msg} (خطا نداد)`);
  } catch (e) {
    ok(re.test(e.message), `${msg}${re.test(e.message) ? '' : ` → ${e.message}`}`);
  }
};

const doc = { assets: [
  { file: 'images/a.jpg', abs: '/x/images/a.jpg', alt: 'الف', role: 'gallery' },
  { file: 'images/a.jpg', abs: '/x/images/a.jpg', alt: 'الف', role: 'inline' },
  { file: 'images/b.jpg', abs: '/x/images/b.jpg', alt: 'ب', role: 'inline' },
] };
const payload = { _source: 'x', _assets: [], products: { p: { blocks: [{ type: 'text', body: '<img src="{{asset:images/a.jpg}}"><img src="{{asset:images/b.jpg}}">' }] } } };
const read = () => Buffer.from('img');

/** سرور ساختگی: وضعیت هر نام از statuses؛ همه‌ی درخواست‌ها ثبت می‌شوند. */
function server(statuses, { importStatus = 200, importOk = true, drafts = {}, promoteTo = 'publish', brands = {}, dropAcf = [], supports } = {}) {
  const calls = [];
  let id = 100;
  const fetch = async (url, init) => {
    calls.push({ url, init });
    const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
    if (url.endsWith('/content/media')) {
      const files = JSON.parse(init.body).files;
      return reply(200, { files: files.filter((x) => x.name in statuses).map((x) => ({ name: x.name, status: statuses[x.name], url: statuses[x.name]?.startsWith('exists') ? `https://wp/${x.name}` : null })) });
    }
    if (url.endsWith('/wp/v2/media')) return reply(201, { id: ++id, source_url: `https://wp/up-${id}.jpg` });
    if (url.endsWith('/content/media-meta')) return reply(200, { url: `https://wp/meta-${JSON.parse(init.body).id}.jpg` });
    if (url.endsWith('/content/import')) return reply(importStatus, importStatus < 400 ? { ok: importOk, sent: JSON.parse(init.body), supports } : { message: 'دسترسی ندارید' });
    const list = url.match(/\/wp\/v2\/(product|brand|posts)\?slug=([^&]+)&status=draft/);
    if (list) return reply(200, drafts[list[2]] ? [{ id: drafts[list[2]], slug: list[2], status: 'draft' }] : []);
    const b = url.match(/\/wp\/v2\/brand\?slug=([^&]+)&context=edit$/);
    if (b) return reply(200, brands[b[1]] ? [{ id: 61, slug: b[1], acf: brands[b[1]] }] : []);
    const acf = init.body && JSON.parse(init.body).acf;
    // وردپرس کلید ناشناخته را بی‌صدا نادیده می‌گیرد و ۲۰۰ می‌دهد (dropAcf همان را شبیه می‌سازد)
    if (/\/wp\/v2\/brand\/61$/.test(url) && acf) return reply(200, { acf: Object.fromEntries(Object.entries(acf).filter(([k]) => !dropAcf.includes(k))) });
    if (/\/wp\/v2\/(product|brand|posts)\/\d+$/.test(url)) return reply(200, { status: promoteTo });
    return reply(404, {});
  };
  return { fetch, calls };
}
const base = 'https://admin.example/wp-json';

console.log('── انتشار');
ok(authHeader('u', 'abcd efgh') === `Basic ${Buffer.from('u:abcdefgh').toString('base64')}`, 'رمز برنامه با فاصله پذیرفته و فاصله‌ها حذف می‌شود');
ok(restBase('https://admin.craneyadak.com/graphql') === 'https://admin.craneyadak.com/wp-json', 'ریشه‌ی REST از نشانی graphql');

{
  const s = server({ 'a.jpg': 'exists', 'b.jpg': 'missing' });
  const r = await publishDoc(doc, payload, { fetch: s.fetch, base, auth: 'Basic x', read });
  ok(!s.calls.some((c) => c.url.endsWith('/wp/v2/media')), 'dry-run هیچ تصویری بارگذاری نمی‌کند');
  ok(r.sent.apply === false, 'dry-run با apply=false به سرور می‌رود');
  ok(JSON.parse(s.calls[0].init.body).files.length === 2, 'تصویر تکراری (گالری + متن) یک بار پرسیده می‌شود');
  ok(!('_source' in r.sent.payload) && !('_assets' in r.sent.payload), 'کلیدهای داخلی (_source، _assets) به سرور نمی‌روند');
}
{
  const s = server({ 'a.jpg': 'exists', 'b.jpg': 'missing' });
  const r = await publishDoc(doc, payload, { fetch: s.fetch, base, auth: 'Basic x', read, apply: true });
  const ups = s.calls.filter((c) => c.url.endsWith('/wp/v2/media'));
  ok(ups.length === 1 && ups[0].init.headers['content-disposition'] === 'attachment; filename="b.jpg"', 'apply: فقط تصویر ناموجود بارگذاری می‌شود');
  const meta = JSON.parse(s.calls.find((c) => c.url.endsWith('/media-meta')).init.body);
  ok(/^[a-f0-9]{64}$/.test(meta.sha256) && meta.alt === 'ب', 'apply: اثر انگشت و alt پس از بارگذاری ثبت می‌شود');
  const body = r.sent.payload.products.p.blocks[0].body;
  ok(body === '<img src="https://wp/a.jpg"><img src="https://wp/meta-101.jpg">', 'نشانگرها با نشانی واقعی جایگزین شدند');
  ok(s.calls.every((c) => c.init.headers.authorization === 'Basic x'), 'هر درخواست احراز دارد');
}
await rejects(publishDoc(doc, payload, { fetch: server({ 'a.jpg': 'conflict', 'b.jpg': 'exists' }).fetch, base, auth: 'x', read, apply: true }), /محتوای دیگر/, 'هم‌نام با محتوای دیگر = توقف (نسخه‌ی تازه نام تازه)');
await rejects(publishDoc(doc, payload, { fetch: server({ 'a.jpg': 'exists', 'b.jpg': 'exists' }, { importStatus: 403 }).fetch, base, auth: 'x', read, apply: true }), /دسترسی ندارید.*403/, 'خطای سرور (۴۰۳) پیام سرور را می‌دهد، نه سکوت');
{
  const s = server({ 'a.jpg': 'exists' }); // سرور درباره‌ی b.jpg پاسخ نمی‌دهد
  await rejects(publishDoc(doc, payload, { fetch: s.fetch, base, auth: 'x', read, apply: true }), /پاسخ نداد/, 'تصویری که سرور درباره‌اش پاسخ نداد = توقف، نه بارگذاری دوباره');
  ok(!s.calls.some((c) => c.url.endsWith('/content/import') || c.url.endsWith('/wp/v2/media')), 'و نه بارگذاری، نه ورود');
}
await rejects(publishDoc(doc, payload, { fetch: server({ 'a.jpg': 'exists', 'b.jpg': 'weird' }).fetch, base, auth: 'x', read }), /پاسخ ناشناخته/, 'وضعیت ناشناخته = توقف');
{
  const s = server({ 'a.jpg': 'exists', 'b.jpg': 'exists' });
  const orphan = { ...payload, products: { p: { blocks: [{ type: 'text', body: '<img src="{{asset:images/zzz.jpg}}">' }] } } };
  await rejects(publishDoc(doc, orphan, { fetch: s.fetch, base, auth: 'x', read, apply: true }), /نشانی این تصاویر پیدا نشد/, 'apply با نشانگر حل‌نشده = توقف (تصویر شکسته روی سایت نمی‌رود)');
  ok(!s.calls.some((c) => c.url.endsWith('/content/import')), 'و ورود اصلاً فراخوانده نمی‌شود');
}

{
  // dry-run با تصویر گالری تازه: سرور نباید آن را «در کتابخانه نیست» ببیند (باگ انتشار فرستنده/گیرنده‌ی L12).
  const gdoc = { assets: [{ file: 'images/new.jpg', abs: '/x/images/new.jpg', alt: 'تازه', role: 'gallery' }, { file: 'images/old.jpg', abs: '/x/images/old.jpg', alt: 'قدیم', role: 'gallery' }] };
  const gpay = { _source: 'x', _assets: [], products: { p: { _product: { gallery: [{ file: 'images/new.jpg', alt: 'تازه' }, { file: 'images/old.jpg', alt: 'قدیم' }] }, blocks: [] } } };
  const dry = await publishDoc(gdoc, gpay, { fetch: server({ 'new.jpg': 'missing', 'old.jpg': 'exists' }).fetch, base, auth: 'x', read });
  ok(JSON.stringify(dry.sent.payload.products.p._product.gallery) === JSON.stringify([{ file: 'images/old.jpg', alt: 'قدیم' }]), 'dry-run: تصویر گالری تازه به سرور نمی‌رود، تصویر موجود می‌رود');
  const wet = await publishDoc(gdoc, gpay, { fetch: server({ 'new.jpg': 'missing', 'old.jpg': 'exists' }).fetch, base, auth: 'x', read, apply: true });
  ok(wet.sent.payload.products.p._product.gallery.length === 2, 'apply: گالری کامل (تصویر تازه پیش از ورود بارگذاری شده)');
  ok(gpay.products.p._product.gallery.length === 2, 'payload ورودی دست نخورد (کپی، نه جهش)');
}

{
  // dry-run با تصویر شاخص تازه‌ی مقاله (۳۰ آذر ۱۴۰۵): نباید «در کتابخانه نیست» خورد؛ تصویر شاخص موجود باید برود.
  const adoc = { assets: [{ file: 'images/cover.jpg', abs: '/x/images/cover.jpg', alt: 'جلد', role: 'inline' }, { file: 'images/old.jpg', abs: '/x/images/old.jpg', alt: 'قدیم', role: 'inline' }] };
  const mk = (f) => ({ _source: 'x', _assets: [], articles: { a: { _post: { title: 't', featured: f }, blocks: [] } } });
  const apay = mk('images/cover.jpg');
  const dry = await publishDoc(adoc, apay, { fetch: server({ 'cover.jpg': 'missing', 'old.jpg': 'exists' }).fetch, base, auth: 'x', read });
  ok(!('featured' in dry.sent.payload.articles.a._post), 'dry-run: تصویر شاخص تازه به سرور نمی‌رود');
  const dry2 = await publishDoc(adoc, mk('images/old.jpg'), { fetch: server({ 'cover.jpg': 'missing', 'old.jpg': 'exists' }).fetch, base, auth: 'x', read });
  ok(dry2.sent.payload.articles.a._post.featured === 'images/old.jpg', 'dry-run: تصویر شاخص موجود به سرور می‌رود');
  const wet = await publishDoc(adoc, mk('images/cover.jpg'), { fetch: server({ 'cover.jpg': 'missing', 'old.jpg': 'exists' }).fetch, base, auth: 'x', read, apply: true });
  ok(wet.sent.payload.articles.a._post.featured === 'images/cover.jpg', 'apply: تصویر شاخص همیشه فرستاده می‌شود');
}

{
  // پیش‌نویس ← منتشر (۲۱ آذر ۱۴۰۵): فرستنده‌ی L6B پس از برداشتن status: draft پیش‌نویس ماند و همه‌چیز سبز بود.
  const nodoc = { assets: [] };
  const pay = (status) => ({ products: { tx: { _post: { title: 'ت', status }, blocks: [] } } });
  const run = async (status, srv, extra = {}) => {
    const s = server({}, srv);
    const r = await publishDoc(nodoc, pay(status), { fetch: s.fetch, base, auth: 'x', read, apply: true, ...extra });
    return { r, promos: s.calls.filter((c) => /\/wp\/v2\/product\/\d+$/.test(c.url)), imports: s.calls.filter((c) => c.url.endsWith('/content/import')) };
  };
  let t = await run('publish', { drafts: { tx: 558 } });
  ok(t.promos.length === 1 && t.promos[0].url.endsWith('/product/558') && JSON.parse(t.promos[0].init.body).status === 'publish', 'فایل publish و وردپرس پیش‌نویس = منتشر می‌شود');
  ok(t.imports.length === 2 && JSON.parse(t.imports[0].init.body).force === false && JSON.parse(t.imports[1].init.body).force === true, 'پس از انتشار، زمان همگام‌سازی تازه می‌شود (وگرنه انتشار بعدی «ویرایش پنل» می‌بیند)');
  t = await run('publish', { drafts: {} });
  ok(t.promos.length === 0 && t.imports.length === 1, 'از پیش منتشرشده = هیچ درخواست اضافه‌ی نوشتنی');
  t = await run('draft', { drafts: { tx: 558 } });
  ok(t.promos.length === 0, 'فایل status: draft = پیش‌نویس می‌ماند');
  t = await run('publish', { drafts: { tx: 558 } }, { apply: false });
  ok(t.promos.length === 0, 'dry-run چیزی منتشر نمی‌کند');
  t = await run('publish', { drafts: { tx: 558 }, importOk: false });
  ok(t.promos.length === 0 && t.r.ok === false, 'ورود ردشده (ویرایش پنل) = منتشر نمی‌شود');
  await rejects(run('publish', { drafts: { tx: 558 }, promoteTo: 'pending' }), /پیش‌نویس ماند/, 'وردپرس منتشر نکرد = خطا، نه سبز');
}

{
  // هویت برند (۲۲ آذر ۱۴۰۵): import فقط عنوان و بلوک‌ها را می‌نویسد؛ توضیح متا در ACF است.
  const pay = { _source: 'x', _assets: [], _brandFields: { kc: { seo_desc: 'نو', country: 'فنلاند' } }, brands: { kc: { _post: { title: 'ک', status: 'publish' }, blocks: [] } } };
  const run = async (srv, extra = {}, body = pay) => {
    const s = server({}, srv);
    const r = await publishDoc({ assets: [] }, body, { fetch: s.fetch, base, auth: 'x', read, apply: true, ...extra });
    return { r, writes: s.calls.filter((c) => /\/brand\/61$/.test(c.url)), imports: s.calls.filter((c) => c.url.endsWith('/content/import')) };
  };
  let t = await run({ brands: { kc: { seo_desc: 'کهنه', country: 'فنلاند', brand_color: '#ffcc00' } } });
  ok(t.writes.length === 1 && t.writes[0].init.body === JSON.stringify({ acf: { seo_desc: 'نو' } }), 'هویت برند: فقط فیلد تغییرکرده نوشته می‌شود؛ رنگ پنل دست نمی‌خورد');
  ok(t.imports.length === 2 && JSON.parse(t.imports[1].init.body).force === true, 'پس از هویت برند، زمان همگام‌سازی تازه می‌شود');
  ok(!('_brandFields' in t.r.sent.payload), 'کلید داخلی _brandFields به import نمی‌رود');
  t = await run({ brands: { kc: { seo_desc: 'نو', country: 'فنلاند' } } });
  ok(t.writes.length === 0 && t.imports.length === 1, 'هویت برند بی تغییر = هیچ نوشتنی');
  t = await run({ brands: { kc: { seo_desc: 'کهنه' } } }, { apply: false });
  ok(t.writes.length === 0, 'dry-run هویت برند را نمی‌نویسد');
  t = await run({ brands: { kc: { seo_desc: 'کهنه' } }, importOk: false });
  ok(t.writes.length === 0, 'ورود ردشده (ویرایش پنل) = هویت برند هم نوشته نمی‌شود');
  await rejects(run({ brands: { kc: { seo_desc: 'کهنه' } }, dropAcf: ['seo_desc'] }), /نوشته نشد: seo_desc/, 'وردپرس فیلد را بی‌صدا نادیده گرفت = خطا، نه سبز');
  await rejects(run({}), /پیدا نشد/, 'برند ناموجود = خطا');
  // null = پاک شود. سال تأسیس بی‌منبع بریما در وردپرس بود و حذف کلید از فایل آن را نگه می‌داشت.
  t = await run({ brands: { kc: { name_en: 'KC', seo_desc: 'نو', country: 'فنلاند', founded_year: '2008' } } }, {}, { ...pay, _brandFields: { kc: { seo_desc: 'نو', country: 'فنلاند', founded_year: null } } });
  ok(t.writes[0]?.init.body === JSON.stringify({ acf: { name_en: 'KC', founded_year: '' } }), 'هویت برند: null مقدار قدیمی را پاک می‌کند');
  // ⚠️ ۲۲ آذر ۱۴۰۵، اشتال: name_en در ACF اجباری است. چون از پیش درست بود فرستاده نشد و وردپرس کل درخواست را با ۴۰۰ رد کرد.
  t = await run({ brands: { kc: { name_en: 'Konecranes', seo_desc: 'کهنه', country: 'فنلاند', brand_color: '#ffcc00' } } });
  ok(t.writes[0].init.body === JSON.stringify({ acf: { name_en: 'Konecranes', seo_desc: 'نو' } }), 'هویت برند: name_en (اجباری ACF) همیشه همراه می‌رود، حتی بی تغییر');
}

{
  // مدل‌های صفحه‌ی مشترک (O86): افزونه‌ی قدیمی variant_of را بی‌صدا نادیده می‌گیرد؛ پیش از هر نوشتن و هر بارگذاری باید بایستد.
  const m = { slug: 'shared', brand: 'saga', categories: ['remote-receiver'], authenticity: 'original', variants: [{ slug: 'rx-l4', label: 'L4', title: 'گیرنده L4', aka: ['ال ۴', 'L4 RX'] }, { slug: 'rx-l6b', label: 'L6B', title: 'گیرنده L6B', sku: 'L6B RX', aka: ['a', 'b'] }] };
  const kids = variantEntities(m);
  ok(kids['rx-l4']._product.variant_of === 'shared' && kids['rx-l4']._product.variant_label === 'L4', 'مدل: variant_of و variant_label');
  ok(Object.values(kids).every((k) => k._product.stock_status === 'in_stock'), 'مدل تازه «موجود» ساخته می‌شود، نه «نامشخص» (کارفرما، ۸ دی ۱۴۰۵)');
  ok(!('sku' in kids['rx-l4']._product) && kids['rx-l6b']._product.sku === 'L6B RX', 'مدل بی کد: کلید sku فرستاده نمی‌شود (کد پنل پاک نشود)');
  ok(!['blocks', 'gallery', 'specs'].some((k) => k in kids['rx-l6b'] || k in kids['rx-l6b']._product) && !('content' in kids['rx-l6b']._post), 'مدل: متن، گالری و مشخصات پنل دست نمی‌خورد');
  const pic = variantEntities({ ...m, variants: [{ ...m.variants[0], image: 'images/rx-l4.jpg' }] })['rx-l4']._product.gallery;
  ok(JSON.stringify(pic) === '[{"file":"rx-l4.jpg"}]', 'مدل با image: فقط همان عکس در گالری مدل');
  ok(Object.keys(variantEntities({ slug: 'x' })).length === 0, 'محصول معمولی مدل ندارد');
  const withKids = { ...payload, products: { ...payload.products, ...kids } };
  for (const [name, supports, apply] of [['dry-run', undefined, false], ['apply', [], true]]) {
    const s = server({ 'a.jpg': 'exists', 'b.jpg': 'missing' }, { supports });
    await rejects(publishDoc(doc, withKids, { fetch: s.fetch, base, auth: 'Basic x', read, apply }), /۳\.۴۸\.۰/, `افزونه‌ی قدیمی رد می‌شود (${name})`);
    ok(s.calls.length === 1 && JSON.parse(s.calls[0].init.body).apply === false, `هیچ نوشتن یا بارگذاری پیش از رد (${name})`);
  }
  const s = server({ 'a.jpg': 'exists', 'b.jpg': 'exists' }, { supports: ['variant_of'] });
  const r = await publishDoc(doc, withKids, { fetch: s.fetch, base, auth: 'Basic x', read, apply: true });
  ok(r.ok && Object.keys(r.sent.payload.products).join() === 'p,rx-l4,rx-l6b', 'افزونه‌ی تازه: خود صفحه نخست، سپس مدل‌ها');
  const plain = server({ 'a.jpg': 'exists', 'b.jpg': 'exists' });
  await publishDoc(doc, payload, { fetch: plain.fetch, base, auth: 'Basic x', read });
  ok(plain.calls.filter((c) => c.url.endsWith('/content/import')).length === 1, 'محصول معمولی سنجش اضافه ندارد');
}

if (failed) {
  console.error(`\n❌ ${failed} مورد ناموفق`);
  process.exit(1);
}
console.log('\n✅ همه‌ی آزمون‌های انتشار گذشت.');
