#!/usr/bin/env node
// scripts/trim-unused-css.mjs  [dist-dir] | --self-test
// ---------------------------------------------------------------------------
// از <style> درون‌خطی هر صفحه، قاعده‌هایی را که کلاسشان در آن صفحه و در هیچ اسکریپت سایت نیست برمی‌دارد. اجرا در postbuild.
//
// ⚠️ چرا (۸ دی ۱۴۰۵، backlog O23): Tailwind یک CSS برای همه‌ی سایت می‌سازد (~۹۶KB) و inlineStylesheets: 'always' همه‌اش را در
// هر صفحه می‌گذارد. LCP موبایل با حجم HTML پله‌ای (۱۵۰ms) عوض می‌شود و بالابر سیم‌بکسلی به همین علت ۹۸ بود.
//
// قاعده‌ی ایمنی: شک یعنی نگه‌داشتن.
//  - کلاسی که اسکریپت می‌افزاید (منوی باز، پیام خطای فرم، زوم گالری) در HTML نیست؛ پس متن همه‌ی JSهای dist هم خوانده می‌شود.
//    ⚠️ نام کلاس در سورس باید کامل نوشته شود؛ `'text-' + color` این‌جا دیده نمی‌شود (Tailwind هم آن را نمی‌بیند).
//  - فقط کلاس سنجیده می‌شود. انتخابگر بی کلاس، [data-*]، و محتوای :not() / :is() / :where() / :has() همیشه می‌ماند.
//  - @layer خالی می‌ماند تا ترتیب لایه‌ها عوض نشود؛ @keyframes، @font-face و @property دست‌نخورده‌اند.
// ---------------------------------------------------------------------------
import { readFileSync, writeFileSync, globSync, existsSync } from 'node:fs';

const WORD = /[A-Za-z0-9_-]/;

/** آیا name در text هست، و بخشی از واژه‌ی بلندتر نیست؟ (p-4 داخل gap-4 حساب نمی‌شود، داخل md:p-4 می‌شود: نگه‌داشتن اضافه بی‌خطر است) */
export function hasWord(text, name) {
  for (let i = text.indexOf(name); i !== -1; i = text.indexOf(name, i + 1)) {
    if (!(i > 0 && WORD.test(text[i - 1]) && WORD.test(name[0])) && !(WORD.test(text[i + name.length] ?? '') && WORD.test(name.at(-1)))) return true;
  }
  return false;
}

/** پایان رشته یا کامنت یا گریز که در i شروع شده؛ وگرنه خود i. */
function skip(css, i) {
  const c = css[i];
  if (c === '\\') return i + 1;
  if (c === '/' && css[i + 1] === '*') { const e = css.indexOf('*/', i + 2); return e < 0 ? css.length : e + 1; }
  if (c === '"' || c === "'") { let j = i + 1; while (j < css.length && css[j] !== c) j += css[j] === '\\' ? 2 : 1; return j; }
  return i;
}

/** کلاس‌های لازم یک انتخابگر، بی گریز؛ محتوای پرانتز نادیده گرفته می‌شود. */
export function classesOf(sel) {
  const out = [];
  let depth = 0;
  for (let i = 0; i < sel.length; i++) {
    const c = sel[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === '.' && depth === 0) {
      let name = '';
      for (i++; i < sel.length; i++) {
        if (sel[i] === '\\') {
          const hex = /^[0-9a-f]{1,6}/i.exec(sel.slice(i + 1));
          if (hex) { name += String.fromCodePoint(parseInt(hex[0], 16)); i += hex[0].length; if (/\s/.test(sel[i + 1] ?? '')) i++; }
          else name += sel[++i];
        } else if (WORD.test(sel[i]) || sel.charCodeAt(i) > 127) name += sel[i];
        else break;
      }
      i--;
      out.push(name);
    } else i = skip(sel, i);
  }
  return out;
}

