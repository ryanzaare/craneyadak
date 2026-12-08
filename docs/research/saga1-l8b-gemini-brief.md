# SAGA1-L8B — تصویرها، روش دور سوم (۱۷ آذر ۱۴۰۵)

**خواسته‌ی کارفرما/مدیرعامل:** بریدن عکس خودمان کافی نیست (دوربین و زاویه خوب نیست)؛ تصویر باید با کیفیت و زاویه‌ی
استودیویی ساخته شود. قاعده‌ی ۹ این را مجاز می‌کند **به شرط وفاداری کامل** به هندسه، دکمه، رنگ و برچسب.
ما فقط مدل با شستی استارت سبز می‌فروشیم.

## تقسیم کار
1. **Gemini فقط محصول تنها می‌سازد:** یک دستگاه، نمای روبه‌رو، زمینه‌ی سفید، بی لوگو و بی متن.
2. **دستیار هر رندر را کنار عکس واقعی می‌سنجد**؛ برچسب سیم‌بندیِ واقعی را روی آن می‌نشاند و لوگو
   (`public/logo.png`)، متن، جدول و قاب را می‌افزاید (چیدمان نمونه‌ی تأییدشده‌ی تبلیغ ست).

چرا: در دور دوم Gemini صحنه‌ی چندقطعه‌ای، برچسب، سیم‌ها و لوگو را ساختگی کشید؛ فقط دستک تنها از عکس روبه‌روی صاف
(تصویر ۳) وفادار ماند.

## رندرهای لازم
**R1، دستک — فقط P5 (`09.45.12`) پیوست شود**
```text
Create a studio product photo of the MIDDLE device in my photo only. This is a real product that a buyer must recognise, so copy it exactly: body outline with the pointed top tip and the recessed bottom bay, button count and position, colours (blue body, dark red stop button), every printed word.
Straight front view, upright, centred, whole device visible. The lamp marked IND is off (grey).
Pure white background, soft studio light, one soft shadow.
No logo, no added text, no arrows, no lines, no hand, no strap, no other object. Square, highest resolution.
```
**R2، گیرنده — P1 (`09.44.58`) و P9 (`09.45.20`) پیوست شوند**
```text
Create a studio product photo of the grey-blue receiver only. Copy the real housing exactly: same outline with the side notches, the threaded bolts with nuts, black rubber mounts behind, black cable gland at the bottom. Do not turn it into a box with mounting ears or hex screws. The antenna socket on the front face near the top is empty; do not add an antenna.
Straight front view, upright, centred.
Leave the white wiring label plate completely BLANK, same size and position. I add the real label myself.
Keep the CE sticker and the red sticker AC220V(50 ~ 60Hz).
Pure white background, soft studio light, one soft shadow. No logo, no cable coil, no other object. Square, highest resolution.
```

## عکس واقعی می‌ماند (Gemini سیم و نوشته را می‌سازد)
محتویات جعبه (P7)، برچسب جعبه (P4)، برچسب کانال پشت دستک (P5)، سرسیم‌ها (P8)، دستک در دست (P2). عکس بهتر این‌ها
فقط با عکاسی دوباره به دست می‌آید: کاغذ سفید زیر قطعه، نور پنجره، بی فلاش، گوشی صاف از روبه‌رو با زوم ۲ برابر،
هر عکس یک قطعه، انتقال با کابل یا AirDrop (فایل‌های فعلی حدود ۸۰۰×۱۰۸۰ پیکسل‌اند).

محفظه‌ی باتری و داخل گیرنده روی سایت نمی‌رود (تصمیم کارفرما).

