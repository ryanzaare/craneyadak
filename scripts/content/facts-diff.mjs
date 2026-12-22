#!/usr/bin/env node
/**
 * نگهبان بازنویسی متن: چه واقعیتی از نسخه‌ی قبلی گم یا به نسخه‌ی تازه افزوده شده است؟ (کارفرما، ۱ دی ۱۴۰۵)
 *
 * چرا: کارفرما خواست متن‌ها طبیعی‌تر شوند، ولی نگران بود عبارت جستجو یا داده‌ی فنی از دست برود. بازنویسی جمله را عوض می‌کند؛
 * عدد، کد، لینک، سرتیتر، عبارت کلیدی، ردیف جدول، هشدار ایمنی و «نه» نباید بی‌خبر عوض شوند. این ابزار فهرست تفاوت را می‌دهد؛
 * تصمیم با نویسنده است، پس قاعده‌ی build نیست. راهنما: docs/persian-writing-guide.md
 *
 * node scripts/content/facts-diff.mjs content/articles/x/index.md          نسخه‌ی کاری در برابر HEAD
 * node scripts/content/facts-diff.mjs old.md new.md                        دو فایل
 * node scripts/content/facts-diff.mjs --self-test
 * خروج ۱ = چیزی کم یا زیاد شده؛ هر سطر باید دلیل داشته باشد.
 */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const FA = '۰۱۲۳۴۵۶۷۸۹', AR = '٠١٢٣٤٥٦٧٨٩';
export const norm = (s) => s.replace(/[۰-۹]/g, (d) => FA.indexOf(d)).replace(/[٠-٩]/g, (d) => AR.indexOf(d)).replace(/٫/g, '.').replace(/٬/g, '')
  .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[أإآ]/g, 'ا').replace(/[\u200c\u200f\u200e\u0654\u064b-\u0652]/g, (c) => (c === '\u200c' ? ' ' : '')).replace(/[ \t]+/g, ' ');

const words = 'صفر یک دو سه چهار پنج شش هفت هشت نه ده یازده دوازده'.split(' ');
const units = 'کلید|پله|سرعت|ترمینال|خروجی|باتری|گروه|صدا|ثانیه|دقیقه|ساعت|ماه|روز|سال|متر|تن|کیلوگرم|گرم|آمپر|ولت|رله|حرکت|فیوز';

export function facts(md) {
  const [, fm = '', body = md] = md.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  const F = {}, add = (k, v) => { (F[k] ??= []).push(v.trim()); };
  const links = [...body.matchAll(/\]\(([^)\s]+)/g)].map((m) => m[1]);
  for (const l of links) add('لینک و تصویر', l);
  const text = norm(body.replace(/\]\([^)]*\)/g, ']').replace(/\{nav="[^"]*"\}/g, ''));
  for (const m of text.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)) add('عدد', m[0]);
  for (const m of text.matchAll(new RegExp(`(?<![\\p{L}])(${words.join('|')}) (${norm(units)})(?![\\p{L}])`, 'gu'))) if (m[1] !== 'یک') add('عدد به حروف', m[0]);
  for (const m of text.matchAll(/[A-Za-z][A-Za-z0-9/.\-]*/g)) add('کد و واژه‌ی لاتین', m[0].replace(/[.\-]$/, ''));
  for (const m of body.matchAll(/^#{2,3} (.+?)(?: \{.*\})?$/gm)) add('سرتیتر', norm(m[1]));
  for (const m of body.matchAll(/^\|(?!\s*-)(.+)\|$/gm)) add('ردیف جدول', norm(m[1].split('|')[0]));
  for (const m of body.matchAll(/^:::callout (\w+ .+)$/gm)) add('هشدار', norm(m[1]));
  // «نباید»، «ممنوع»، «قطع کنید»…: شمار این واژه‌ها با بازنویسی جابه‌جا می‌شود؛ کم شدنش یعنی شاید یک هشدار نرم شده است.
  for (const m of text.matchAll(/(?<!\p{L})(نباید|نکنید|نزنید|نروید|ممنوع|خطر\p{L}*|قطع کنید|متوقف کنید|برق ?کار|قلاب خالی|قلاب خالی باشد|نیست|ندارد)(?!\p{L})/gu)) add('نفی و ایمنی', m[1]);
  const kw = [fm.match(/^primaryKeyword: (.+)$/m)?.[1], ...(fm.match(/^secondaryKeywords: \[(.*)\]$/m)?.[1].split(',') ?? [])].filter(Boolean).map((k) => norm(k).trim());
  for (const k of kw) { const n = norm(text).split(k).length - 1; add('عبارت کلیدی در متن', n ? k : `${k} (در متن نیست)`); }
  return F;
}

export function diff(a, b) {
  const A = facts(a), B = facts(b), out = [];
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const c = new Map(); for (const v of A[k] ?? []) c.set(v, (c.get(v) ?? 0) - 1); for (const v of B[k] ?? []) c.set(v, (c.get(v) ?? 0) + 1);
    // تکرار کمتر یک عدد یا کد طبیعی است؛ فقط ناپدید شدن کامل یا پیدا شدن تازه گزارش می‌شود. ردیف‌ها و نفی‌ها شمرده می‌شوند.
    const counted = ['ردیف جدول', 'هشدار', 'نفی و ایمنی'].includes(k);
    for (const [v, n] of c) {
      const inA = (A[k] ?? []).includes(v), inB = (B[k] ?? []).includes(v);
      if (n < 0 && (counted || !inB)) out.push(`− ${k}: ${v}${counted && inB ? ` (${n})` : ''}`);
      if (n > 0 && !inA) out.push(`+ ${k}: ${v}`);
    }
  }
  return out;
}

