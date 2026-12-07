// scripts/check-honeypot.mjs — تله‌ی ضداسپم نباید با تکمیل خودکار پر شود.
//
// ⚠️ ۱۷ آذر ۱۴۰۵: ثبت‌نام یک کاربر واقعی با «ارسال نامعتبر» رد شد. مرورگر یا
// مدیر رمز فیلد پنهان `website` را پر کرده بود (`autocomplete="off"` را
// نادیده می‌گیرند). فرم تماس در همین حالت «موفق» جعلی برمی‌گرداند، یعنی
// درخواست مشتری بی‌صدا گم می‌شود. فیلد `readonly` را تکمیل خودکار پر
// نمی‌کند؛ رباتی که مستقیم POST می‌زند همچنان گیر می‌افتد.
import { readFileSync, readdirSync } from 'node:fs';

const unguarded = (src) =>
  (src.match(/<input\b[^>]*\bname="website"[^>]*>/g) ?? []).filter((tag) => !/\sreadonly\b/.test(tag));

// خودآزمون: ورودی خرابِ شناخته‌شده باید گرفته شود.
if (unguarded('<input type="text" name="website" autocomplete="off" />').length !== 1 || unguarded('<input name="website" readonly />').length !== 0) {
  console.error('❌ خودآزمون check-honeypot شکست خورد.');
  process.exit(1);
}

let found = 0;
const bad = [];
for (const file of readdirSync('src', { recursive: true })) {
  if (!file.endsWith('.astro')) continue;
  const src = readFileSync(`src/${file}`, 'utf8');
  found += (src.match(/name="website"/g) ?? []).length;
  if (unguarded(src).length) bad.push(file);
}
if (bad.length || !found) {
  console.error(`❌ تله‌ی ضداسپم بی readonly: ${bad.join('، ') || 'هیچ فیلدی پیدا نشد'}`);
  process.exit(1);
}
console.log(`✅ تله‌ی ضداسپم: ${found} فیلد، همه readonly.`);
