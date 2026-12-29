import { schemaSku } from './schema-sku.ts';

let bad = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = got === want;
  if (!ok) bad++;
  console.log(`${ok ? '✅' : '❌'} ${name}${ok ? '' : ` — ${JSON.stringify(got)}`}`);
};
eq('خراب واقعی: فاصله خط تیره می‌شود', schemaSku('SAGA1-L12 TX'), 'SAGA1-L12-TX');
eq('فاصله‌ی چندتایی و دو سر', schemaSku('  SH 5025  20 '), 'SH-5025-20');
eq('کد سالم دست نمی‌خورد', schemaSku('XACA271'), 'XACA271');
eq('رقم فارسی لاتین می‌شود', schemaSku('L۱۲'), 'L12');
eq('نویسه‌ی پنهان جهت', schemaSku('\u200eXACA49\u200f'), 'XACA49');
eq('کد فارسی = بی کد', schemaSku('کد ۱۲'), null);
eq('خالی', schemaSku(''), null);
eq('null', schemaSku(null), null);
if (bad) { console.error(`❌ ${bad} آزمون کد اسکیما رد شد.`); process.exit(1); }
console.log('همه‌ی آزمون‌های کد اسکیما گذشت.');
