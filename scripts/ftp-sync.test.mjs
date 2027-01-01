// scripts/ftp-sync.test.mjs — npm run test:ftp-sync  (بی شبکه؛ سرور ساختگی در حافظه)
// ورودی خراب شناخته‌شده (قاعده‌ی ۶): فایل وضعیت خراب، اتصال قطع‌شونده، سقف اتصال هاست، نام ناامن.
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PENDING, STATE_NAME, TMP_SUFFIX, ftpConnector, isSafeName, parseState, planSync, scanLocal, sync } from './ftp-sync.mjs';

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
ok(parseState(s.files.get(STATE_NAME)).find((r) => r.name === 'index.html')?.hash === PENDING && !s.log.some((l) => l.startsWith('del')), 'پس از شکست: نه حذفی، و وضعیت می‌گوید کدام فایل نامطمئن است');
s = server({ [STATE_NAME]: '{"data":"x"}' });
await throws(() => run(s), /قالب/, 'فایل وضعیت خراب = خطا، نه «سرور خالی»');
await throws(() => parseState('not json'), /JSON|token/i, 'JSON خراب = خطا');
s = server({ [STATE_NAME]: state(old) });
await run(s, { dryRun: true });
ok(s.log.length === 0, 'dry-run هیچ نمی‌نویسد');

// سرور ساختگی بالا آپلود را یک‌جا فرض می‌کند و ftpConnector را دور می‌زند، پس فایل نصفه را نمی‌بیند. این‌جا خود ftpConnector با
// کتابخانه‌ی FTP ساختگی اجرا می‌شود که مثل سرور واقعی تکه‌تکه می‌نویسد.
console.log('تعویض بی فایل نصفه (ftpConnector):');
const fakeFtp = (files, { cut = () => false, rename = () => null } = {}) => {
  const f = { files, sent: [], partial: [] };
  const watch = [...files.keys()];
  const before = new Map(files);
  f.ftp = { Client: class {
    async access() {} async cd() {} close() {}
    async downloadTo(w, n) { if (!files.has(n)) throw Object.assign(new Error('550'), { code: 550 }); await new Promise((r) => w.end(files.get(n), r)); }
    async uploadFrom(src, n) {
      let text = '';
      if (typeof src === 'string') text = readFileSync(src, 'utf8'); else for await (const c of src) text += c;
      f.sent.push(`STOR ${n}`);
      files.set(n, '');
      for (let i = 0; i < text.length; i++) {
        files.set(n, files.get(n) + text[i]);
        await new Promise((r) => setImmediate(r));
        // آنچه بازدیدکننده همین لحظه می‌گیرد: یا نسخه‌ی قدیم کامل یا نسخه‌ی تازه‌ی کامل
        for (const w of watch) if (w === n && files.get(w) !== before.get(w) && files.get(w) !== text) f.partial.push(w);
        if (i === 1 && cut(n, f)) throw new Error('ECONNRESET');
      }
    }
    async rename(a, b) {
      f.sent.push(`RENAME ${a} ${b}`);
      const r = rename(b, f);
      if (r === 'refuse') throw Object.assign(new Error('550 File exists'), { code: 550 });
      if (!files.has(a)) throw Object.assign(new Error('550 No such file'), { code: 550 });
      files.set(b, files.get(a)); files.delete(a);
      if (r === 'lost') throw new Error('ECONNRESET پس از rename');
    }
    async send(c) { f.sent.push(c); if (c.startsWith('DELE ')) files.delete(c.slice(5)); }
  } };
  return f;
};
const live = () => new Map([['index.html', 'OLD-HOME'], ['.htaccess', 'OLD-RULES'], [STATE_NAME, state(old)]]);
const real = (f) => sync({ dir, connect: ftpConnector(f.ftp, { dir: '/' }), log: () => {}, wait: async () => {} });
const leftover = (f) => [...f.files.keys()].filter((k) => k.endsWith(TMP_SUFFIX));
let f = fakeFtp(live());
await real(f);
ok(f.partial.length === 0, `هیچ فایل زنده‌ای هیچ لحظه‌ای نصفه نیست${f.partial.length ? ` — ${[...new Set(f.partial)]}` : ''}`);
ok(f.files.get('index.html') === 'home' && f.files.get('.htaccess') === 'rules' && parseState(f.files.get(STATE_NAME)).length === local.length && leftover(f).length === 0, 'محتوای تازه کامل سر جایش است (HTML، .htaccess، وضعیت) و نام موقتی نمانده');
ok(f.sent.filter((c) => c.startsWith('STOR')).every((c) => c.endsWith(TMP_SUFFIX)), 'هر آپلود، فایل وضعیت هم، با نام موقت است');
let cuts = 0;
let during = null;
f = fakeFtp(live(), { cut: (n, x) => { if (!n.startsWith('index.html') || cuts++) return false; during = x.files.get('index.html'); return true; } });
await real(f);
ok(during === 'OLD-HOME' && f.files.get('index.html') === 'home' && leftover(f).length === 0, 'قطع وسط آپلود: نسخه‌ی قدیم کامل می‌ماند و تلاش دوم درستش می‌کند');
let lost = 0;
f = fakeFtp(live(), { rename: (n) => (n === 'index.html' && !lost++ ? 'lost' : null) });
await real(f);
ok(lost === 2 && f.files.get('index.html') === 'home' && leftover(f).length === 0, 'پاسخ rename گم شد: تکرار کل کار به نتیجه‌ی درست می‌رسد');
f = fakeFtp(live(), { rename: (n) => (n === 'index.html' ? 'refuse' : null) });
await throws(() => real(f), /index\.html.*550/, 'هاست rename را نپذیرد = خطا، نه سکوت');
ok(f.files.get('index.html') === 'OLD-HOME' && !f.sent.some((c) => c.startsWith('DELE')) && parseState(f.files.get(STATE_NAME)).find((r) => r.name === 'index.html')?.hash === PENDING, 'و فایل زنده دست‌نخورده می‌ماند و وضعیت آن را نامطمئن نشان می‌دهد');

