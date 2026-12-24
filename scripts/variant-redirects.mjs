// scripts/variant-redirects.mjs — نقشه‌ی کامل ۳۰۱ یک build: نشانی‌های قدیمی (دستی) + مدل‌های صفحه‌ی مشترک (وردپرس)
import { readFileSync, existsSync } from 'node:fs';
import { LEGACY_REDIRECTS } from '../src/data/legacy-redirects.mjs';

/**
 * ⚠️ مدلی که صفحه‌ی خودش هم در dist هست خطاست، نه ریدایرکت: Apache صفحه‌ی زنده را به جای دیگر می‌فرستاد. فایل خراب هم خطاست؛
 * نقشه‌ی خالی یعنی پنج نشانی ایندکس‌شده بی‌صدا ۴۰۴ شوند.
 * @param {string} dist
 * @returns {Record<string,string>}
 */
export function allRedirects(dist) {
  const file = `${dist}/variant-redirects.json`;
  const variants = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  for (const [from, to] of Object.entries(variants)) {
    if (!/^\/products\/[a-z0-9-]+$/.test(from) || !/^\/products\/[a-z0-9-]+\/$/.test(String(to))) throw new Error(`variant-redirects.json: «${from}» ← «${to}» شکل درست ندارد.`);
    if (existsSync(`${dist}${from}/index.html`)) throw new Error(`«${from}» هم صفحه دارد هم ریدایرکت به «${to}».`);
    if (!existsSync(`${dist}${to}index.html`)) throw new Error(`مقصد «${to}» (از «${from}») ساخته نشده است.`);
  }
  return { ...LEGACY_REDIRECTS, ...variants };
}
