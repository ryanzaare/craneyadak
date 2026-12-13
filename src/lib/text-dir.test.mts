// src/lib/text-dir.test.mts — npm run test:dir
import { valueDir } from './text-dir.ts';

let failed = 0;
const eq = (value: string | null, want: string) => {
  const got = valueDir(value);
  console.log(`  ${got === want ? '✓' : '✗'} ${want} ← ${value}`);
  if (got !== want) failed++;
};
// مقدارهای واقعی صفحه‌های ساگا که با dir="auto" درهم نمایش داده می‌شدند.
eq('0.5A روی تغذیه (POWER1) و 10A روی COM (MAIN)', 'rtl');
eq('AC220V (50~60Hz)؛ ولتاژهای دیگر با هماهنگی پیش از سفارش', 'rtl');
eq('تا ۱۰۰ متر', 'rtl');
eq('24 V DC', 'auto');
eq('M12×1.5', 'auto');
eq('FCC · CE 0470', 'auto');
eq('۴۸', 'auto');
eq(null, 'auto');
if (failed) {
  console.error(`\n❌ ${failed} آزمون جهت متن شکست خورد.`);
  process.exit(1);
}
console.log('\n✅ همه‌ی آزمون‌های جهت متن گذشت.');
