#!/usr/bin/env node
// scripts/content/brand-images.mjs — نوار برند کرین یدک روی همه‌ی عکس‌های محصول   (npm run content:brand)
// ---------------------------------------------------------------------------
// ⚠️ چرا (کارفرما و مدیرعامل، ۸ آذر ۱۴۰۵): «همه‌ی عکس‌ها باید لوگو و اطلاعات کرین یدک را داشته باشند» — جایگزین بخش
// «images[0] بی‌متن» قاعده‌ی ۹ (CLAUDE.md به‌روز شد). یک قالب ثابت برای همه، نه کار دستی هر عکس:
//   • بوم مربع ۱۲۰۰×۱۲۰۰ سفید؛ عکس قطعه کامل (contain، هرگز بریده — درس فرستنده‌ی L12) در ۱۲۰۰×۱۰۴۰ بالا.
//   • نوار ۱۶۰px پایین: لوگو + «کرین یدک» + شعار (راست)، craneyadak.com + تلفن (چپ)، خط نارنجی بالای نوار.
// ⚠️ تلفن از خود build (dist/index.html — پیوند tel: که از تنظیمات وردپرس می‌آید، قاعده‌ی ۱۰)، نه عدد ثابت در کد.
//    پیش از اجرا `npm run build`. تلفن عوض شد ⇒ دوباره اجرا (`--force`): اصل‌ها در images/_src می‌مانند.
// ⚠️ متن فارسی با Chrome (puppeteer-core) و فونت خود سایت رندر می‌شود — sharp/librsvg فونت Vazirmatn را ندارد و حروف
//    فارسی را جدا و وارونه می‌کشید. فقط روی دستگاه توسعه اجرا می‌شود؛ خروجی (‎-cy.jpg) کامیت می‌شود و CI فقط می‌فرستد.
// نام‌گذاری: x.jpg ⇒ x-cy.jpg، ارجاع‌های فایل .md به‌روز، اصل به images/_src/x.jpg. نگهبان: قاعده‌ی lint «brand».
// ---------------------------------------------------------------------------
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(ROOT, 'package.json'));
const sharp = require('sharp');
const SIZE = 1200;
const STRIP = 160;
const force = process.argv.includes('--force');
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));

export const isBranded = (file) => /-cy\.(jpe?g|png|webp)$/i.test(file);

function phoneFromBuild() {
  const f = path.join(ROOT, 'dist/index.html');
  if (!existsSync(f)) throw new Error('dist/index.html نیست — اول npm run build (تلفن از تنظیمات وردپرس در build می‌آید).');
  const tels = [...readFileSync(f, 'utf8').matchAll(/href="tel:(09\d{9})"/g)].map((m) => m[1]);
  if (!tels.length) throw new Error('شماره‌ی همراه (tel:09…) در dist/index.html پیدا نشد.');
  return tels[0];
}
const fa = (s) => s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);

export async function renderStrip(phone) {
  const puppeteer = require('puppeteer-core');
  const logo = readFileSync(path.join(ROOT, 'public/logo.png')).toString('base64');
  const font = `file://${path.join(ROOT, 'public/fonts/Vazirmatn-fa-400-900.woff2')}`;
  const html = `<!doctype html><html lang="fa" dir="ltr"><head><meta charset="utf-8"><style>
    @font-face{font-family:V;src:url('${font}') format('woff2');font-weight:400 900}
    *{margin:0;padding:0;box-sizing:border-box}html,body{overflow:hidden}
    body{width:${SIZE}px;height:${STRIP}px;font-family:V,sans-serif;background:#FAFAF9;border-top:6px solid #EA580C;
      display:flex;flex-direction:row-reverse;align-items:center;justify-content:space-between;padding:0 44px;color:#1C1917}
    .r{display:flex;align-items:center;gap:20px;direction:rtl;text-align:right}.r img{width:104px;height:104px}
    .n{font-size:44px;font-weight:900;line-height:1.2}.t{font-size:24px;font-weight:700;color:#57534E;margin-top:4px}
    .l{text-align:left;direction:ltr}.w{font-size:34px;font-weight:800}.p{font-size:32px;font-weight:700;color:#C2410C;margin-top:6px;direction:rtl;text-align:left}
  </style></head><body>
    <!-- ⚠️ سند ltr و فقط متن فارسی rtl: سند rtl در Chrome بی‌سر با اسکرول افقی باز می‌شد و body بیرون از قاب می‌افتاد
         (نوار خالی با یک پیکسل نارنجی لبه، ۸ آذر ۱۴۰۵). row-reverse لوگو را راست نگه می‌دارد. -->
    <div class="r"><img src="data:image/png;base64,${logo}" alt=""><div><div class="n">کرین یدک</div><div class="t">تامین قطعات اصل جرثقیل سقفی</div></div></div>
    <div class="l"><div class="w">craneyadak.com</div><div class="p">${fa(phone)}</div></div>
  </body></html>`;
  const exe = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(existsSync);
  if (!exe) throw new Error('Chrome پیدا نشد (puppeteer-core) — این اسکریپت روی دستگاه توسعه اجرا می‌شود.');
  const browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--allow-file-access-from-files'] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: SIZE, height: STRIP, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: 'load' });
    // ⚠️ اجرای اول نوار *خالی* داد (۸ آذر ۱۴۰۵، دیده‌شده): اسکرین‌شات پیش از کشیده شدن متن و لوگو. حالا صبر تا فونت و
    // تصویر کامل شوند و دو فریم رندر بگذرد — و بعد خود پیکسل‌ها سنجیده می‌شوند (stripIsBlank)، نه فقط وعده‌ی مرورگر.
    await page.waitForFunction(() => document.fonts.status === 'loaded' && [...document.images].every((i) => i.complete && i.naturalWidth > 0));
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    // ⚠️ اسکرین‌شات خود عنصر body، نه clip از x=0: صفحه‌ی راست‌به‌چپ گاهی با اسکرول افقی باز می‌شد و clip ناحیه‌ی خالی
    // سمت چپ را می‌گرفت — نوار «خالی» فقط با یک پیکسل نارنجی لبه (دیده‌شده در اجرای دسته‌ای ۸ آذر).
    const png = await (await page.$('body')).screenshot({ type: 'png' });
    if (await stripIsBlank(png)) throw new Error('نوار برند خالی رندر شد (متن/لوگو کشیده نشده) — هیچ عکسی نوشته نشد.');
    return png;
  } finally {
    await browser.close();
  }
}

