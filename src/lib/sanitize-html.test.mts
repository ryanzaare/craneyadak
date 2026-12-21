// آزمون پالایش HTML وردپرس (O34) — npm run test:sanitize
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { sanitizeHtml, safeJsonLd } from './sanitize-html.ts';
import { optimizeProseImages } from './prose-html.ts';

// ── ورودی خراب: هیچ‌کدام نباید زنده بماند ─────────────────────────────────
const attacks = [
  '<script>steal()</script>',
  '<scr<script>ipt>steal()</script>',
  '<img src=x onerror="steal()">',
  '<IMG SRC="x" OnError=steal()>',
  '<a href="javascript:steal()">x</a>',
  '<a href="java&#x09;script:steal()">x</a>',
  '<a href="  JaVaScRiPt:steal()">x</a>',
  '<a href="data:text/html,<script>steal()</script>">x</a>',
  '<iframe src="https://evil.example/"></iframe>',
  '<iframe src="https://aparat.com.evil.example/v/abc"></iframe>',
  '<iframe srcdoc="<script>steal()</script>"></iframe>',
  '<svg><script>steal()</script></svg>',
  '<svg onload=steal()>',
  '<math><mtext><table><mglyph><style><img src=x onerror=steal()>',
  '<form action="https://evil.example"><input name="password"></form>',
  '<object data="x.swf"></object><embed src="x.swf">',
  '<meta http-equiv="refresh" content="0;url=https://evil.example">',
  '<base href="https://evil.example/">',
  '<div style="position:fixed;inset:0;background:url(https://evil.example)">x</div>',
  '<noscript><p title="</noscript><img src=x onerror=steal()>">',
  '<img srcset="javascript:steal() 1x" src="/a.png">',
];
const bad = /<script|<svg|<math|<object|<embed|<form|<input|<meta|<base|<style|\son\w+=|javascript:|srcdoc|position:|evil\.example/i;
for (const attack of attacks) {
  const out = sanitizeHtml(attack);
  // متنِ صفت‌ها escape می‌شود؛ فقط خود تگ‌ها سنجیده می‌شوند.
  const tags = (out.match(/<[^>]*>/g) ?? []).join('').replace(/\stitle="[^"]*"/g, '');
  assert.ok(!bad.test(tags), `رد نشد: ${attack} ← ${out}`);
}

// ── محتوای سالم باید بماند ────────────────────────────────────────────────
const good =
  '<h2 id="wear">عنوان</h2><p style="text-align:center">متن <strong>پررنگ</strong> <a href="/categories/x/">لینک</a> ' +
  '<a href="tel:+982100000000">تلفن</a></p><figure class="wp-block-image"><img src="https://admin.craneyadak.com/a.jpg" alt="قطعه" width="800" height="600">' +
  '<figcaption>زیرنویس</figcaption></figure><table><tbody><tr><th scope="row">a</th><td colspan="2">b</td></tr></tbody></table>';
assert.equal(sanitizeHtml(good), good);
const cell = '<table><tbody><tr><td data-label="وزن">۲</td></tr></tbody></table>';
assert.equal(sanitizeHtml(cell), cell);
assert.match(sanitizeHtml('<iframe src="https://www.aparat.com/video/video/embed/videohash/abc12/vt/frame"></iframe>'), /<iframe src=/);
assert.equal(sanitizeHtml('<!-- wp:paragraph --><p>a</p><!-- /wp:paragraph -->'), '<p>a</p>');
assert.equal(sanitizeHtml('<font color="red">متن</font>'), 'متن');
assert.equal(sanitizeHtml('<a href="https://x.example" target="_blank">x</a>'), '<a href="https://x.example" target="_blank" rel="noopener">x</a>');
assert.equal(sanitizeHtml(''), '');
assert.equal(sanitizeHtml('<img alt="a &gt; b" src="/a.png">'), '<img alt="a &gt; b" src="/a.png">');

// ── تصویر داخل متن چند عرض می‌گیرد (O19) ───────────────────────────────────
const fake = async (o: Record<string, unknown>) => {
  assert.ok(Array.isArray(o.widths));
  return { src: '/_astro/a.avif', attributes: { width: 1600, height: 900 }, srcSet: { attribute: '/_astro/s.avif 480w, /_astro/a.avif 1600w' } };
};
const wide = (await optimizeProseImages('<img src="https://admin.craneyadak.com/a.jpg" srcset="old 1w" sizes="1px" alt="x">', fake)).html;
assert.match(wide, /srcset="\/_astro\/s\.avif 480w, \/_astro\/a\.avif 1600w" sizes="\(min-width: 768px\) 768px/);
assert.ok(!wide.includes('old 1w'));
assert.match((await optimizeProseImages('<img src="https://admin.craneyadak.com/a.jpg" width="300" height="200">', fake)).html, /sizes="\(min-width: 300px\) 300px/);

// ── JSON-LD ───────────────────────────────────────────────────────────────
const ld = safeJsonLd({ a: '</script><script>steal()</script>' });
assert.ok(!ld.includes('<'));
assert.equal(JSON.parse(ld).a, '</script><script>steal()</script>');

// ── هر set:html تازه باید آگاهانه اینجا ثبت شود ───────────────────────────
// مقدارِ ثبت‌شده یا ثابتِ خود کد است، یا JSON-LD امن، یا از sanitizeHtml گذشته، یا مثل faqAnswerHtml اول کل متن را escape می‌کند.
const SINKS: Record<string, string[]> = {
  'components/Baskets.astro': ["head('cart', 'سبد خرید')", "head('quote', 'سبد استعلام')"],
  'components/CategoryFilterBar.astro': ['chev'],
  'components/ContentBlocks.astro': ['safeJsonLd(faqJsonLd)', 'safeJsonLd(v)', 'bodies[i]', 'asides[i]', 'faqAnswerHtml(f.answer)'],
  'components/Questions.astro': ['q.answerHtml'],
  'layouts/Layout.astro': ['safeJsonLd(jsonLdOut)'],
  'pages/index.astro': ['faq.a'],
  'pages/products/[slug].astro': ['bodyHtml'],
  'pages/blog/[slug].astro': ['toc.html'],
  'pages/legal/[slug].astro': ['page.bodyHtml'],
  // متن برگه‌های وردپرس؛ در src/lib/site-pages.ts از sanitizeHtml گذشته است.
  'pages/about.astro': ["page?.bodyHtml ?? ''"],
  'pages/categories/index.astro': ['sitePage.bodyHtml'],
  'pages/brands/index.astro': ['sitePage.bodyHtml'],
};
const root = new URL('../', import.meta.url).pathname;
const decoded = decodeURIComponent(root);
for (const file of readdirSync(decoded, { recursive: true }) as string[]) {
  if (!file.endsWith('.astro') || !statSync(decoded + file).isFile()) continue;
  for (const m of readFileSync(decoded + file, 'utf8').matchAll(/set:html=\{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
    assert.ok(SINKS[file]?.includes(m[1]!), `set:html ثبت‌نشده: ${file} → ${m[1]}`);
  }
}

console.log(`✓ sanitize-html: ${attacks.length} ورودی خراب رد شد، محتوای سالم ماند.`);
