#!/usr/bin/env node
// scripts/ftp-sync.mjs [--dry-run] — آپلود dist/ به cPanel با چند اتصال هم‌زمان (گام Upload در deploy.yml)
// ---------------------------------------------------------------------------
// چرا (کارفرما، ۲۲ آذر ۱۴۰۵: «زمان انتشار خیلی طولانی است»): FTP-Deploy-Action همه چیز را با *یک* اتصال و پشت سر هم
// می‌فرستاد. گلوگاه حجم نیست، رفت‌وبرگشت شبکه از GitHub تا ایران است (~۰٫۲ ثانیه برای هر فایل، حتی حذف یک فایل ۲KB)؛ یک
// تغییر قیمت ~۳۰۰ فایل کوچک را عوض می‌کرد = ۲۷۰ ثانیه. چند اتصال هم‌زمان همان کار را تقسیم می‌کند.
//
// ⚠️ فایل وضعیت روی سرور (.ftp-deploy-sync-state.json) عیناً همان قالب FTP-Deploy-Action است: برگشتن به آن فقط عوض‌کردن گام
//    workflow است، بی آپلود دوباره‌ی همه چیز.
// ⚠️ فقط چیزی حذف می‌شود که خودمان قبلاً آپلود کرده‌ایم (در فایل وضعیت هست). فایل‌های دیگر هاست دیده هم نمی‌شوند. پوشه فقط اگر
//    خالی باشد حذف می‌شود (RMD)؛ ابزار قبلی پوشه را با هر چه درونش بود پاک می‌کرد.
// ⚠️ ترتیب مهم است: اول فایل‌های تازه (تصویر، JS)، بعد فایل‌های غیر HTML، بعد HTML، و در آخر حذف قدیمی‌ها — صفحه هرگز به فایلی
//    که هنوز نرسیده اشاره نمی‌کند. وضعیت فقط پس از موفقیت کامل نوشته می‌شود؛ اجرای نیمه‌کاره را اجرای بعدی از نو کامل می‌کند.
// ⚠️ هیچ فایلی مستقیم روی نسخه‌ی زنده نوشته نمی‌شود: اول با نام موقت (TMP_SUFFIX) کامل آپلود، بعد rename روی نام اصلی. پیش از این
//    (تا ۱۱ دی ۱۴۰۵) بازدیدکننده یا Googlebot هنگام Deploy فایل نصفه می‌گرفت و مرورگر آن را ۱۰ دقیقه نگه می‌داشت: /brands/saga/
//    سفید باز شد، ۴۹٬۱۵۲ بایت از ~۲۶۹٬۰۰۰ (backlog O134).
// ⚠️ گواهی TLS بررسی می‌شود. هاست اشتراکی گواهی را به نام خود سرور می‌دهد (linux24.centraldnserver.com)، نه به نام دامنه؛ پس نام
//    مورد انتظار جدا داده می‌شود (FTP_CERT_NAME). ابزار قبلی اصلاً بررسی نمی‌کرد، یعنی رمز FTP به هر سروری که جای هاست می‌نشست
//    داده می‌شد. اگر هاست سایت را به سرور دیگری برد، همین گام با نام تازه در متن خطا قرمز می‌شود.
// ---------------------------------------------------------------------------
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Readable, Writable } from 'node:stream';
import { pathToFileURL } from 'node:url';

export const STATE_NAME = '.ftp-deploy-sync-state.json';
/** پسوند نام موقت. ثابت است تا تلاش یا اجرای بعدی روی باقی‌مانده‌ی خودش بنویسد. بیرون از سرور 410 است (generate-htaccess.mjs). */
export const TMP_SUFFIX = '.ftp-tmp';
const DESCRIPTION =
  'DO NOT DELETE THIS FILE. This file is used to keep track of which files have been synced in the most recent deployment. If you delete this file a resync will need to be done (which can take a while) - read more: https://github.com/SamKirkland/FTP-Deploy-Action';