/** نوار سالم متن و لوگوی تیره دارد: دست‌کم ۱٪ پیکسل‌های ناحیه‌ی زیر خط نارنجی تیره (روشنایی < ۱۰۰).
 *  ⚠️ نسخه‌ی اول فقط کمینه‌ی کانال را می‌سنجید و *کور* بود: یک پیکسل نارنجی لبه (کانال آبی ۱۲) نوار خالی را «سالم» کرد —
 *  ۲۱ عکس «ok» گزارش شد در حالی که نوارشان خالی بود (۸ آذر ۱۴۰۵). حالا شمار پیکسل تیره، نه یک پیکسل. */
export async function stripIsBlank(png) {
  const { data, info } = await sharp(png).extract({ left: 0, top: 20, width: SIZE, height: STRIP - 30 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let dark = 0;
  for (let i = 0; i < data.length; i += info.channels) if (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2] < 100) dark++;
  return dark / (info.width * info.height) < 0.01;
}

export async function brand(input, strip) {
  const body = await sharp(input).rotate().resize(SIZE - 80, SIZE - STRIP - 60, { fit: 'inside', withoutEnlargement: false }).toBuffer();
  const m = await sharp(body).metadata();
  return sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#FFFFFF' } })
    .composite([
      { input: body, left: Math.round((SIZE - m.width) / 2), top: Math.round((SIZE - STRIP - m.height) / 2) },
      { input: strip, left: 0, top: SIZE - STRIP },
    ])
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
}

if (fileURLToPath(import.meta.url) === path.resolve(process.argv[1] ?? '')) {
  const productsDir = path.join(ROOT, 'content/products');
  const dirs = readdirSync(productsDir).filter((d) => statSync(path.join(productsDir, d)).isDirectory()).filter((d) => !only.length || only.includes(d));
  const strip = await renderStrip(phoneFromBuild());
  let n = 0;
  for (const d of dirs) {
    const imgDir = path.join(productsDir, d, 'images');
    if (!existsSync(imgDir)) continue;
    const srcDir = path.join(imgDir, '_src');
    const md = path.join(productsDir, d, 'index.md');
    let text = readFileSync(md, 'utf8');
    // --force: از اصل‌های _src دوباره ساخته شود (مثلاً تلفن عوض شده).
    const sources = force && existsSync(srcDir)
      ? readdirSync(srcDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).map((f) => ({ name: f, abs: path.join(srcDir, f), moved: true }))
      : readdirSync(imgDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && !isBranded(f)).map((f) => ({ name: f, abs: path.join(imgDir, f), moved: false }));
    for (const s of sources) {
      const out = s.name.replace(/\.(jpe?g|png|webp)$/i, '-cy.jpg');
      writeFileSync(path.join(imgDir, out), await brand(readFileSync(s.abs), strip));
      if (!s.moved) {
        mkdirSync(srcDir, { recursive: true });
        renameSync(s.abs, path.join(srcDir, s.name));
      }
      text = text.split(`images/${s.name}`).join(`images/${out}`);
      n++;
      console.log(`  ✓ ${d}/${out}`);
    }
    writeFileSync(md, text);
  }
  console.log(`\n✅ ${n} عکس با نوار برند کرین یدک (اصل‌ها در images/_src).`);
}
