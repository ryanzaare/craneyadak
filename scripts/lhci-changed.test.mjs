// scripts/lhci-changed.test.mjs — node scripts/lhci-changed.test.mjs
// ورودی خراب شناخته‌شده (قاعده‌ی ۶): هر حالتی که در آن نمی‌دانیم صفحه سالم است، باید «همه» را برگرداند، نه «هیچ».
import { gateTiming, measureAll, pickChangedUrls } from './lhci-changed.mjs';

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

// measureAll با سنجش ساختگی: behave(task, نوبت) ⇒ نتیجه. ثبت می‌کند چند سنجش هم‌زمان بوده و چه اجراهایی خواسته شده.
const trial = async (tasks, behave, limit = 3) => {
  let now = 0;
  const seen = {};
  const log = { peak: 0, retryPeak: 0, calls: [] };
  const bad = await measureAll(tasks, async (t, runs) => {
    const turn = (seen[t] = (seen[t] ?? 0) + 1);
    log.calls.push(`${t}:${runs}`);
    now++;
    const k = turn === 1 ? 'peak' : 'retryPeak';
    log[k] = Math.max(log[k], now);
    await new Promise((r) => setTimeout(r, 2));
    now--;
    return behave(t, turn);
  }, { limit, runs: 3 });
  return { bad, ...log };
};
const T = ['a', 'b', 'c', 'd', 'e'];
let r = await trial(T, () => true);
eq('همه سبز = هر کدام یک بار، و واقعاً هم‌زمان تا سقف', [r.bad, r.calls.length, r.peak], [[], 5, 3]);
r = await trial(T, (t, turn) => !(t === 'b' || t === 'd') || turn > 1);
eq('رد از شلوغی = فقط همان‌ها دوباره، تنها و نه هم‌زمان', [r.bad, r.calls.slice(5), r.retryPeak], [[], ['b:1', 'd:1'], 1]);
r = await trial(T, (t, turn) => t !== 'c' || turn > 2);
eq('رد دوباره = سه اجرای همیشگی', [r.bad, r.calls.slice(5)], [[], ['c:1', 'c:3']]);
r = await trial(T, (t) => t !== 'c');
eq('صفحه‌ی واقعاً خراب = رد می‌ماند', r.bad, ['c']);
r = await trial(T, (t) => { if (t === 'a') throw new Error('Chrome'); return t === 'e' ? undefined : true; });
eq('خطا یا نتیجه‌ی نامعلوم = رد، نه قبول', r.bad, ['a', 'e']);

if (failed) {
  console.error(`\n❌ ${failed} مورد ناموفق`);
  process.exit(1);
}
console.log('\nهمه‌ی آزمون‌های lhci-changed گذشت.');