## تصویرهای نهایی
| تصویر | جای صفحه | نام فایل | از |
|---|---|---|---|
| ۱ | ست، گالری ۱ | `saga1-l8b-saga-studio-01.jpg` | R1 + R2 |
| ۲ | ست، گالری ۲ | `saga1-l8b-saga-box-contents-02.jpg` | عکس P7 |
| ۳ | ست، میان متن | `saga1-l8b-saga-key-map-03.jpg` | R1 |
| ۴ | ست، میان متن | `saga1-l8b-saga-box-label-04.jpg` | عکس P4 |
| ۵ | ست، میان متن | `saga1-l8b-vs-l10-05.jpg` | R1 + R2 + عکس L10 خودمان |
| ۶ | ست، پایان | `saga1-l8b-saga-ad-06.jpg` | R1 + R2 |
| ۷ | فرستنده، گالری ۱ | `saga1-l8b-transmitter-photo-01.jpg` | R1 |
| ۸ | فرستنده، گالری ۲ | `saga1-l8b-transmitter-side-02.jpg` | عکس P3 |
| ۹ | فرستنده، میان متن | `saga1-l8b-transmitter-channel-map-03.jpg` | عکس P5 |
| ۱۰ | فرستنده، میان متن | `saga1-l8b-transmitter-in-hand-04.jpg` | عکس P2 |
| ۱۱ | فرستنده، پایان | `saga1-l8b-transmitter-ad-05.jpg` | R1 |
| ۱۲ | گیرنده، گالری ۱ | `saga1-l8b-receiver-antenna-01.jpg` | عکس P6 |
| ۱۳ | گیرنده، گالری ۲ | `saga1-l8b-receiver-label-02.jpg` | R2 |
| ۱۴ | گیرنده، میان متن | `saga1-l8b-receiver-cable-ends-03.jpg` | عکس P8 |
| ۱۵ | گیرنده، پایان | `saga1-l8b-receiver-ad-05.jpg` | R2 |
| ✅ | گیرنده، میان متن | `saga1-l8b-receiver-wire-diagram-04.jpg` | ساخته شد (از برچسب قطعه‌ی ما) |

تصویرهای ۱۱ و ۱۵ فقط اگر فروش جداگانه‌ی فرستنده و گیرنده تأیید شود. متن تبلیغ‌ها:
- ۶: «۶ کلید برای ۳ حرکت جرثقیل» / «ریموت ساگا L8B» / IP65، برد تا ۱۰۰ متر، توقف اضطراری.
- ۱۱: «دستک ساگا L8B لازم دارید؟» / «شماره کانال پشت دستک را بفرستید».
- ۱۵: «گیرنده ساگا L8B لازم دارید؟» / «شماره کانال پشت دستک را بفرستید».

## سنجش هر رندر
تعداد، رنگ و برچسب دکمه‌ها؛ شکل بدنه، پیچ و گلند؛ نوشته‌ی روی قطعه حرف‌به‌حرف. هر تفاوت = رد.

## افزوده‌ها (دستیار می‌سازد)
| افزوده | صفحه | شرط |
|---|---|---|
| نمودار مراحل جفت کردن L8B | راهنمای جفت کردن | دفترچه ص ۸؛ ترتیب کلیدها برعکس L10/L12 |
| جدول وضعیت‌های چراغ و عیب | ست و فرستنده | دفترچه ص ۱۰ و ۱۱ |
| جدول ولتاژ | گیرنده | قطعه‌ی ما AC220V است؛ ولتاژهای دیگر فقط اگر عرضه شوند |
| مقایسه با تله‌کرین F21-E1B | ست | فقط پس از خواندن مشخصات از سازنده‌ی تله‌کرین |

## تاریخچه
- دور اول: از دو عکس دانلودی؛ قطعه‌ی دیگری بود. رد.
- دور دوم (`l8b-photos/new/`): محصول و لوگو ساختگی؛ فقط تصویر ۳ نزدیک بود (نوشته‌ی شستی توقف به‌هم‌ریخته، چراغ IND
  روشن). رد.
- نمونه‌ی برشِ عکس (`l8b-photos/sample/`): چیدمان پسندیده شد، کیفیت محصول نه.
