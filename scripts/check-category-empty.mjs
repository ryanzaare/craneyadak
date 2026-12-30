#!/usr/bin/env node
// روی dist: در دسته‌ی ایندکس‌پذیر، کادر «هنوز محصولی…» باید *پس از* متن باشد (چرا: src/components/CategoryEmpty.astro). دسته‌ی noindex بررسی نمی‌شود.
// ⚠️ هر صفحه حداکثر یک کادر دارد: دو کادر یعنی شرط دو جای رندر در [category].astro با هم نمی‌خواند.
// ⚠️ INDEX_EMPTY_CATEGORIES=1 دسته‌ی بی متن نهایی را هم ایندکس‌پذیر می‌کند و کادر آن عمداً بالا می‌ماند؛ آن وقت فقط شمار کادر سنجیده می‌شود.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const BOX = /<section\b[^>]*\bdata-category-empty\b/g;
const BLOCK = /<section\b[^>]*\bdata-content-block\b/;

export function problem(html, allowEmpty = false) {
  const boxes = [...html.matchAll(BOX)];
  if (boxes.length === 0) return null;
  if (boxes.length > 1) return `${boxes.length} کادر خالی در یک صفحه`;
  if (allowEmpty || /<meta[^>]+name="robots"[^>]+noindex/i.test(html)) return null;
  const block = html.search(BLOCK);
  if (block < 0) return 'دسته‌ی ایندکس‌پذیر، بی محصول و بی متن';
  return boxes[0].index < block ? 'کادر خالی بالاتر از متن آمده است' : null;
}

function selfTest() {
  const box = '<section class="a" data-category-empty>x</section>', text = '<section id="t" data-content-block class="b">متن</section>', qa = '<section id="category-qa">س</section>';
  const cases = [[text + box, false], [box + text, true], [text + box + box, true], [box, true], [box + qa, true], [text, false],
    [`<meta name="robots" content="noindex, follow">${box}${text}`, false], [box + text, false, true], [box, false, true], [box + box, true, true]];
  const bad = cases.filter(([h, want, allow]) => Boolean(problem(h, allow)) !== want);
  if (bad.length) { console.error('❌ خودآزمایی check-category-empty شکست خورد:', bad); process.exit(1); }
  console.log(`✅ خودآزمایی check-category-empty: ${cases.length} حالت`);
}

if (process.argv.includes('--self-test')) selfTest();
else {
  const root = path.resolve('dist/categories');
  if (!existsSync(root)) { console.error('❌ dist/categories نیست؛ اول build'); process.exit(1); }
  const files = readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith('index.html') && f.split(path.sep).length === 3);
  const errors = files.map((f) => [f, problem(readFileSync(path.join(root, f), 'utf8'), process.env.INDEX_EMPTY_CATEGORIES === '1')]).filter(([, e]) => e);
  const after = files.filter((f) => /data-category-empty/.test(readFileSync(path.join(root, f), 'utf8'))).length;
  if (errors.length) { errors.forEach(([f, e]) => console.error(`❌ ${f}: ${e}`)); process.exit(1); }
  console.log(`✅ کادر «هنوز محصولی…» در ${after} دسته از ${files.length} سر جای خودش است.`);
}
