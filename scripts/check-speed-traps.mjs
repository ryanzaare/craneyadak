#!/usr/bin/env node
// scripts/check-speed-traps.mjs  [dist-dir] | --self-test
// ---------------------------------------------------------------------------
// دو دامی که امتیاز زنده را انداخت ولی گیت Lighthouse روی localhost ندید (۲۳ آذر ۱۴۰۵). اجرا در postbuild.
//
// ۱) منبع خودکار از مبدأ دیگر (عکس gravatar، iframe نقشه). Lighthouse تأخیر مبدأها را با هم می‌سنجد؛ یک CDN سریع در صفحه
//    سرور خودمان را ~۲۰۰ms کند نشان می‌دهد و در ایران هم خیلی از این مبدأها بسته‌اند. پیوند (<a>) آزاد است.
// ۲) عرض با واحد ch: با رسیدن فونت عوض می‌شود و ستون متن می‌پرد. em بنویسید (۱ch ≈ ۰٫۵۶۲em در Vazirmatn).
// ---------------------------------------------------------------------------
import { readFileSync, globSync } from 'node:fs';

const OWN = /^https?:\/\/(www\.)?craneyadak\.com(\/|$)/;

export function speedTraps(html) {
  const out = [];
  for (const [tag, name] of html.matchAll(/<(img|iframe|script|source|video|audio|embed|link)\b[^>]*>/gi)) {
    if (name.toLowerCase() === 'link' && !/rel="[^"]*(stylesheet|preload|modulepreload|preconnect|icon|manifest)/i.test(tag)) continue;
    for (const [, , v] of tag.matchAll(/\s(src|srcset|href|poster)="([^"]*)"/gi)) {
      for (const part of v.split(/,\s+/)) if (/^(https?:)?\/\//i.test(part.trim()) && !OWN.test(part.trim())) out.push(`مبدأ بیرونی: <${name}> ${part.trim().slice(0, 70)}`);
    }
  }
  // ۳) preload عکسی که هیچ <img> صفحه همان srcset را ندارد: عکس دو بار دانلود می‌شود (gallery-preload.ts).
  for (const [, set] of html.matchAll(/<link\b[^>]*rel="preload"[^>]*imagesrcset="([^"]+)"/gi)) {
    if (!html.includes(` srcset="${set}"`)) out.push(`preload عکس بی <img> هم‌نشان: ${set.slice(0, 60)}`);
  }
  for (const [c] of html.matchAll(/(?:max-w|w|grid-cols)-\[[^\]"\s]*\dch\b[^\]"\s]*\]/g)) out.push(`عرض با ch: ${c}`);
  return [...new Set(out)];
}

if (process.argv.includes('--self-test')) {
  const cases = [
    ['<img src="https://secure.gravatar.com/avatar/x">', 1], ['<iframe src="https://www.google.com/maps?q=x"></iframe>', 1],
    ['<article class="max-w-[68ch]">', 1], ['<div class="lg:grid-cols-[minmax(0,70ch)_18rem]">', 1], ['<link rel="stylesheet" href="//cdn.x.com/a.css">', 1],
    ['<a href="https://www.google.com/maps">نقشه</a>', 0], ['<img src="/a.avif" srcset="/a.avif 300w, /b.avif 600w">', 0],
    ['<link rel="preload" as="image" imagesrcset="/a.avif 450w"><img srcset="/b.avif 450w">', 1],
    ['<link rel="preload" as="image" imagesrcset="/a.avif 450w"><img srcset="/a.avif 450w">', 0],
    ['<link rel="canonical" href="https://craneyadak.com/">', 0], ['<article class="max-w-[38.2em]">', 0], ['<img src="data:image/png;base64,AA">', 0],
  ];
  const bad = cases.filter(([h, n]) => speedTraps(h).length !== n);
  if (bad.length) { console.error('❌ خودآزمون دام سرعت:', bad); process.exit(1); }
  console.log(`✅ خودآزمون دام سرعت گذشت (${cases.length} ورودی، ۶ خراب).`);
} else {
  const files = globSync(`${process.argv[2] || 'dist'}/**/*.html`);
  if (!files.length) { console.error('❌ dist خالی است.'); process.exit(1); }
  const bad = files.flatMap((f) => speedTraps(readFileSync(f, 'utf8')).map((p) => `${f}: ${p}`));
  if (bad.length) { console.error(`❌ ${bad.length} دام سرعت:\n${bad.slice(0, 20).join('\n')}`); process.exit(1); }
  console.log(`✅ دام سرعت: ${files.length} صفحه، بی منبع بیرونی و بی عرض ch.`);
}
