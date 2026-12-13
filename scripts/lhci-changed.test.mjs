// scripts/lhci-changed.test.mjs — node scripts/lhci-changed.test.mjs
// ورودی خراب شناخته‌شده (قاعده‌ی ۶): هر حالتی که در آن نمی‌دانیم صفحه سالم است، باید «همه» را برگرداند، نه «هیچ».
import { failedPaths, gateTiming, pickChangedUrls } from './lhci-changed.mjs';

let failed = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
  if (!ok) failed++;
};
const U = ['/index.html', '/products/a/index.html', '/about/index.html'];
const H = { '/index.html': 'h1', '/products/a/index.html': 'h2', '/about/index.html': 'h3' };
const prev = { configHash: 'c', pages: { ...H } };

eq('هیچ تغییری = هیچ صفحه', pickChangedUrls(U, H, prev, 'c').urls, []);
eq('فقط صفحه‌ی تغییرکرده', pickChangedUrls(U, { ...H, '/products/a/index.html': 'X' }, prev, 'c').urls, ['/products/a/index.html']);
eq('مانیفست نیست = همه', pickChangedUrls(U, H, null, 'c').urls, U);
eq('مانیفست خراب (رشته) = همه', pickChangedUrls(U, H, 'garbage', 'c').urls, U);
eq('مانیفست بی pages = همه', pickChangedUrls(U, H, { configHash: 'c' }, 'c').urls, U);
eq('آستانه عوض شد = همه', pickChangedUrls(U, H, prev, 'c2').urls, U);
eq('صفحه‌ی تازه در فهرست = سنجیده می‌شود', pickChangedUrls([...U, '/blog/index.html'], { ...H, '/blog/index.html': 'h4' }, prev, 'c').urls, ['/blog/index.html']);
eq('صفحه‌ای که در dist نیست (هش ندارد) = سنجیده می‌شود (lhci خطا می‌دهد، نه سکوت)', pickChangedUrls(U, { '/index.html': 'h1', '/about/index.html': 'h3' }, prev, 'c').urls, ['/products/a/index.html']);

const P = { configHash: 'c', codeHash: 'k', pages: H };
const now = { configHash: 'c', codeHash: 'k', changed: 8 };
eq('فقط محتوا عوض شده = پس از آپلود', gateTiming(P, now), 'after');
eq('هیچ صفحه‌ای عوض نشده = هیچ', gateTiming(P, { ...now, changed: 0 }), 'none');
eq('کد عوض شده = پیش از آپلود', gateTiming(P, { ...now, codeHash: 'k2' }), 'before');
eq('کد عوض شده ولی صفحه‌ها نه = باز هم پیش از آپلود', gateTiming(P, { ...now, codeHash: 'k2', changed: 0 }), 'before');
eq('مانیفست نیست = پیش از آپلود', gateTiming(null, now), 'before');
eq('مانیفست قدیمی بی codeHash = پیش از آپلود', gateTiming({ configHash: 'c', pages: H }, now), 'before');
eq('هش کد نامعلوم (git نبود) = پیش از آپلود، حتی اگر مانیفست هم خالی باشد', gateTiming({ ...P, codeHash: '' }, { ...now, codeHash: '' }), 'before');
eq('آستانه عوض شد = پیش از آپلود', gateTiming(P, { ...now, configHash: 'c2' }), 'before');

const R = (path, level = 'error', passed = false) => ({ url: `http://localhost:4312${path}`, level, passed });
eq('فقط صفحه‌ی ردشده دوباره سنجیده می‌شود', failedPaths([R('/about/index.html'), R('/about/index.html'), R('/index.html', 'warn'), R('/index.html', 'error', true)], U), ['/about/index.html']);
eq('گزارش نیست = همه دوباره', failedPaths(null, U), U);
eq('نشانی ناآشنا = همه دوباره', failedPaths([R('/x/index.html')], U), U);

if (failed) {
  console.error(`\n❌ ${failed} مورد ناموفق`);
  process.exit(1);
}
console.log('\nهمه‌ی آزمون‌های lhci-changed گذشت.');
