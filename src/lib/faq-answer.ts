// src/lib/faq-answer.ts
// ---------------------------------------------------------------------------
// پاسخ پرسش‌های متداول در وردپرس متن ساده است، نه HTML — ولی نویسنده در فایل محتوا لینک Markdown می‌گذارد.
// ⚠️ تا ۲۲ آذر ۱۴۰۵ همان متن خام روی سایت می‌رفت: خریدار «[صفحه‌ی گیرنده](/products/…)» می‌دید، لینک داخلی کار نمی‌کرد و
// FAQPage هم همین را به گوگل می‌داد. حدود یازده صفحه ماه‌ها چنین بود و هیچ نگهبانی نمی‌دید.
// فقط لینک داخلی («/…») و پررنگ پشتیبانی می‌شود؛ هر چیز دیگر escape می‌ماند، چون خروجی به set:html می‌رود.
// ---------------------------------------------------------------------------

const LINK = /\[([^\]]+)\]\((\/(?!\/)[^\s()"'<>&]*)\)/g;
const BOLD = /\*\*([^*]+)\*\*/g;

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** پاسخ برای نمایش. ورودی اول escape می‌شود، بعد نشانه‌گذاری مجاز تبدیل می‌شود. */
export const faqAnswerHtml = (answer: string): string =>
  escapeHtml(answer).replace(LINK, '<a href="$2">$1</a>').replace(BOLD, '<strong>$1</strong>');

/** پاسخ برای JSON-LD: همان جمله، بی نشانه‌گذاری. */
export const faqAnswerText = (answer: string): string => answer.replace(LINK, '$1').replace(BOLD, '$1');