/** نام امن برای فرمان FTP: نسبی، بی «..»، بی نویسه‌ی کنترلی (CR/LF یعنی تزریق فرمان). */
export const isSafeName = (name) =>
  // eslint-disable-next-line no-control-regex
  typeof name === 'string' && name !== '' && !/[\u0000-\u001f\u007f\\]/.test(name) && !name.startsWith('/') && !name.split('/').some((s) => s === '' || s === '.' || s === '..');

/** فهرست dist با هش؛ همان رکوردهای FTP-Deploy-Action. */
export function scanLocal(dir) {
  const out = [];
  const walk = (rel) => {
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      const name = rel ? `${rel}/${e.name}` : e.name;
      if (name === STATE_NAME) continue;
      if (!isSafeName(name)) throw new Error(`نام فایل ناامن در dist: ${JSON.stringify(name)}`);
      if (e.isDirectory()) {
        out.push({ type: 'folder', name });
        walk(name);
      } else if (e.isFile()) {
        const buf = readFileSync(join(dir, name));
        out.push({ type: 'file', name, size: buf.length, hash: createHash('sha256').update(buf).digest('hex') });
      }
    }
  };
  walk('');
  return out;
}

/** متن فایل وضعیت ← رکوردها. ⚠️ فایل خراب = خطا، نه «سرور خالی»: وگرنه همه چیز دوباره آپلود و فایل‌های قدیمی یتیم می‌شد. */
export function parseState(text) {
  const s = JSON.parse(text);
  if (!s || !Array.isArray(s.data)) throw new Error('فایل وضعیت سرور قالب درستی ندارد (data نیست).');
  return s.data;
}

const isHtml = (n) => n.endsWith('.html');

