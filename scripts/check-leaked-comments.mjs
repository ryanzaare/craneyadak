#!/usr/bin/env node
// scripts/check-leaked-comments.mjs  [dist-dir] | --self-test
// ---------------------------------------------------------------------------
// کامنت JS که در JSX/Astro بی آکولاد نوشته شود (`/* … */` مستقیم داخل <>…</>) متن صفحه می‌شود. ۲۴ آذر ۱۴۰۵ روی
// سایت زنده: نوار پایین موبایل L12 یک کامنت فنی سه‌خطی را به خریدار نشان می‌داد و هیچ بررسی‌ای آن را ندید. درست:
// {/* … */}. این بررسی متن دیدنی (بیرون از script، style و ویژگی‌ها) را برای «/*» یا «*/» می‌گردد.
// ---------------------------------------------------------------------------
import { readFileSync, globSync } from 'node:fs';

export function leakedComments(html) {
  const text = html
    .replace(/<(script|style|template|textarea|pre|code)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]*>/g, '\n');
  return text.split('\n').map((l) => l.trim()).filter((l) => /\/\*|\*\//.test(l)).map((l) => l.slice(0, 80));
}

if (process.argv.includes('--self-test')) {
  const cases = [
    ['<div>/* ⚠️ note */<button>x</button></div>', 1], ['<span>متن */</span>', 1],
    ['<script>/* ok */</script><style>/* ok */</style>', 0], ['<a title="/* attr */">x</a>', 0], ['<p>۱/۲ و ۳*۴</p>', 0],
  ];
  const bad = cases.filter(([h, n]) => leakedComments(h).length !== n);
  if (bad.length) { console.error('❌ خودآزمون کامنت نشت‌کرده:', bad); process.exit(1); }
  console.log(`✅ خودآزمون کامنت نشت‌کرده گذشت (${cases.length} ورودی، ۲ خراب).`);
} else {
  const files = globSync(`${process.argv[2] || 'dist'}/**/*.html`);
  if (!files.length) { console.error('❌ dist خالی است.'); process.exit(1); }
  const bad = files.flatMap((f) => leakedComments(readFileSync(f, 'utf8')).map((l) => `${f}: ${l}`));
  if (bad.length) { console.error(`❌ ${bad.length} کامنت کد به‌صورت متن دیدنی:\n${bad.slice(0, 20).join('\n')}`); process.exit(1); }
  console.log(`✅ کامنت نشت‌کرده: ${files.length} صفحه، هیچ «/*» در متن دیدنی.`);
}
