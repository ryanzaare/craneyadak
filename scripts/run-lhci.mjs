#!/usr/bin/env node
// scripts/run-lhci.mjs — `npm run lighthouse` (پس از `npm run build`)
// ---------------------------------------------------------------------------
// Lighthouse CI روی خروجی ساخته‌شده‌ی dist/ (سرور استاتیک خودِ lhci)، دسکتاپ و موبایل.
// ⚠️ هرگز روی `astro dev` نه (CLAUDE.md). گزارش‌ها در .astro/lhci-* (خارج از git).
//
// ⚠️ یک اجرا برای هر صفحه، و فقط صفحه‌ی ردشده اجراهای دیگر (۲۲ آذر ۱۴۰۵؛ پیش‌تر همیشه ۳ اجرا = ۴۸ اجرا و ~۱۰ دقیقه). این
// گیت را شل‌تر نمی‌کند: aggregationMethod پیش‌فرض lhci «optimistic» است (بهترین اجرا، نه میانه — @lhci/utils/src/assertions.js)،
// پس صفحه‌ای که در اجرای اول قبول شود در سه اجرا هم قبول بود.
//
// ⚠️ چند صفحه هم‌زمان (۲۳ آذر ۱۴۰۵، کارفرما: «زمان انتشار دوباره خیلی طولانی شده»؛ اجرای 49324475303: ۲۱۰ ثانیه از ۳۶۵ ثانیه
// همین گیت بود، ۱۶ سنجش پشت سر هم، و انتشار محتوا هم پشت آن در صف ماند). هم‌زمانی فقط می‌تواند امتیاز را *کمتر* کند (رقابت بر
// سر CPU)، نه بیشتر؛ پس قبولی در اجرای هم‌زمان معتبر است و ردشده‌ها تنها و پشت سر هم دوباره سنجیده می‌شوند: یک بار، و اگر باز
// رد شد همان سه اجرای همیشگی. یعنی هیچ صفحه‌ای به‌خاطر شلوغی رد نمی‌شود و هیچ آستانه‌ای شل نشده است.
// ⚠️ هر سنجش پوشه‌ی کاری خودش را دارد: lhci همیشه در `<cwd>/.lighthouseci` می‌نویسد و دو lhci در یک پوشه گزارش هم را پاک می‌کنند.
//
// ⚠️ فقط دستی و با درخواست کارفرما: از ۷ دی ۱۴۰۵ بخشی از انتشار نیست (قاعده‌ی ۱۷ CLAUDE.md).
//
// چرا روی dist و نه سایت زنده: این سنجش «رگرسیون کد» را می‌گیرد (CLS، JS بلاک‌کننده، آلت و متای سئو)
// بدون نویز شبکه/سرور. موارد وابسته به سرور (فشرده‌سازی، کش، TTFB، HTTPS) عمداً در assertions نیست؛
// آن‌ها را verify-deploy روی دامنه‌ی زنده می‌سنجد. آستانه‌ها در lighthouserc.json (یک منبع).
// ---------------------------------------------------------------------------
import { spawn } from 'node:child_process';
import { existsSync, rmSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { measureAll } from './lhci-measure.mjs';

const WORK = '.astro/lhci-work';

if (!existsSync('dist/index.html')) {
  console.error('❌ dist/ نیست — اول `npm run build`.');
  process.exit(1);
}
let bad = [];
try {
  // ⚠️ یک منبع برای آستانه‌ها: lighthouserc.json. دو فایل desktop/mobile قبلی ۹۸٪ یکسان بودند و هر تغییر باید
  // دو بار تکرار می‌شد (یک بار هم نشد = گیت ناهمخوان). تفاوت فقط preset و پوشه‌ی گزارش است و اینجا اعمال می‌شود.
  // ⚠️ preset 'mobile' در lhci نامعتبر است؛ موبایل = پیش‌فرض Lighthouse (بدون preset).
  const base = JSON.parse(readFileSync('lighthouserc.json', 'utf8'));
  mkdirSync('.astro', { recursive: true });
  const runs = base.ci.collect.numberOfRuns;
  const tasks = ['desktop', 'mobile'].flatMap((preset) => base.ci.collect.url.map((url) => ({ preset, url, name: `${preset} ${url}` })));
  // ⚠️ فقط گزارش آخرین اجرا نگه داشته می‌شود (۲۷ آبان ۱۴۰۵): گزارش‌ها هر بار انباشته می‌شدند و پوشه به ۱ گیگابایت
  // (۷۷۵ فایل) رسیده بود. تاریخچه‌ی امتیاز در لاگ CI هست؛ این پوشه فقط برای بازکردن گزارش همین اجراست.
  for (const d of [WORK, '.astro/lhci-desktop', '.astro/lhci-mobile']) rmSync(d, { recursive: true, force: true });
  const bin = resolve('node_modules/.bin/lhci');
  const measure = ({ preset, url, name }, numberOfRuns) => new Promise((done) => {
    const slug = url.replace(/\/index\.html$/, '').replace(/^\//, '').replaceAll('/', '_') || 'home';
    const cwd = resolve(WORK, preset, slug);
    mkdirSync(cwd, { recursive: true });
    const cfg = structuredClone(base);
    Object.assign(cfg.ci.collect, { url: [url], numberOfRuns, staticDistDir: resolve('dist') });
    if (preset === 'desktop') cfg.ci.collect.settings = { ...cfg.ci.collect.settings, preset: 'desktop' };
    cfg.ci.upload.outputDir = resolve(`.astro/lhci-${preset}`, slug);
    writeFileSync(resolve(cwd, 'lighthouserc.json'), JSON.stringify(cfg, null, 2));
    const t = Date.now();
    let out = '';
    const p = spawn(bin, ['autorun', '--config=./lighthouserc.json'], { cwd });
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { out += d; });
    // خروجی یک‌جا چاپ می‌شود تا سطرهای چند سنجش قاطی نشود؛ جزئیات فقط برای ردشده.
    const end = (ok) => { console.log(`${ok ? '✓' : '✗'} ${name} — ${numberOfRuns} اجرا، ${((Date.now() - t) / 1000).toFixed(0)} ثانیه${ok ? '' : `\n${out}`}`); done(ok); };
    p.on('error', (e) => { out += e.message; end(false); });
    p.on('close', (code) => end(code === 0));
  });
  const limit = Math.max(1, Number(process.env.LHCI_PARALLEL) || Math.min(4, availableParallelism()));
  const t0 = Date.now();
  console.log(`\n── Lighthouse CI: ${tasks.length} سنجش (دسکتاپ و موبایل)، ${limit} هم‌زمان ──`);
  bad = await measureAll(tasks, measure, { limit, runs, log: console.log });
  console.log(`   ${((Date.now() - t0) / 1000).toFixed(0)} ثانیه`);
} finally {
  rmSync(WORK, { recursive: true, force: true }); // خروجی خام lhci
}
if (bad.length) {
  console.error(`\n❌ Lighthouse CI: ${bad.length} سنجش رد شد: ${bad.map((t) => t.name).join('، ')}`);
  process.exit(1);
}
console.log('\n✅ Lighthouse CI: دسکتاپ و موبایل هر دو از آستانه‌ها گذشتند.');
