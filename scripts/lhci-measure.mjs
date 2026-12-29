// scripts/lhci-measure.mjs
// ---------------------------------------------------------------------------
// ترتیب سنجش و بازسنجی برای `npm run lighthouse` (scripts/run-lhci.mjs).
// ⚠️ گیت Lighthouse از انتشار برداشته شد (کارفرما، ۷ دی ۱۴۰۵؛ قاعده‌ی ۱۷ CLAUDE.md): امتیاز را خودش پس از انتشار می‌سنجد.
// منطق «فقط صفحه‌های تغییرکرده» و «پیش یا پس از آپلود» همراه آن حذف شد و در تاریخچه‌ی git هست.
// ---------------------------------------------------------------------------

/**
 * همه‌ی سنجش‌ها: اول هم‌زمان و یک اجرا؛ بعد ردشده‌ها تنها و پشت سر هم (یک اجرا، و اگر باز رد شد `runs` اجرا).
 * ⚠️ بازسنجی عمداً هم‌زمان نیست: شلوغی CPU همان چیزی است که شاید صفحه‌ی سالم را رد کرده باشد.
 * ⚠️ هر چیزی جز true (خطا، undefined) = رد؛ سنجشی که اجرا نشده هرگز «قبول» شمرده نمی‌شود.
 * @template T
 * @param {T[]} tasks
 * @param {(task: T, runs: number) => Promise<boolean>} measure
 * @param {{ limit: number, runs: number, log?: (s: string) => void }} opt
 * @returns {Promise<T[]>} سنجش‌هایی که در نهایت رد شدند
 */
export async function measureAll(tasks, measure, { limit, runs, log = () => {} }) {
  const passed = async (task, n) => { try { return (await measure(task, n)) === true; } catch { return false; } };
  const ok = new Array(tasks.length).fill(false);
  let next = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, tasks.length)) }, async () => {
    while (next < tasks.length) { const i = next++; ok[i] = await passed(tasks[i], 1); }
  }));
  const retry = tasks.filter((_, i) => !ok[i]);
  if (retry.length) log(`\n↻ ${retry.length} سنجش در اجرای هم‌زمان رد شد؛ تنها دوباره سنجیده می‌شود`);
  const bad = [];
  for (const t of retry) if (!(await passed(t, 1)) && !(await passed(t, runs))) bad.push(t);
  return bad;
}
