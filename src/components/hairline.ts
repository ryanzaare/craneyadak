// src/components/hairline.ts
// ---------------------------------------------------------------------------
// شبکه‌ی کارت‌های صفحه‌ی اصلی. ⚠️ طرح v3 (۸ آذر ۱۴۰۵، کارفرما: «سایت مدرن به نظر نمی‌رسد»): پیش‌تر «خط مو» سوئیسی بود
// (`gap-px` روی زمینه‌ی steel-200) و صفحه‌ی اصلی شکل صفحه‌گسترده می‌گرفت. حالا کارت‌های جدا ۱۲px با فاصله‌ی واقعی؛
// نام توابع ماند تا مصرف‌کننده‌ها دست نخورند. منطق «آخرین خانه بقیه‌ی ردیف را پر می‌کند» هنوز لازم است: یک کارت
// تنها در ردیف آخر چهارستونه، سه‌چهارم ردیف را خالی می‌گذاشت.
// (پیشینه — خط مو: `gap-px` روی زمینه‌ی steel-200 خطوط ۱px را می‌ساخت.)
// ⚠️ دامِ این تکنیک: هر خانه‌ی خالی ردیف آخر، یک لکه‌ی خاکستری است (۳ نشان در شبکه‌ی ۴ستونه — اسکرین‌شات فاز ۳؛
// ۱ دسته‌ی دارای کالا در ۴ ستون = سه‌چهارم ردیف خاکستری). پس ستون‌ها از روی تعداد، و آخرین خانه بقیه‌ی ردیف را می‌گیرد.
// کلاس‌ها لفظی‌اند: Tailwind فقط رشته‌ی کامل را در سورس می‌بیند.
// ---------------------------------------------------------------------------
const LG_COLS = ['', 'lg:grid-cols-1', 'lg:grid-cols-2', 'lg:grid-cols-3', 'lg:grid-cols-4'];
const LG_SPAN = ['', 'lg:col-span-1', 'lg:col-span-2', 'lg:col-span-3', 'lg:col-span-4'];

/** کلاس ظرف: ۱ ستون موبایل، ۲ از sm، تا ۴ از lg. */
export function hairlineGrid(n: number): string {
  return ['grid gap-3 md:gap-4', n >= 2 ? 'sm:grid-cols-2' : '', LG_COLS[Math.min(Math.max(n, 1), 4)]].join(' ');
}

/** کلاس خانه‌ی i از n: آخرین خانه بقیه‌ی ردیف ناقص را پر می‌کند. */
export function hairlineCell(i: number, n: number): string {
  const card = 'bg-white rounded-xl border border-steel-200';
  if (i !== n - 1) return card;
  const out = [card];
  if (n > 1 && n % 2 === 1) out.push('sm:col-span-2');
  const cols = Math.min(n, 4);
  const lastRow = n % cols || cols;
  out.push(LG_SPAN[cols - lastRow + 1]!);
  return out.join(' ');
}