/** چه چیزی ساخته، آپلود و حذف شود. خالص. */
export function planSync(local, server) {
  const remote = new Map(server.map((r) => [`${r.type}:${r.name}`, r]));
  const mine = new Set(local.map((r) => `${r.type}:${r.name}`));
  const files = local.filter((r) => r.type === 'file');
  const fresh = files.filter((f) => !remote.has(`file:${f.name}`));
  const changed = files.filter((f) => remote.has(`file:${f.name}`) && remote.get(`file:${f.name}`).hash !== f.hash);
  const gone = server.filter((r) => !mine.has(`${r.type}:${r.name}`));
  const names = (a) => a.map((r) => r.name);
  return {
    // والد پیش از فرزند
    mkdirs: names(local.filter((r) => r.type === 'folder' && !remote.has(`folder:${r.name}`))).sort((a, b) => a.split('/').length - b.split('/').length),
    assets: names(fresh.filter((f) => !isHtml(f.name))),
    other: names(changed.filter((f) => !isHtml(f.name))),
    html: names([...fresh, ...changed].filter((f) => isHtml(f.name))),
    removes: names(gone.filter((r) => r.type === 'file' && isSafeName(r.name))),
    // فرزند پیش از والد
    rmdirs: names(gone.filter((r) => r.type === 'folder' && isSafeName(r.name))).sort((a, b) => b.split('/').length - a.split('/').length),
    unsafe: names(gone.filter((r) => !isSafeName(r.name))),
    same: files.length - fresh.length - changed.length,
    bytes: [...fresh, ...changed].reduce((n, f) => n + f.size, 0),
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * اجرای یک فهرست کار روی چند اتصال. اتصالی که باز نشود کنار می‌رود (سقف اتصال هاست)؛ اگر هیچ‌کدام باز نشود خطا.
 * هر کار تا `tries` بار با اتصال تازه تکرار می‌شود.
 */
export async function runPool(items, job, { connect, pool, size, tries = 4, wait = sleep, log = () => {} }) {
  let next = 0;
  let fatal = null;
  const worker = async (slot) => {
    while (next < items.length && !fatal) {
      if (!pool[slot]) {
        try {
          pool[slot] = await connect();
        } catch (e) {
          // ⚠️ دست‌کم یک اتصال لازم است؛ شماره‌ی ۰ همان اتصالی است که فایل وضعیت را خوانده.
          if (slot > 0) return log(`   ↘ اتصال ${slot + 1} باز نشد (${e.message}) — با بقیه ادامه می‌دهد`);
          fatal = e;
          return;
        }
        if (next >= items.length || fatal) return;
      }
      const item = items[next++];
      for (let attempt = 1; ; attempt++) {
        try {
          pool[slot] ??= await connect();
          await job(pool[slot], item);
          break;
        } catch (e) {
          pool[slot]?.close();
          pool[slot] = null;
          if (attempt >= tries) {
            fatal ??= new Error(`«${item}» پس از ${tries} بار: ${e.message}`);
            return;
          }
          log(`   ↻ ${item} — ${e.message}؛ تلاش ${attempt + 1}`);
          await wait(1000 * 2 ** (attempt - 1));
        }
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, (_, i) => worker(i)));
  if (fatal) throw fatal;
}

/** کل همگام‌سازی. `connect()` اتصالی می‌دهد با read/upload/remove/mkdir/rmdir/write/close (در آزمون: ساختگی). */
export async function sync({ dir, connect, size = 6, dryRun = false, log = console.log, wait = sleep }) {
  const t0 = Date.now();
  const local = scanLocal(dir);
  if (!local.some((r) => r.name === 'index.html')) throw new Error(`${dir}/index.html نیست — build ناقص آپلود نمی‌شود.`);
  const pool = [await connect()];
  const opt = { connect, pool, size, log, wait };
  try {
    const text = await pool[0].read(STATE_NAME); // null = فایل نیست (اولین انتشار)
    if (text === null) log('⚠️  فایل وضعیت روی سرور نیست — همه‌ی فایل‌ها آپلود و چیزی حذف نمی‌شود.');
    const plan = planSync(local, text === null ? [] : parseState(text));
    const ups = plan.assets.length + plan.other.length + plan.html.length;
    log(`📦 ${ups} آپلود (${(plan.bytes / 1e6).toFixed(1)} مگابایت: ${plan.assets.length} تازه، ${plan.other.length} تغییرکرده، ${plan.html.length} HTML) · ${plan.removes.length} حذف · ${plan.same} بی‌تغییر`);
    if (plan.unsafe.length) log(`⚠️  نام ناامن در فایل وضعیت، نادیده: ${plan.unsafe.length}`);
    if (dryRun) {
      await Promise.all(Array.from({ length: size - 1 }, async (_, i) => { try { pool[i + 1] = await connect(); } catch (e) { log(`   ↘ اتصال ${i + 2} باز نشد (${e.message})`); } }));
      log(`👁  آزمایشی — چیزی نوشته نشد. اتصال‌های هم‌زمان: ${pool.filter(Boolean).length} از ${size}`);
      return plan;
    }
    const phase = async (name, items, job) => {
      if (!items.length) return;
      const t = Date.now();
      await runPool(items, job, opt);
      log(`   ${name}: ${items.length} در ${((Date.now() - t) / 1000).toFixed(1)} ثانیه`);
    };
    // پوشه‌ها پشت سر هم: والد باید پیش از فرزند باشد.
    for (const d of plan.mkdirs) await runPool([d], (c, n) => c.mkdir(n), { ...opt, size: 1 });
    const put = (c, n) => c.upload(join(dir, n), n);
    await phase('فایل تازه', plan.assets, put);
    await phase('فایل تغییرکرده', plan.other, put);
    await phase('HTML', plan.html, put);
    await phase('حذف', plan.removes, (c, n) => c.remove(n));
    for (const d of plan.rmdirs) await runPool([d], (c, n) => c.rmdir(n), { ...opt, size: 1 });
    const state = JSON.stringify({ description: DESCRIPTION, version: '1.0.0', generatedTime: Date.now(), data: local }, undefined, 4);
    await runPool([STATE_NAME], (c, n) => c.write(n, state), { ...opt, size: 1 });
    log(`✅ سرور همگام شد — ${((Date.now() - t0) / 1000).toFixed(1)} ثانیه، ${pool.filter(Boolean).length} اتصال`);
    return plan;
  } finally {
    for (const c of pool) c?.close();
  }
}

/** اتصال واقعی FTP. خطای ۵۵۰ فقط برای «نیست/از پیش هست» نادیده گرفته می‌شود. */
export function ftpConnector(ftp, { host, user, password, port, secure, dir, certName }) {
  return async () => {
    const client = new ftp.Client(30_000);
    try {
      await client.access({ host, user, password, port, secure, secureOptions: certName ? { servername: certName } : {} });
      await client.cd(dir); // ⚠️ cd و نه ensureDir: پوشه‌ی اشتباه باید خطا بدهد، نه ساخته شود.
    } catch (e) {
      client.close();
      throw e;
    }
    // ⚠️ آپلود و rename یک کار واحدند: اگر پاسخ RNTO گم شود، تکرار rename تنها 550 می‌دهد، ولی تکرار کل کار بی‌خطر است.
    // ⚠️ خطای rename نادیده گرفته نمی‌شود و به «حذف و rename» یا آپلود مستقیم برنمی‌گردیم: هر دو همان پنجره‌ی خرابی را برمی‌گردانند.
    //    اگر هاست نپذیرفت، انتشار قرمز می‌شود و فایل زنده دست‌نخورده می‌ماند.
    const swapIn = async (source, name) => {
      await client.uploadFrom(source, name + TMP_SUFFIX);
      await client.rename(name + TMP_SUFFIX, name);
    };
    const tolerate550 = async (p) => { try { await p; } catch (e) { if (e.code !== 550) throw e; } };
    return {
      async read(name) {
        const chunks = [];
        try {
          await client.downloadTo(new Writable({ write(c, _e, cb) { chunks.push(c); cb(); } }), name);
        } catch (e) {
          if (e.code === 550) return null;
          throw e;
        }
        return Buffer.concat(chunks).toString('utf8');
      },
      upload: (from, name) => swapIn(from, name),
      // فایل وضعیت هم: نسخه‌ی نصفه‌اش JSON خراب است و parseState همه‌ی انتشارهای بعدی را متوقف می‌کرد.
      write: (name, text) => swapIn(Readable.from([Buffer.from(text)]), name),
      remove: (name) => tolerate550(client.send(`DELE ${name}`)),
      mkdir: (name) => tolerate550(client.send(`MKD ${name}`)),
      rmdir: (name) => tolerate550(client.send(`RMD ${name}`)),
      close: () => client.close(),
    };
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env;
  const missing = ['FTP_SERVER', 'FTP_USERNAME', 'FTP_PASSWORD', 'FTP_SERVER_DIR'].filter((k) => !env[k]);
  if (missing.length) {
    console.error(`❌ متغیر محیطی نیست: ${missing.join(', ')}`);
    process.exit(1);
  }
  const ftp = await import('basic-ftp');
  const base = { host: env.FTP_SERVER, user: env.FTP_USERNAME, password: env.FTP_PASSWORD, port: Number(env.FTP_PORT) || 21, secure: (env.FTP_PROTOCOL || 'ftps') !== 'ftp', dir: env.FTP_SERVER_DIR };
  try {
    await sync({
      dir: env.FTP_LOCAL_DIR || 'dist',
      connect: ftpConnector(ftp, { ...base, certName: env.FTP_CERT_NAME }),
      size: Math.max(1, Number(env.FTP_CONNECTIONS) || 6),
      dryRun: process.argv.includes('--dry-run'),
    });
  } catch (e) {
    console.error(`❌ آپلود: ${e.message}${/certificate|self.signed|altname/i.test(`${e.message} ${e.code}`) ? '\n   نام گواهی TLS هاست عوض شده است. اگر هاست سایت را به سرور دیگری برده، نام تازه را در متغیر FTP_CERT_NAME بگذارید؛ اگر نه، آپلود نکنید.' : ''}`);
    process.exit(1);
  }
}
