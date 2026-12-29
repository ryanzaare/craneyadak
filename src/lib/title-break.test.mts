import { splitTitle } from './title-break.ts';

let bad = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? '✅' : '❌'} ${name}${ok ? '' : ` — ${JSON.stringify(got)}`}`);
};

const real = 'تسمه باربرداری، شگل و اسلینگ جرثقیل';
const halves = splitTitle(real);
eq('عنوان واقعی خراب‌شده دو نیمه می‌شود', halves?.length, 2);
eq('چسباندن دو نیمه همان عنوان است، با فاصله‌ی میان واژه‌ها', halves?.join(''), real);
eq('هر نیمه در یک خط جا می‌گیرد', halves?.every((h) => h.trim().length <= 24), true);
eq('عنوان کوتاه دست نمی‌خورد', splitTitle('قلاب جرثقیل سقفی'), null);
eq('عنوان بلند سه‌خطی دست نمی‌خورد', splitTitle('الف '.repeat(15)), null);
eq('یک واژه‌ی بلند بی فاصله', splitTitle('ا'.repeat(35)), null);
eq('نیمه‌ی بلندتر از یک خط رد می‌شود', splitTitle(`${'ا'.repeat(30)} بپتث`), null);
eq('خالی', splitTitle(''), null);
eq('عنوان ۳۰ نویسه‌ای با حد پیش‌فرض دست نمی‌خورد', splitTitle('قطعات جرثقیل سقفی بر اساس برند'), null);
eq('همان عنوان با حد ۲۸ می‌شکند', splitTitle('قطعات جرثقیل سقفی بر اساس برند', 28)?.join(''), 'قطعات جرثقیل سقفی بر اساس برند');
eq('خط اول با «و» تمام نمی‌شود', splitTitle('استعلام قیمت و مشاوره فنی قطعات', 28), ['استعلام قیمت ', 'و مشاوره فنی قطعات']);

if (bad) { console.error(`❌ ${bad} آزمون شکست عنوان رد شد.`); process.exit(1); }
console.log('همه‌ی آزمون‌های شکست عنوان گذشت.');