function splitList(sel) {
  const out = [];
  let depth = 0, from = 0;
  for (let i = 0; i < sel.length; i++) {
    if ('(['.includes(sel[i])) depth++;
    else if (')]'.includes(sel[i])) depth--;
    else if (sel[i] === ',' && !depth) { out.push(sel.slice(from, i)); from = i + 1; }
    else i = skip(sel, i);
  }
  return [...out, sel.slice(from)];
}

export function trimCss(css, used) {
  let out = '', from = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === ';') { out += css.slice(from, i + 1); from = i + 1; continue; }
    if (css[i] !== '{') { i = skip(css, i); continue; }
    let depth = 1, j = i + 1;
    for (; j < css.length; j++) { if (css[j] === '{') depth++; else if (css[j] === '}') { if (!--depth) break; } else j = skip(css, j); }
    if (depth) throw new Error('آکولاد CSS بسته نشد');
    const head = css.slice(from, i), body = css.slice(i + 1, j), at = head.trimStart();
    if (/^@(media|supports|layer|container)\b/.test(at)) {
      const inner = trimCss(body, used);
      if (inner.trim() || at.startsWith('@layer')) out += `${head}{${inner}}`;
    } else if (at.startsWith('@')) out += `${head}{${body}}`;
    else {
      const keep = splitList(head).filter((s) => classesOf(s).every(used));
      if (keep.length) out += `${keep.join(',')}{${body}}`;
    }
    from = j + 1;
    i = j;
  }
  return out + css.slice(from);
}