// انتشار ناتمام: سرور واقعی‌نما (پوشه‌ها هم) که پس از k فرمان نوشتنی می‌میرد. پس از آن محتوا به نسخه‌ی قبل برمی‌گردد و دوباره
// منتشر می‌شود؛ سرور باید عیناً همان نسخه باشد. k همه‌ی نقطه‌های ممکن را می‌پیماید، نه فقط یک نقطه‌ی دست‌چین.
console.log('ترمیم انتشار ناتمام:');
const makeDist = (files) => { const d = mkdtempSync(join(tmpdir(), 'ftp-v-')); for (const [n, t] of Object.entries(files)) { mkdirSync(join(d, n, '..'), { recursive: true }); writeFileSync(join(d, n), t); } return d; };
const host = () => {
  const h = { files: new Map([['wp.php', 'not ours']]), dirs: new Set(['']), left: Infinity, writes: 0 };
  const parent = (n) => n.split('/').slice(0, -1).join('/');
  const gate = () => { if (h.left-- <= 0) throw new Error('انتشار مرد'); h.writes++; };
  const set = (n, t) => { if (!h.dirs.has(parent(n))) throw new Error(`553 پوشه نیست: ${n}`); h.files.set(n, t); };
  h.connect = async () => ({
    read: async (n) => h.files.get(n) ?? null,
    // دو گام، مثل ftpConnector: مرگ میان آپلود و rename نام موقت جا می‌گذارد.
    upload: async (from, n) => { gate(); set(n + TMP_SUFFIX, readFileSync(from, 'utf8')); gate(); set(n, h.files.get(n + TMP_SUFFIX)); h.files.delete(n + TMP_SUFFIX); },
    write: async (n, t) => { gate(); set(n, t); },
    remove: async (n) => { gate(); h.files.delete(n); },
    mkdir: async (n) => { gate(); if (!h.dirs.has(parent(n))) throw new Error('550'); h.dirs.add(n); },
    rmdir: async (n) => { gate(); if (![...h.files.keys(), ...h.dirs].some((x) => x.startsWith(`${n}/`))) h.dirs.delete(n); },
    close: () => {},
  });
  h.view = () => JSON.stringify([[...h.files].filter(([n]) => n !== STATE_NAME).sort(), [...h.dirs].sort()]);
  return h;
};
const V1 = makeDist({ 'index.html': 'v1', 'keep.txt': 'k', '_astro/a1.js': 'a1', 'saga/index.html': 'saga v1', 'old/x/index.html': 'old' });
const V2 = makeDist({ 'index.html': 'v2', 'keep.txt': 'k', '_astro/a2.js': 'a2', 'saga/index.html': 'saga v2', 'new/y/index.html': 'new' });
const go = (h, d, size = 1) => sync({ dir: d, connect: h.connect, size, log: () => {}, wait: async () => {} });
const clean = async (d) => { const h = host(); await go(h, d); return h; };
const want1 = (await clean(V1)).view();
const probe = await clean(V1); probe.writes = 0; await go(probe, V2);
const want2 = probe.view();
const steps = probe.writes;
const wrong = { back: [], again: [], red: [] };
for (let k = 0; k < steps; k++) {
  for (const [name, target, want] of [['back', V1, want1], ['again', V2, want2]]) {
    const h = await clean(V1);
    h.left = k;
    try { await go(h, V2); wrong.red.push(k); } catch { /* همین را می‌خواهیم */ }
    h.left = Infinity;
    try { await go(h, target); if (h.view() !== want) wrong[name].push(k); } catch (e) { wrong[name].push(`${k}: ${e.message}`); }
  }
}
ok(steps > 8 && wrong.red.length === 0, `مرگ در هر یک از ${steps} گام، انتشار را قرمز می‌کند`);
ok(wrong.back.length === 0, `پس از مرگ در هر گام، برگشت به نسخه‌ی قبل سایت را عیناً همان می‌کند${wrong.back.length ? ` — غلط در گام ${wrong.back.join('، ')}` : ''}`);
ok(wrong.again.length === 0, `پس از مرگ در هر گام، انتشار دوباره‌ی همان نسخه کاملش می‌کند${wrong.again.length ? ` — غلط در گام ${wrong.again.join('، ')}` : ''}`);
// دو مرگ پشت سر هم با ۶ اتصال هم‌زمان (V1 سالم ← V2 می‌میرد ← V3 می‌میرد ← برگشت به V1)
const V3 = makeDist({ 'index.html': 'v3', 'keep.txt': 'k3', 'saga/index.html': 'saga v1', 'new/z/index.html': 'z' });
const twice = [];
for (let a = 0; a < steps; a++) for (let b = 0; b < steps; b++) {
  const h = await clean(V1);
  for (const [k, d] of [[a, V2], [b, V3]]) { h.left = k; await go(h, d, 6).catch(() => {}); }
  h.left = Infinity;
  await go(h, V1, 6).catch((e) => twice.push(e.message));
  if (h.view() !== want1) twice.push(`${a}/${b}`);
}
ok(twice.length === 0, `دو مرگ پشت سر هم با ۶ اتصال (${steps * steps} ترکیب): برگشت باز درست است${twice.length ? ` — ${twice.slice(0, 5).join('، ')}` : ''}`);
rmSync(V3, { recursive: true });
const idle = await clean(V1); idle.writes = 0; await go(idle, V1);
ok(idle.writes === 1, 'انتشار بی‌تغییر فقط وضعیت نهایی را می‌نویسد، نه «قصد» اضافه');
for (const d of [V1, V2]) rmSync(d, { recursive: true });

rmSync(join(dir, 'index.html'));
await throws(() => run(server()), /index\.html/, 'dist بی صفحه‌ی اصلی آپلود نمی‌شود');
rmSync(dir, { recursive: true });

if (failed) { console.error(`\n❌ ${failed} آزمون ftp-sync شکست خورد.`); process.exit(1); }
console.log('\n✅ همه‌ی آزمون‌های ftp-sync گذشت.');
