// scripts/content/catalog.test.mjs — بخشی از npm run test:content
// fetch ساختگی؛ هر قاعده روی ورودی و پاسخ خراب هم آزموده می‌شود (قاعده‌ی ۶).
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { compileContent } from './compile.mjs';
import { lintDoc } from './lint.mjs';
import { publishCatalog } from './catalog.mjs';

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

const dir = mkdtempSync(path.join(os.tmpdir(), 'cy-catalog-'));
writeFileSync(path.join(dir, 'good.pdf'), '%PDF-1.4 x');
writeFileSync(path.join(dir, 'fake.pdf'), '<!doctype html>404');
const SRC = `---
kind: catalog
slug: l-manual
title: دفترچه‌ی راهنما
file: good.pdf
docType: manual
language: en
brand: saga
products: [a, b]
---
`;
const file = path.join(dir, 'index.md');
const make = (...patch) => compileContent(patch.length ? SRC.replace(...patch) : SRC, { file });
// PDF از سایت سازنده (fileUrl): مخزن عمومی است و فایل در آن نمی‌نشیند.
const PDF = Buffer.from('%PDF-1.4 vendor');
const SHA = createHash('sha256').update(PDF).digest('hex');
const REMOTE = ['file: good.pdf\n', `file: vendor.pdf\nfileUrl: https://maker.test/x.pdf\nsha256: ${SHA}\n`];
const registry = [{ kind: 'product', slug: 'a', file: 'a.md' }, { kind: 'product', slug: 'b', file: 'b.md' }];
const rules = (doc, reg = registry) => lintDoc(doc, { registry: reg }).filter((i) => i.level === 'error').map((i) => i.rule);

console.log('── کاتالوگ: lint');
ok(rules(make()).length === 0, 'فایل سالم = بی خطا (قاعده‌های صفحه رویش اجرا نمی‌شود)');
ok(rules(make('good.pdf', 'fake.pdf')).includes('catalog'), 'HTML با پسوند pdf = خطا');
ok(rules(make('good.pdf', 'none.pdf')).includes('asset-missing'), 'PDF ناموجود = خطا');
ok(rules(make('docType: manual', 'docType: brochure')).includes('catalog'), 'docType ناشناخته = خطا');
ok(rules(make('products: [a, b]\n', '')).length === 0, 'بی محصول ولی با برند = سالم (کاتالوگ برند، مثل اشتال)');
ok(rules(make('brand: saga\n', '')).includes('catalog'), 'بی برند و بی سازنده = خطا');
ok(rules(make('brand: saga\n', 'maker: SEW-EURODRIVE\n')).length === 0, 'سازنده‌ی بیرون از برندها با maker = سالم');
ok(rules(make('brand: saga\n', 'brand: saga\nmaker: SEW-EURODRIVE\n')).includes('catalog'), 'برند و maker با هم = خطا');
ok(rules(compileContent(`${SRC}متن\n`, { file })).includes('catalog'), 'متن در فایل کاتالوگ = خطا (هیچ‌جا دیده نمی‌شود)');

ok(rules(make(...REMOTE)).length === 0, 'fileUrl با sha256 = سالم، بی PDF در مخزن');
ok(rules(make(REMOTE[0], REMOTE[1].replace(/sha256.*\n/, ''))).includes('catalog'), 'fileUrl بی sha256 = خطا');
ok(rules(make(REMOTE[0], REMOTE[1].replace('https:', 'http:'))).includes('catalog'), 'fileUrl بی https = خطا');
ok(rules(make(REMOTE[0], REMOTE[1].replace('file: vendor.pdf\n', ''))).includes('catalog'), 'fileUrl بی نام فایل = خطا');

console.log('── هر محصول کاتالوگ دارد یا دلیل نبودنش');
{
  const product = (extra = '') => compileContent(`---\nkind: product\nslug: p\ntitle: ت\n${extra}---\nمتن\n`, { file: 'p.md' });
  const cat = { kind: 'catalog', slug: 'c', file: 'c.md' };
  const has = (doc, reg) => lintDoc(doc, { registry: reg }).some((i) => i.level === 'error' && i.rule === 'catalog');
  ok(has(product(), [{ ...cat, products: ['x'] }]), 'محصول بی کاتالوگ = خطا (همان وضع L6B و L8B)');
  ok(!has(product(), [{ ...cat, products: ['p'] }]), 'محصول در فهرست یک کاتالوگ = سالم');
  ok(has(product('noCatalog: ندارد\n'), []), 'دلیل یک‌کلمه‌ای = خطا');
  ok(!has(product('noCatalog: سازنده برای این قطعه سندی منتشر نکرده است\n'), []), 'دلیل روشن = سالم');
}

