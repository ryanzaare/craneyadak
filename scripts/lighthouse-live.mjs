#!/usr/bin/env node
// scripts/lighthouse-live.mjs  [--dist dir] [--shard i/n] [--runs 3] [--only /path/ ...]
// ---------------------------------------------------------------------------
// امتیاز Lighthouse *سایت زنده* برای همه‌ی نشانی‌های sitemap، موبایل و دسکتاپ، میانه‌ی چند اجرا. کف: ۰٫۹۹ (کارفرما،
// ۲۳ آذر ۱۴۰۵: «همه‌ی صفحه‌ها دست‌کم ۹۹»).
//
// ⚠️ روی دستگاهی با VPN اجرا نکنید. تونل TCP را همان‌جا می‌بندد (اتصال ۳ms) و Lighthouse رفت‌وبرگشت ۳۳۰ms مسیر را «پاسخ
// کند سرور» می‌شمارد؛ همان صفحه‌ی ۹۹ می‌شود ۸۶ تا ۹۸. اجرای درست: GitHub Actions، گردش‌کار «Lighthouse live».
//
// --dist: همان سنجش روی build پیش از انتشار. گردش‌کار با tc روی loopback رفت‌وبرگشت ۲۰۰ms می‌گذارد؛ بی آن، فونت پیش از اولین
// رسم می‌رسد و پرش چیدمان دیده نمی‌شود (گیت localhost ۱۰۰ می‌داد و سایت زنده ۸۶).
// ---------------------------------------------------------------------------
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { appendFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';

const run = promisify(execFile);
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const LIVE = 'https://craneyadak.com';
const dist = arg('--dist', null);
const ORIGIN = dist ? 'http://127.0.0.1:4173' : LIVE;
if (dist) {
  const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', css: 'text/css', woff2: 'font/woff2', avif: 'image/avif', webp: 'image/webp', png: 'image/png', txt: 'text/plain', xml: 'application/xml' };
  const root = path.resolve(dist);
  createServer((req, res) => {
    let f = path.join(root, decodeURIComponent(new URL(req.url, ORIGIN).pathname));
    if (f.endsWith('/')) f += 'index.html';
    if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404).end(); return; }
    const ext = path.extname(f).slice(1);
    const text = /^(html|js|json|svg|css|txt|xml)$/.test(ext);
    const body = text ? brotliCompressSync(readFileSync(f), { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }) : readFileSync(f);
    res.writeHead(200, { 'content-type': TYPES[ext] ?? 'application/octet-stream', 'content-length': body.length, 'cache-control': 'public, max-age=600', ...(text ? { 'content-encoding': 'br' } : {}) }).end(body);
  }).listen(4173).unref();
}
const [shard, shards] = arg('--shard', '1/1').split('/').map(Number);
const RUNS = Number(arg('--runs', 3));
const only = process.argv.includes('--only') ? process.argv.slice(process.argv.indexOf('--only') + 1) : null;

const urls = only
  ? only.map((p) => ORIGIN + p)
  : [...(await (await fetch(`${ORIGIN}/sitemap-0.xml`)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(LIVE, ORIGIN));
if (urls.length === 0) throw new Error('sitemap خالی است');
const mine = urls.filter((_, i) => i % shards === shard - 1);
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

let bad = 0;
const rows = [];
for (const url of mine) {
  for (const form of ['mobile', 'desktop']) {
    const got = [];
    for (let i = 0; i < RUNS; i++) {
      try {
        const { stdout } = await run('node_modules/.bin/lighthouse', [url, ...(form === 'desktop' ? ['--preset=desktop'] : []), '--quiet', '--chrome-flags=--headless=new --no-sandbox', '--output=json'], { maxBuffer: 1 << 28, timeout: 120_000 });
        const { categories: c, audits: a, runtimeError } = JSON.parse(stdout);
        if (runtimeError || c.performance.score === null) continue;
        const n = (k) => Math.round(a[k]?.numericValue ?? -1);
        /* ⚠️ ۲۷ آذر ۱۴۰۵: /brands/ در CI سه بار best-practices=96 گرفت و روی دستگاه محلی (همان نسخه، همان پرچم‌ها) ۱۰۰؛
           خروجی نمی‌گفت کدام ممیزی. حالا ممیزی‌های رد‌شده‌ی هر دسته‌ی زیر ۱۰۰ چاپ می‌شوند تا LOW بعدی قابل تشخیص باشد. */
        const failed = Object.values(c).filter((x) => x.score < 1).flatMap((x) => x.auditRefs.filter((r) => r.weight > 0 && a[r.id]?.score !== null && a[r.id]?.score < 1).map((r) => r.id));
        got.push({ failed, s: Object.values(c).map((x) => Math.round(x.score * 100)), fcp: n('first-contentful-paint'), lcp: n('largest-contentful-paint'), si: n('speed-index'), tbt: n('total-blocking-time'), cls: +(a['cumulative-layout-shift'].numericValue).toFixed(3), rtt: n('network-rtt'), srv: n('network-server-latency') });
      } catch { /* اجرای شکسته شمرده نمی‌شود؛ بی هیچ اجرای سالم = خطا */ }
    }
    const path = url.replace(ORIGIN, '');
    if (!got.length) { bad++; rows.push(`${form} ${path} بی نتیجه`); console.log(rows.at(-1)); continue; }
    const scores = [0, 1, 2, 3].map((k) => median(got.map((g) => g.s[k])));
    const m = (k) => median(got.map((g) => g[k]));
    const ok = scores.every((s) => s >= 99);
    if (!ok) bad++;
    const fails = [...new Set(got.flatMap((g) => g.failed))].filter((id) => !/^(largest-contentful-paint|first-contentful-paint|speed-index|total-blocking-time|cumulative-layout-shift)$/.test(id));
    rows.push(`${ok ? 'OK ' : 'LOW'} ${form} ${path} ${scores.join('/')} runs=${got.map((g) => g.s[0])} fcp=${m('fcp')} lcp=${m('lcp')} si=${m('si')} tbt=${m('tbt')} cls=${m('cls')} rtt=${m('rtt')} srv=${m('srv')}${!ok && fails.length ? ` audits=${fails.join(',')}` : ''}`);
    console.log(rows.at(-1));
  }
}
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '```\n' + rows.join('\n') + '\n```\n');
process.exitCode = bad ? 1 : 0;
