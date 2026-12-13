// src/lib/faq-answer.test.mts — بخشی از npm run test:prose
import { faqAnswerHtml, faqAnswerText } from './faq-answer.ts';

let failed = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = got === want;
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
  if (!ok) failed++;
};

const raw = 'بله، [فرستنده‌ی L12](/products/saga-saga1-l12-transmitter/) جدا هم هست.';
eq('لینک داخلی <a> می‌شود', faqAnswerHtml(raw), 'بله، <a href="/products/saga-saga1-l12-transmitter/">فرستنده‌ی L12</a> جدا هم هست.');
eq('متن اسکیما بی کروشه و نشانی', faqAnswerText(raw), 'بله، فرستنده‌ی L12 جدا هم هست.');
eq('دو لینک در یک پاسخ', faqAnswerHtml('[الف](/a/) و [ب](/b/)'), '<a href="/a/">الف</a> و <a href="/b/">ب</a>');
eq('پررنگ', faqAnswerHtml('**خیر**؛ ممنوع است'), '<strong>خیر</strong>؛ ممنوع است');
eq('پررنگ در متن اسکیما', faqAnswerText('**خیر**؛ ممنوع است'), 'خیر؛ ممنوع است');
// ورودی خراب
eq('HTML خام خنثی می‌شود', faqAnswerHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
eq('javascript: لینک نمی‌شود', faqAnswerHtml('[بزن](javascript:alert(1))'), '[بزن](javascript:alert(1))');
eq('نشانی //میزبان لینک نمی‌شود', faqAnswerHtml('[بزن](//evil.example/)'), '[بزن](//evil.example/)');
eq('گیومه از href بیرون نمی‌زند', faqAnswerHtml('[الف](/a/"onclick="x)').includes('"onclick'), false);
eq('متن ساده دست نمی‌خورد', faqAnswerHtml('قلمی AA (آلکالاین) [مهم]'), 'قلمی AA (آلکالاین) [مهم]');

if (failed) { console.error(`\n❌ ${failed} آزمون رد شد.`); process.exit(1); }
console.log('✅ پاسخ پرسش‌های متداول');
