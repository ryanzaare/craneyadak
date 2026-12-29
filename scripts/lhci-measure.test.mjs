// scripts/lhci-measure.test.mjs — node scripts/lhci-measure.test.mjs
// ورودی خراب شناخته‌شده (قاعده‌ی ۶): سنجشی که خطا داده یا نتیجه‌اش معلوم نیست باید «رد» شمرده شود، نه «قبول».
import { measureAll } from './lhci-measure.mjs';

let failed = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
  if (!ok) failed++;
};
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
console.log('\nهمه‌ی آزمون‌های lhci-measure گذشت.');
