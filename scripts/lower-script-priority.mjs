#!/usr/bin/env node
// scripts/lower-script-priority.mjs  [dist-dir] | --self-test
// ---------------------------------------------------------------------------
// `<script type="module" src="/_astro/…">` در خروجی ← `fetchpriority="low"`.
//
// ⚠️ چرا (۲۵ آذر ۱۴۰۵): دروازه‌ی Lighthouse پس از انتشار، دسته‌ی ریموت کنترل را موبایل ۰٫۹۸ داد (۳ اجرا).
// Lighthouse زمان LCP را شبیه‌سازی می‌کند (Lantern): هر درخواست با اولویت High که پیش از LCP شروع شود، در
// زنجیره‌ی LCP شمرده می‌شود. اسکریپت‌های ماژول Astro (منو، فیلتر، سبد، گالری) پیش‌فرض High می‌گیرند، در حالی که
// همه defer‌اند و هیچ‌کدام چیزی را که دیده می‌شود رسم نمی‌کنند — فقط رویداد کلیک وصل می‌کنند. با low، مرورگر
// اول HTML، فونت و عکس LCP را می‌گیرد. سنجش روی dist همان صفحه: LCP شبیه‌سازی‌شده ۲٫۳۴ به ۲٫۰۴ تا ۲٫۱۱ ثانیه
// (همراه با فونت کوچک‌تر، global.css). اثرش روی کاربر واقعی ناچیز است، چون فایل‌ها ۱ تا ۴ کیلوبایت‌اند.
//
// چرا در postbuild و نه در سورس: هر ویژگی روی `<script>` در کامپوننت Astro آن را is:inline می‌کند (بی باندل،
// بی هش، تکرار در هر صفحه). پس ویژگی پس از build روی خروجی افزوده می‌شود.
// اسکریپت‌های درون‌خطی (`<script type="module">` بی src) و JSON-LD دست‌نمی‌خورند.
// ---------------------------------------------------------------------------
import { readFileSync, writeFileSync, globSync, existsSync } from 'node:fs';

const TAG = /<script type="module" src="(\/_astro\/[^"]+)">/g;

export function lowerScriptPriority(html) {
  let changed = 0;
  const out = html.replace(TAG, (_m, src) => {
    changed++;
    return `<script type="module" fetchpriority="low" src="${src}">`;
  });
  return { html: out, changed };
}

if (process.argv[2] === '--self-test') {
  // ورودی خراب و مرزی: باید فقط ماژول‌های باندل‌شده‌ی /_astro/ عوض شوند.
  const cases = [
    ['<script type="module" src="/_astro/a.js"></script>', '<script type="module" fetchpriority="low" src="/_astro/a.js"></script>', 1],
    ['<script type="module">x()</script>', '<script type="module">x()</script>', 0],
    ['<script type="application/ld+json">{}</script>', '<script type="application/ld+json">{}</script>', 0],
    ['<script type="module" src="https://cdn.example/a.js"></script>', '<script type="module" src="https://cdn.example/a.js"></script>', 0],
    ['<script type="module" fetchpriority="low" src="/_astro/a.js"></script>', '<script type="module" fetchpriority="low" src="/_astro/a.js"></script>', 0],
  ];
  let bad = 0;
  for (const [input, want, n] of cases) {
    const { html, changed } = lowerScriptPriority(input);
    if (html !== want || changed !== n) {
      console.error(`❌ ${input}\n   ← ${html} (${changed})`);
      bad++;
    }
  }
  if (bad) process.exit(1);
  console.log(`✅ lower-script-priority: ${cases.length} آزمون (با ورودی خراب) گذشت.`);
  process.exit(0);
}

const dist = process.argv[2] || 'dist';
if (!existsSync(dist)) {
  console.error(`❌ پوشه‌ی ${dist} نیست — پس از build اجرا شود.`);
  process.exit(1);
}
let files = 0;
let tags = 0;
for (const f of globSync(`${dist}/**/*.html`)) {
  const { html, changed } = lowerScriptPriority(readFileSync(f, 'utf8'));
  if (changed) {
    writeFileSync(f, html);
    files++;
    tags += changed;
  }
}
// ⚠️ صفر یعنی Astro شکل تگ را عوض کرده و این گام بی‌صدا کور شده است — build بشکند، نه سبز دروغین.
if (!tags) {
  console.error('❌ هیچ <script type="module" src="/_astro/…"> پیدا نشد — شکل خروجی Astro عوض شده؛ الگوی TAG را به‌روز کن.');
  process.exit(1);
}
console.log(`✅ ${tags} اسکریپت ماژول در ${files} صفحه fetchpriority="low" گرفت.`);
