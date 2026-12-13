// src/lib/home-text.ts — منطق خالص متن‌های صفحه‌ی اصلی (آزمون‌پذیر بی شبکه: home-text.test.mts).

/** نشانه‌ی {name} را با شمار زنده پر می‌کند. نشانه‌ی ناشناس خطاست: «{catgories}» نباید روی سایت دیده شود. */
export function fillText(text: string, counts: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => {
    if (!(k in counts)) throw new Error(`[home-content] نشانه‌ی ناشناس {${k}} در متن صفحه‌ی اصلی؛ مجازها: ${Object.keys(counts).map((n) => `{${n}}`).join(' ')}`);
    return counts[k]!;
  });
}

/** نام کوتاه کالا برای پیوند هیرو: تا پایان نخستین کد مدل («گیرنده ریموت ساگا L6B (رسیور…)» ← «گیرنده ریموت ساگا L6B»). */
export function shortProductName(name: string): string {
  return name.match(/^.*?[A-Za-z]+-?\d+[A-Za-z]*/)?.[0] ?? name;
}
