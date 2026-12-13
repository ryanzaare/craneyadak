// scripts/ftp-sync.test.mjs — npm run test:ftp-sync  (بی شبکه؛ سرور ساختگی در حافظه)
// ورودی خراب شناخته‌شده (قاعده‌ی ۶): فایل وضعیت خراب، اتصال قطع‌شونده، سقف اتصال هاست، نام ناامن.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { STATE_NAME, isSafeName, parseState, planSync, scanLocal, sync } from './ftp-sync.mjs';

let failed = 0;
const ok = (cond, name) => { console.log(`  ${cond ? '✓' : '✗'} ${name}`); if (!cond) failed++; };
const throws = async (fn, re, name) => { try { await fn(); ok(false, `${name} (خطا نداد)`); } catch (e) { ok(re.test(e.message), `${name}${re.test(e.message) ? '' : ` — ${e.message}`}`); } };

const dir = mkdtempSync(join(tmpdir(), 'ftp-sync-'));
const put = (n, t) => { mkdirSync(join(dir, n, '..'), { recursive: true }); writeFileSync(join(dir, n), t); };
put('index.html', 'home'); put('.htaccess', 'rules'); put('_astro/new.avif', 'img'); put('about/index.html', 'about'); put('a/b/c.txt', 'deep'); put('same.txt', 'same');
const local = scanLocal(dir);
const rec = (n) => local.find((r) => r.name === n);

// سرور ساختگی: فایل‌ها در Map؛ ترتیب رویدادها ثبت می‌شود.
const server = (files = {}, { maxConn = 99, failOn = () => false } = {}) => {
  const s = { files: new Map(Object.entries(files)), log: [], open: 0, peak: 0 };
  s.connect = async () => {
    if (s.open >= maxConn) throw new Error('421 Too many connections');
    s.open++; s.peak = Math.max(s.peak, s.open);
    let live = true;
    const act = async (op, n, fn) => {
      await new Promise((r) => setTimeout(r, 1));
      if (!live) throw new Error('closed');
      if (failOn(op, n, s)) throw new Error('426 Connection closed');
      s.log.push(`${op} ${n}`); return fn?.();
    };
    return {
      read: async (n) => s.files.get(n) ?? null,
      upload: (_f, n) => act('put', n, () => s.files.set(n, 'x')),
      write: (n, t) => act('state', n, () => s.files.set(n, t)),
      remove: (n) => act('del', n, () => s.files.delete(n)),
      mkdir: (n) => act('mkd', n), rmdir: (n) => act('rmd', n),
      close: () => { if (live) { live = false; s.open--; } },
    };
  };
  return s;
};
const state = (data) => JSON.stringify({ description: 'd', version: '1.0.0', generatedTime: 1, data });
const run = (s, o = {}) => sync({ dir, connect: s.connect, log: () => {}, wait: async () => {}, ...o });

console.log('نقشه:');
ok(local.some((r) => r.name === '.htaccess'), 'فایل مخفی .htaccess در فهرست هست (بی آن ۳۰۱ و ۴۰۴ از کار می‌افتد)');
const old = [{ type: 'folder', name: 'about' }, { type: 'file', name: 'about/index.html', size: 1, hash: 'old' }, rec('same.txt'), { type: 'folder', name: 'gone' }, { type: 'folder', name: 'gone/x' }, { type: 'file', name: 'gone/x/i.html', size: 1, hash: 'z' }, { type: 'file', name: '../wp-config.php', size: 1, hash: 'z' }, { type: 'file', name: 'a\r\nDELE b', size: 1, hash: 'z' }];
const plan = planSync(local, old);
ok(JSON.stringify(plan.html.sort()) === '["about/index.html","index.html"]' && plan.same === 1, 'فقط تغییرکرده و تازه آپلود می‌شود');
ok(JSON.stringify(plan.removes) === '["gone/x/i.html"]' && plan.unsafe.length === 2, '«..» و CR/LF در فایل وضعیت هرگز حذف یا فرمان نمی‌شود');
ok(JSON.stringify(plan.rmdirs) === '["gone/x","gone"]' && plan.mkdirs.indexOf('a') < plan.mkdirs.indexOf('a/b'), 'پوشه: فرزند پیش از والد حذف، والد پیش از فرزند ساخته');
ok(!isSafeName('/etc') && !isSafeName('a//b') && !isSafeName('') && isSafeName('تماس-با-ما/index.html'), 'نام امن: فارسی بله، مطلق و خالی نه');

console.log('اجرا:');
let s = server({ [STATE_NAME]: state(old), 'same.txt': 's', 'wp.php': 'not ours' });
await run(s);
const at = (x) => s.log.findIndex((l) => l === x);
ok(at('put _astro/new.avif') < at('put index.html') && at('put index.html') < at('del gone/x/i.html') && s.log.at(-1) === `state ${STATE_NAME}`, 'ترتیب: فایل تازه ← HTML ← حذف ← وضعیت');
ok(s.files.has('wp.php') && s.open === 0, 'فایل ناشناس هاست دست نمی‌خورد؛ همه‌ی اتصال‌ها بسته می‌شوند');
const again = await run(s);
ok(again.assets.length + again.other.length + again.html.length + again.removes.length === 0, 'اجرای دوم هیچ کاری ندارد (قالب وضعیت خودسازگار است)');
s = server({}, { maxConn: 2 });
await run(s, { size: 6 });
ok(s.peak === 2 && s.files.has('index.html'), 'سقف ۲ اتصال هاست: با همان دو تا کامل می‌شود');
let n = 0;
s = server({}, { failOn: (op, f) => op === 'put' && f === 'index.html' && n++ < 2 });
await run(s);
ok(s.files.has('index.html') && n === 3, 'قطع اتصال: دوباره وصل می‌شود و همان فایل را می‌فرستد');
s = server({ [STATE_NAME]: state(old) }, { failOn: (op, f) => op === 'put' && f === 'index.html' });
await throws(() => run(s), /index\.html/, 'شکست دائمی یک فایل = خطا');
ok(s.files.get(STATE_NAME) === state(old) && !s.log.some((l) => l.startsWith('del')), 'پس از شکست: نه حذفی، نه وضعیت تازه');
s = server({ [STATE_NAME]: '{"data":"x"}' });
await throws(() => run(s), /قالب/, 'فایل وضعیت خراب = خطا، نه «سرور خالی»');
await throws(() => parseState('not json'), /JSON|token/i, 'JSON خراب = خطا');
s = server({ [STATE_NAME]: state(old) });
await run(s, { dryRun: true });
ok(s.log.length === 0, 'dry-run هیچ نمی‌نویسد');
rmSync(join(dir, 'index.html'));
await throws(() => run(server()), /index\.html/, 'dist بی صفحه‌ی اصلی آپلود نمی‌شود');
rmSync(dir, { recursive: true });

if (failed) { console.error(`\n❌ ${failed} آزمون ftp-sync شکست خورد.`); process.exit(1); }
console.log('\n✅ همه‌ی آزمون‌های ftp-sync گذشت.');