function selfTest() {
  const good = `---\nprimaryKeyword: ریموت ساگا\nsecondaryKeywords: [برد ریموت]\n---\n## باتری {nav="ب"}\nریموت ساگا دو باتری AA دارد؛ برق را ۲۰ ثانیه قطع کنید. [گیرنده](/products/x/) برد ریموت\n\n| نشانه | علت |\n|---|---|\n| قرمز | کلید |\n\n:::callout danger اول ایمنی\nقلاب خالی باشد.\n:::\n`;
  const bad = { 'عدد عوض شده': [/۲۰/, '۳۰'], 'لینک گم شده': ['[گیرنده](/products/x/)', 'گیرنده'], 'کد گم شده': ['AA ', ''], 'سرتیتر عوض شده': ['## باتری', '## انرژی'], 'ردیف جدول گم شده': ['| قرمز | کلید |\n', ''], 'هشدار گم شده': ['danger اول ایمنی', 'info نکته'], 'عبارت کلیدی گم شده': [' برد ریموت\n\n', '\n\n'], 'عدد حرفی گم شده': ['دو باتری', 'باتری'], 'ایمنی نرم شده': ['قطع کنید', 'بررسی کنید'], 'عدد ساختگی': ['دارد؛', 'دارد و ۲٫۴ ولت؛'] };
  let fail = 0; const ok = (n, c) => { if (!c) { fail++; console.error('✗', n); } else console.log('✓', n); };
  ok('متن یکسان = بی تفاوت', diff(good, good).length === 0);
  ok('جمله‌بندی تازه با همان داده = بی تفاوت', diff(good, good.replace('ریموت ساگا دو باتری AA دارد؛ برق را ۲۰ ثانیه قطع کنید.', 'در ریموت ساگا دو باتری AA می‌رود. برق را 20 ثانیه قطع کنید.')).length === 0);
  for (const [n, [f, t]] of Object.entries(bad)) { const b = good.replace(f, t); ok(`خراب: ${n}`, b !== good && diff(good, b).length > 0); }
  process.exit(fail ? 1 : 0);
}

if (process.argv[1]?.endsWith('facts-diff.mjs')) {
  const [a, b] = process.argv.slice(2);
  if (a === '--self-test') selfTest();
  else if (!a) { console.error('استفاده: node scripts/content/facts-diff.mjs <فایل> [فایل تازه] | --self-test'); process.exit(2); }
  else {
    const o = diff(b ? readFileSync(a, 'utf8') : execFileSync('git', ['show', `HEAD:${a}`], { encoding: 'utf8' }), readFileSync(b ?? a, 'utf8'));
    console.log(o.length ? o.join('\n') : 'هیچ واقعیتی کم یا زیاد نشده است.'); process.exit(o.length ? 1 : 0);
  }
}
