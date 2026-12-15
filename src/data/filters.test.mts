// src/data/filters.test.mts — فیلتر خودکار از برچسب‌های مشترک مشخصات (npm run test:catfilter)
// ورودی خراب عمداً هست (قاعده‌ی ۶): مقدارهای یکتا، جمله‌ی بلند، برچسب تک‌مقداری — هیچ‌کدام نباید فیلتر شوند.
import { autoFacets, labelId, archiveFacets, allFacets } from './filters.ts';

let failed = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
  if (!ok) failed++;
};
const P = (...specs: [string, string][]) => ({ technicalSpecs: specs.map(([label, value]) => ({ label, value })) });

console.log('── فیلتر خودکار');
const ps = [
  P(['نوع', 'فرستنده'], ['وزن', '۲۱۰ گرم'], ['IP', 'IP65'], ['رنگ', 'نارنجی']),
  P(['نوع', 'فرستنده'], ['وزن', '۴۰۰ گرم'], ['IP', 'IP65'], ['رنگ', 'نارنجی']),
  P(['نوع', 'گیرنده'], ['وزن', '۱۴۰۰ گرم'], ['IP', 'IP66'], ['توضیح', 'x'.repeat(61)]),
  P(['نوع', 'گیرنده'], ['وزن', '۳۰۰۰ گرم'], ['توضیح', 'y'.repeat(61)], ['توضیح2', 'کوتاه']),
];
const labels = autoFacets(ps).map((f) => f.label);
eq('«نوع» (مقدار مشترک) فیلتر می‌شود', labels.includes('نوع'), true);
eq('«IP» با یک مقدار مشترک فیلتر می‌شود', labels.includes('IP'), true);
eq('«وزن» (همه یکتا) فیلتر نمی‌شود', labels.includes('وزن'), false);
eq('«رنگ» (فقط یک مقدار) فیلتر نمی‌شود', labels.includes('رنگ'), false);
eq('مقدار جمله‌ای (>۶۰ نویسه) فیلتر نمی‌شود', labels.includes('توضیح'), false);
eq('برچسب وردپرس کنار گذاشته می‌شود', autoFacets(ps, ['نوع']).map((f) => f.label).includes('نوع'), false);
eq('ترتیب: پوشش بیشتر اول', labels[0], 'نوع');
eq('شناسه پایدار و امن برای URL', [labelId('نوع') === labelId(' نوع '), /^a[0-9a-z]+$/.test(labelId('درجه حفاظت'))], [true, true]);
eq('بی محصول ⇒ هیچ', autoFacets([]), []);

console.log('── فیلتر آرشیو به تفکیک دسته (۲۳ آذر ۱۴۰۵)');
// ورودی خراب (قاعده‌ی ۶): ۱۰ ریموت با ۸ برچسب مشترک و ۲ سیم‌بکسل. نسخه‌ی سراسری با سقف ۸، برچسب‌های ریموت را برمی‌داشت
// و «قطر» سیم‌بکسل هرگز گروه نمی‌شد.
const C = (cats: string[], ...specs: [string, string][]) => ({ slug: Math.random().toString(36), categorySlugs: cats, technicalSpecs: specs.map(([label, value]) => ({ label, value })) }) as never;
const remoteSpecs = (i: number): [string, string][] => Array.from({ length: 8 }, (_, k) => [`r${k}`, `v${i % 2}`] as [string, string]);
const store = [
  ...Array.from({ length: 10 }, (_, i) => C(['remote-control'], ...remoteSpecs(i), ['درجه حفاظت', 'IP65'])),
  C(['wire-rope'], ['قطر', '۱۶ mm']), C(['wire-rope'], ['قطر', '۱۲ mm']), C(['wire-rope'], ['قطر', '۱۶ mm']),
];
const arch = archiveFacets(store, new Map()).map((f) => f.label);
eq('قطر سیم‌بکسل گروه می‌شود، کنار ۸ گروه ریموت', [arch.includes('قطر'), arch.filter((l) => l.startsWith('r')).length], [true, 8]);
eq('سراسری (رفتار قبلی) قطر را از دست می‌داد', allFacets(store, []).map((f) => f.label).includes('قطر'), false);
const wp = new Map([['wire-rope', [{ id: 'wire-rope-x', label: 'ساختار', specLabel: 'قطر', kind: 'checkbox' as const }, { id: 'ip', label: 'IP', specLabel: 'درجه حفاظت', kind: 'checkbox' as const }]]]);
const archWp = archiveFacets(store, wp);
eq('فیلتر وردپرس دسته جای خودکار همان برچسب را می‌گیرد، بی تکرار', archWp.filter((f) => f.specLabel === 'قطر').map((f) => f.id), ['wire-rope-x']);
eq('«درجه حفاظت» هرگز گروه مشخصه نمی‌شود (حتی از وردپرس)', archWp.some((f) => f.specLabel === 'درجه حفاظت'), false);

if (failed) { console.error(`\n❌ ${failed} آزمون فیلتر خودکار شکست خورد.`); process.exit(1); }
console.log('\n✅ همه‌ی آزمون‌های فیلتر خودکار گذشت.');