const decode = (s) => s.replace(/&(?:#38|amp);/g, '&').replace(/&(?:#62|gt);/g, '>').replace(/&(?:#60|lt);/g, '<').replace(/&(?:#39|apos);/g, "'").replace(/&(?:#34|quot);/g, '"');
// `"card\nbg-red-50"` در JS: حرف n گریز به نام کلاس نمی‌چسبد.
const plainJs = (code) => code.replace(/\\[nrt]/g, ' ');
/** نشانی اسکریپت‌های خودی صفحه، بی «?v=…». */
export const localScripts = (html) => [...html.matchAll(/<script\b[^>]*\ssrc="(\/(?!\/)[^"?#]+)/g)].map((m) => m[1]);
const STYLE = /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/g;

/** inScripts(name): آیا کلاس در اسکریپت‌های سایت هست؟ */
export function trimPage(html, inScripts) {
  const text = decode(html.replace(STYLE, ' '));
  const memo = new Map();
  const used = (n) => { if (!memo.has(n)) memo.set(n, inScripts(n) || hasWord(text, n)); return memo.get(n); };
  return html.replace(STYLE, (_m, a, css, z) => a + trimCss(css, used) + z);
}

if (process.argv[2] === '--self-test') {
  const js = (n) => hasWord('m.classList.add("open-by-js")', n);
  const page = (css, body) => trimPage(`<style>${css}</style>${body}`, js).match(/<style>([\s\S]*?)<\/style>/)[1];
  const cases = [
    ['.a{x:1}.b{x:2}', '<p class="a">', '.a{x:1}'],
    ['.open-by-js{x:1}', '<p>', '.open-by-js{x:1}'],
    ['.p-4{x:1}', '<p class="gap-4">', ''],
    ['.a,.b,h2{x:1}', '<p class="b">', '.b,h2{x:1}'],
    ['.a .b{x:1}', '<p class="a">', ''],
    ['.md\\:p-4{x:1}.w-1\\/2{x:2}.\\32 xl{x:3}', '<p class="md:p-4 w-1/2 2xl">', '.md\\:p-4{x:1}.w-1\\/2{x:2}.\\32 xl{x:3}'],
    ['.\\[\\&\\>p\\]\\:mt-2>p{x:1}', '<p class="[&#38;&gt;p]:mt-2">', '.\\[\\&\\>p\\]\\:mt-2>p{x:1}'],
    ['.\\[\\&\\>p\\]\\:mt-2>p{x:1}', '<p class="mt-2">', ''],
    ['@media (width>=48rem){.b{x:1}}@layer u{.b{x:1}}', '<p>', '@layer u{}'],
    ['p:not(.b){x:1}:is(.b,.c) p{x:2}[data-x=".b"]{x:3}', '<p>', 'p:not(.b){x:1}:is(.b,.c) p{x:2}[data-x=".b"]{x:3}'],
    ['@layer a,b;@font-face{src:url("x{.woff2")}@keyframes b{to{x:1}}.b{x:1}', '<p>', '@layer a,b;@font-face{src:url("x{.woff2")}@keyframes b{to{x:1}}'],
    ['.a:before{content:"}.b{"}.b{x:1}', '<p class="a">', '.a:before{content:"}.b{"}'],
    ['.a{x:1;&:hover{x:2}.b{x:3}}', '<p class="a">', '.a{x:1;&:hover{x:2}.b{x:3}}'],
  ];
  let bad = 0;
  for (const [css, body, want] of cases) { const got = page(css, body); if (got !== want) { console.error(`❌ ${css}\n   خواسته ${want}\n   شد      ${got}`); bad++; } }
  if (!hasWord(plainJs('"card\\nbg-red-50"'), 'bg-red-50')) { console.error('❌ کلاس پس از \\n در JS دیده نشد'); bad++; }
  if (localScripts('<script type="module" src="/_astro/a.js"></script><script src="/s/b.js?v=1"></script><script src="//x.com/c.js"></script><script>1</script>').join() !== '/_astro/a.js,/s/b.js') { console.error('❌ فهرست اسکریپت‌های صفحه غلط است'); bad++; }
  let threw = false;
  try { trimCss('.a{x:1', () => true); } catch { threw = true; }
  if (!threw) { console.error('❌ CSS ناقص باید خطا بدهد'); bad++; }
  if (bad) process.exit(1);
  console.log(`✅ خودآزمون هرس CSS گذشت (${cases.length + 3} ورودی).`);
} else {
  const dist = process.argv[2] || 'dist';
  const pages = existsSync(dist) ? globSync(`${dist}/**/*.html`) : [];
  const scripts = existsSync(dist) ? globSync(`${dist}/{_astro,scripts}/**/*.js`) : [];
  // ⚠️ بی اسکریپت، کلاس‌های منو و فرم «بی‌کاربرد» دیده و حذف می‌شوند: build بشکند، نه سایت.
  if (!pages.length || !scripts.length) { console.error(`❌ ${pages.length} صفحه و ${scripts.length} اسکریپت در ${dist}: هرس CSS بی آن‌ها امن نیست.`); process.exit(1); }
  // ⚠️ همین شرط برای هر پوشه: اگر نام `_astro` عوض شود، اسکریپت‌های `scripts/` شمارش بالا را سبز نگه می‌دارند و کلاس‌های منو می‌روند.
  const seen = new Set(scripts.map((f) => f.slice(dist.replace(/\/$/, '').length).replaceAll('\\', '/')));
  const unseen = [...new Set(pages.flatMap((f) => localScripts(readFileSync(f, 'utf8'))))].filter((src) => !seen.has(src));
  if (unseen.length) { console.error(`❌ اسکریپت صفحه خوانده نشد، هرس CSS امن نیست: ${unseen.slice(0, 5).join('، ')}`); process.exit(1); }
  const code = plainJs(scripts.map((f) => readFileSync(f, 'utf8')).join('\n'));
  const memo = new Map();
  const inScripts = (n) => { if (!memo.has(n)) memo.set(n, hasWord(code, n)); return memo.get(n); };
  let before = 0, after = 0;
  for (const f of pages) {
    const html = readFileSync(f, 'utf8');
    const out = trimPage(html, inScripts);
    before += html.length; after += out.length;
    if (out !== html) writeFileSync(f, out);
  }
  if (after === before) { console.error('❌ هیچ قاعده‌ای هرس نشد: شکل <style> در خروجی عوض شده؟'); process.exit(1); }
  console.log(`✅ هرس CSS: ${pages.length} صفحه، میانگین ${((before - after) / pages.length / 1024).toFixed(1)}KiB کمتر (خام).`);
}
