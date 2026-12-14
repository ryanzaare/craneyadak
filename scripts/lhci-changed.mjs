// scripts/lhci-changed.mjs
// ---------------------------------------------------------------------------
// کدام صفحه‌ها باید دوباره Lighthouse بخورند؟ فقط آن‌هایی که HTML‌شان از آخرین انتشارِ *سبز* تغییر کرده.
//
// چرا (کارفرما، ۲۶ آبان ۱۴۰۵: «چرا صفحه‌هایی را که عوض نکردیم دوباره می‌سازیم؟»): زمان‌سنجی واقعی انتشار #—:
// build کل سایت ۷۷ ثانیه، **Lighthouse ۵۴۹ ثانیه (۷۴٪)**، آپلود ۸ ثانیه (FTP خودش فقط فایل تغییرکرده را می‌فرستد).
// ساختن دوباره‌ی همه‌ی صفحه‌ها ارزان و لازم است — یک محصول تازه منو، دسته، برند، هاب‌ها و sitemap را عوض می‌کند —
// ولی سنجیدن دوباره‌ی صفحه‌ای که حتی یک بایت HTML‌اش عوض نشده، هر شب ۹ دقیقه هدر بود.
//
// ⚠️ چرا هش HTML کافی است: CSS درون HTML است (inlineStylesheets: 'always')، JS و تصویر و فونت با نام هش‌دار در HTML
// ارجاع می‌شوند — هر تغییری در هر کدام، HTML را عوض می‌کند. build قطعی است (دو build پشت سر هم، هش یکسان؛ سنجیده ۲۶ آبان).
// ⚠️ تغییر آستانه‌ها (lighthouserc.json) یا خود اسکریپت = همه‌ی صفحه‌ها دوباره (configHash).
// ⚠️ مانیفست فقط پس از گذر Lighthouse نوشته و در CI فقط پس از اجرای موفق کش می‌شود — صفحه‌ی شکست‌خورده هرگز «سنجیده» ثبت نمی‌شود.
// ---------------------------------------------------------------------------

/**
 * @param {string[]} urls                        مسیرهای lighthouserc (مثل "/index.html")
 * @param {Record<string,string>} hashes         هش فعلی HTML هر مسیر
 * @param {unknown} prev                         مانیفست آخرین اجرای سبز ({configHash, pages}) یا هر چیز خراب
 * @param {string} configHash                    هش آستانه‌ها + اسکریپت
 * @returns {{ urls: string[], reason: string }}
 */
export function pickChangedUrls(urls, hashes, prev, configHash) {
  const p = /** @type {any} */ (prev);
  if (!p || typeof p !== 'object' || typeof p.pages !== 'object' || p.pages === null) {
    return { urls: [...urls], reason: 'مانیفست قبلی نیست یا خراب است — همه‌ی صفحه‌ها' };
  }
  if (p.configHash !== configHash) return { urls: [...urls], reason: 'آستانه‌ها یا اسکریپت Lighthouse عوض شده — همه‌ی صفحه‌ها' };
  const changed = urls.filter((u) => !hashes[u] || p.pages[u] !== hashes[u]);
  return { urls: changed, reason: changed.length ? `${changed.length} صفحه از ${urls.length} تغییر کرده` : 'هیچ صفحه‌ی سنجیدنی تغییر نکرده' };
}

/**
 * این انتشار کِی Lighthouse بخورد؟ (۲۲ آذر ۱۴۰۵، کارفرما: «زمان انتشار خیلی طولانی است»)
 * گیت پیش از آپلود برای رگرسیون *کد* است (CLS، JS بلاک‌کننده). یک تغییر قیمت در وردپرس هم هر ۸ صفحه را عوض می‌کند (کارت‌های
 * «ادامه‌ی مسیر» قیمت دارند) و ۱۰ دقیقه پشت گیت می‌ماند، با همان کدی که قبلاً سبز شده بود.
 * - before: کد عوض شده یا نمی‌دانیم ⇒ مثل همیشه، قرمز = انتشار انجام نمی‌شود.
 * - after: فقط محتوا عوض شده ⇒ اول آپلود، بعد سنجش در job جدا؛ قرمز آنجا اجرا را قرمز می‌کند ولی سایت از پیش به‌روز است.
 * - none: هیچ صفحه‌ی سنجیدنی عوض نشده.
 * @param {unknown} prev
 * @param {{ configHash: string, codeHash: string, changed: number }} now
 * @returns {'before' | 'after' | 'none'}
 */
export function gateTiming(prev, { configHash, codeHash, changed }) {
  const p = /** @type {any} */ (prev);
  if (!codeHash || !p || typeof p !== 'object' || p.configHash !== configHash || p.codeHash !== codeHash) return 'before';
  return changed === 0 ? 'none' : 'after';
}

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
