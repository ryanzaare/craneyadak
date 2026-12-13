// src/lib/shelves.test.mts — npm run test:shelves
// ورودی خراب عمداً هست (قاعده‌ی ۶): داده‌ی ۲۲ آذر ۱۴۰۵ که ترتیب «تازه‌ترین» را خراب کرد.
import { newestFirst, without } from './shelves.ts';

let failed = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
  if (!ok) failed++;
};
const p = (slug: string, wpId: number | null, modified: string | null = null) => ({ slug, wpId, modified });

console.log('── تازه‌ترین');
// L10 قدیمی‌تر است ولی قیمتش آخر از همه وارد شد.
const items = [p('l10', 433, '2026-12-13T14:51:44'), p('l6b', 551, '2026-12-13T14:45:14'), p('l6b-tx', 558, '2026-12-13T14:44:20'), p('l12', 58, '2026-12-09T20:34:57')];
eq('ویرایش قیمت کالای قدیمی را «تازه» نمی‌کند', [...items].sort(newestFirst).map((x) => x.slug), ['l6b-tx', 'l6b', 'l10', 'l12']);
eq('بی شناسه آخر می‌آید', [p('demo', null), ...items].sort(newestFirst).at(-1)?.slug, 'demo');
eq('فهرست خالی', [].sort(newestFirst), []);

console.log('── بی تکرار بین قفسه‌ها');
eq('کالای قفسه‌ی بالا حذف می‌شود و جایش پر می‌شود', without(items, [items[2]!], 2).map((x) => x.slug), ['l10', 'l6b']);
eq('همه تکراری = خالی (قفسه ساخته نمی‌شود)', without(items, items, 4), []);

if (failed) {
  console.error(`\n❌ ${failed} آزمون قفسه‌ها شکست خورد.`);
  process.exit(1);
}
console.log('\n✅ همه‌ی آزمون‌های قفسه‌ها گذشت.');