console.log('── کاتالوگ: انتشار');
/** سرور ساختگی؛ dropAcf = وردپرس کلید را نادیده می‌گیرد و باز ۲۰۰ می‌دهد. */
function server({ products = { a: 11, b: 12 }, existing = null, media = 'missing', dropAcf = [], slugBack, vendor = PDF, vendorStatus = 200 } = {}) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url, method: init.method ?? 'GET', body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body, headers: init.headers });
    const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
    if (url.startsWith('https://maker.test/')) return { ok: vendorStatus < 400, status: vendorStatus, arrayBuffer: async () => vendor };
    const slugs = /[?&]slug=([^&]+)/.exec(url)?.[1].split(',') ?? [];
    if (url.includes('/wp/v2/brand?')) return reply(200, slugs.includes('saga') ? [{ id: 71, slug: 'saga' }] : []);
    if (url.includes('/wp/v2/product?')) return reply(200, slugs.filter((s) => products[s]).map((s) => ({ id: products[s], slug: s })));
    if (url.includes('/wp/v2/cyh_catalog?')) return reply(200, existing ? [existing] : []);
    if (url.endsWith('/content/media')) return reply(200, { files: JSON.parse(init.body).files.map((x) => ({ name: x.name, status: media, id: media === 'missing' ? null : 900 })) });
    if (url.endsWith('/wp/v2/media')) return reply(201, { id: 901 });
    if (url.endsWith('/content/media-meta')) return reply(200, {});
    if (/\/wp\/v2\/cyh_catalog(\/\d+)?$/.test(url)) {
      const b = JSON.parse(init.body);
      // همان رفتار ACF زنده: acf بی فیلد اجباری = ۴۰۰، حتی هنگام به‌روزرسانی.
      if (['file', 'doc_type', 'language'].some((k) => b.acf?.[k] === undefined)) return reply(400, { message: 'پارامتر(های) نامعتبر: acf' });
      if (Array.isArray(b.acf.products) && !b.acf.products.length) return reply(400, { message: 'acf[products] باید حاوی حداقل 1 مورد باشد.' });
      return reply(200, { id: 5, slug: slugBack ?? b.slug ?? existing?.slug, acf: Object.fromEntries(Object.entries({ ...existing?.acf, ...b.acf }).filter(([k]) => !dropAcf.includes(k))) });
    }
    return reply(404, {});
  };
  return { fetch, calls, writes: () => calls.filter((c) => c.method === 'POST' && !c.url.endsWith('/content/media')) };
}
const run = async (srv, opt = {}, doc = make()) => {
  const s = server(srv);
  const r = await publishCatalog(doc, { fetch: s.fetch, base: 'https://wp/wp-json', auth: 'Basic x', create: true, apply: true, ...opt });
  return { r, s, entry: s.calls.find((c) => c.method === 'POST' && /cyh_catalog/.test(c.url)) };
};
{
  let t = await run({}, { apply: false });
  ok(t.r.ok && t.s.writes().length === 0, 'dry-run هیچ نوشتنی ندارد');
  t = await run({});
  ok(JSON.stringify(t.entry.body) === JSON.stringify({ title: 'دفترچه‌ی راهنما', slug: 'l-manual', status: 'publish', acf: { file: 901, doc_type: 'manual', language: 'en', brand: [71], products: [11, 12] } }), 'ساختن: PDF بارگذاری و همه‌ی فیلدها با شناسه نوشته می‌شود');
  ok(t.s.calls.find((c) => c.url.endsWith('/wp/v2/media')).headers['content-type'] === 'application/pdf', 'PDF با نوع application/pdf بارگذاری می‌شود');
  t = await run({}, { create: false });
  ok(!t.r.ok && t.s.writes().length === 0, 'ناموجود بی --create = ساخته نمی‌شود');

  const existing = { id: 5, slug: 'l-manual', acf: { file: 900, doc_type: 'manual', language: 'en', brand: [71], products: [99, 11] } };
  t = await run({ existing, media: 'exists' });
  ok(JSON.stringify(t.entry.body) === JSON.stringify({ acf: { file: 900, doc_type: 'manual', language: 'en', brand: [71], products: [99, 11, 12] } }), 'موجود: محصول تازه اضافه می‌شود، پیوند پنل (۹۹) پاک نمی‌شود و فیلدهای اجباری همراه‌اند');
  t = await run({ existing: { ...existing, acf: { ...existing.acf, products: [12, 11] } }, media: 'exists' });
  ok(t.r.written === 0 && !t.entry, 'بی تغییر = هیچ نوشتنی');
  t = await run({}, {}, make('products: [a, b]\n', ''));
  ok(t.r.ok && !('products' in t.entry.body.acf) && !t.s.calls.some((c) => c.url.includes('/wp/v2/product?')), 'بی محصول: ساخته می‌شود و ?slug= خالی هرگز پرسیده نمی‌شود');
  const noFile = make('file: good.pdf\n', '');
  t = await run({ existing }, {}, noFile);
  ok(t.entry.body.acf.file === 900 && JSON.stringify(t.entry.body.acf.products) === '[99,11,12]' && !t.s.calls.some((c) => c.url.endsWith('/wp/v2/media')), 'کاتالوگ ساخته‌ی پنل (بی PDF در مخزن): فایلش همان می‌ماند');
  await rejects(run({}, {}, noFile), /PDF هم در مخزن ندارد/, 'ناموجود و بی PDF = خطا');
  await rejects(run({ products: { a: 11 } }), /در وردپرس نیستند: b/, 'apply با محصول ناموجود = خطا، نه پیوند ناقص');
  t = await run({ products: { a: 11 } }, { apply: false });
  ok(t.r.ok, 'dry-run با محصولی که همین push می‌سازد = سالم');
  const sew = make('brand: saga\n', 'maker: SEW-EURODRIVE\n');
  t = await run({}, {}, sew);
  ok(t.r.ok && t.entry.body.acf.maker === 'SEW-EURODRIVE' && !('brand' in t.entry.body.acf) && !t.s.calls.some((c) => c.url.includes('/wp/v2/brand?')), 'سازنده‌ی بیرون از برندها: نام نوشته می‌شود و هیچ برندی پرسیده یا فرستاده نمی‌شود');
  await rejects(run({ dropAcf: ['maker'] }, {}, sew), /نوشته نشد: maker/, 'افزونه‌ی قدیمی maker را نادیده می‌گیرد = خطا، نه سبز');
  await rejects(run({ dropAcf: ['products'] }), /نوشته نشد: products/, 'وردپرس فیلد را بی‌صدا نادیده گرفت = خطا، نه سبز');
  await rejects(run({ slugBack: 'l-manual-2' }), /l-manual-2/, 'وردپرس نشانی را عوض کرد = خطا');
  await rejects(run({ media: 'conflict' }), /محتوای دیگر/, 'PDF هم‌نام با محتوای دیگر = توقف');
  await rejects(run({ media: 'odd' }), /پاسخ ناشناخته/, 'وضعیت ناشناخته‌ی فایل = توقف');
  await rejects(run({}, {}, make('brand: saga', 'brand: zaga')), /برند «zaga»/, 'برند ناموجود = خطا');
}
{
  const doc = make(...REMOTE);
  const put = (s) => s.calls.find((c) => c.url.endsWith('/wp/v2/media'));
  const asked = (s) => s.calls.some((c) => c.url.startsWith('https://maker.test/'));
  let t = await run({}, {}, doc);
  ok(t.r.ok && put(t.s).body.equals(PDF) && t.entry.body.acf.file === 901, 'fileUrl: از سازنده گرفته و همان بایت‌ها در وردپرس بارگذاری می‌شود');
  t = await run({}, { apply: false }, doc);
  ok(t.r.ok && !asked(t.s) && t.s.writes().length === 0, 'fileUrl در dry-run: نه دریافت، نه نوشتن');
  t = await run({ media: 'exists' }, {}, doc);
  ok(t.r.ok && !asked(t.s) && !put(t.s), 'fileUrl: فایلی که در وردپرس هست دوباره گرفته نمی‌شود');
  for (const [srv, re, msg] of [
    [{ vendor: Buffer.from('%PDF-1.7 other') }, /فرق دارد/, 'سازنده فایل را عوض کرده = توقف'],
    [{ vendor: Buffer.from('<!doctype html>') }, /فرق دارد/, 'صفحه‌ی خطا با کد ۲۰۰ = توقف'],
    [{ vendorStatus: 403 }, /HTTP 403/, 'سازنده جواب نداد = توقف'],
  ]) {
    const s = server(srv);
    await rejects(publishCatalog(doc, { fetch: s.fetch, base: 'https://wp/wp-json', auth: 'Basic x', create: true, apply: true }), re, msg);
    ok(s.writes().length === 0, `${msg}: هیچ چیزی در وردپرس نوشته نشد`);
  }
}
rmSync(dir, { recursive: true, force: true });

if (failed) {
  console.error(`\n❌ ${failed} مورد ناموفق`);
  process.exit(1);
}
console.log('\n✅ همه‌ی آزمون‌های کاتالوگ گذشت.');
