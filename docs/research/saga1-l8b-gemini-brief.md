# SAGA1-L8B — سفارش تصویر برای Gemini، دور دوم (۱۷ آذر ۱۴۰۵)

دور اول کنار رفت: از دو عکس دانلودی ساخته شده بود و قطعه‌اش با قطعه‌ی ما فرق داشت (آنتن، رنگ، شستی توقف).
این دور فقط از عکس‌های خود کارفرما در `l8b-photos/raw/` ساخته می‌شود (در git نیستند). ما فقط مدل با شستی استارت
سبز می‌فروشیم.

## عکس‌های مرجع
| کد | پایان نام فایل | محتوا |
|---|---|---|
| P1 | `09.44.58` | ست از بالا، آنتن بازشده، برچسب گیرنده و کابل |
| P2 | `09.45.04` | فرستنده در دست |
| P3 | `09.45.06` | نمای پهلوی فرستنده و گیرنده |
| P4 | `09.45.10` | برچسب جعبه (وارونه) |
| P5 | `09.45.12` | روی فرستنده، درپوش باتری و پشت با برچسب |
| P6 | `09.45.14` | ست ایستاده با آنتن و کابل |
| P7 | `09.45.16` | محتویات جعبه |
| P8 | `09.45.18` | پهلوی گیرنده و سرسیم‌ها |
| P9 | `09.45.20` | برچسب سیم‌بندی گیرنده از نزدیک |

⚠️ فایل‌ها فشرده‌ی پیام‌رسان‌اند (حدود ۶۰۰ تا ۱۰۰۰ پیکسل). اگر اصل عکس‌ها (ارسال به‌صورت «فایل») برسد،
از اصل‌ها استفاده شود. محفظه‌ی باتری و داخل گیرنده روی سایت نمی‌رود (تصمیم کارفرما).

## روش
متن «قواعد» را یک بار بفرست. سپس برای هر تصویر **فقط عکس‌های همان تصویر** را پیوست کن و متن شماره‌اش را بفرست.

### قواعد
```text
You will edit my real product photos for Crane Yadak, an overhead crane parts shop. The product is the SAGA SAGA1-L8B radio remote control.

Rules for every image:
- Edit my photo. Never redraw or replace the product. Keep every button, screw, sticker, printed label, wire colour, antenna and proportion exactly as photographed. Keep the real colours: the receiver is grey-blue, the emergency stop is dark red, the antenna has a red cap.
- Never retype text that is printed on the product or the box.
- You may only: remove the background and table, straighten, rotate, clean dust, and even out the light.
- Square 1:1, 1600 x 1600 or larger.
- Do not draw any logo, phone number, website, price, warranty badge or watermark. I add my own header (top 18%) and footer (bottom 10%). Keep product and text out of those areas, but let the background run edge to edge with no flat bands, boxes or seams.
- Persian text must be copied character by character, right to left. Add no other words or numbers.
- Smallest text on any image: 55 px on a 1600 px canvas.

Studio background means: seamless gradient from #FFFFFF (top) to #E9ECEF (bottom), soft light from the upper left, one soft contact shadow.
Brand colours: white, dark graphite #17191E, rust orange #C2410C.
```

## صفحه‌ی ست
**۱ — پیوست P6**
```text
Image 1. Studio shot of this set. Keep the same arrangement: transmitter, receiver with antenna, cable coil. Replace the walls and table with the studio background. No text.
```
**۲ — پیوست P7**
```text
Image 2. Clean photo of the opened box, seen from above. Keep the box and everything in it exactly. Only crop to the box, straighten and even out the light. No text.
```
**۳ — پیوست P5**
```text
Image 3. Key map diagram. Use only the middle (front) transmitter. Studio background. Large front view with five numbered labels. For each pair of buttons draw one bracket that covers BOTH buttons of the row.
۱ توقف اضطراری (EMS)
۲ بالا و پایین (UP / DOWN)
۳ شرق و غرب (EAST / WEST)
۴ جنوب و شمال (SOUTH / NORTH)
۵ شستی استارت (START / Ro)
```
**۴ — پیوست P4**
```text
Image 4. The box label, rotated 180 degrees so it reads correctly. Crop to the white label and the red voltage sticker. Blur the serial number and its barcode. Change nothing else. No text added.
```
**۵ — پیوست P1 و `content/products/saga-saga1-l10/images/saga1-l10-studio-01.jpg`**
```text
Image 5. Comparison graphic. Table columns from right to left: مشخصه, SAGA1-L8B, SAGA1-L10. Put each set's photo exactly above its own column, at true relative size (the L8B receiver is the small one). For L8B use the transmitter and receiver from my photo without the cable coil. Table borders must close cleanly.
Title: مقایسه ریموت ساگا L8B و L10
مشخصه | SAGA1-L8B | SAGA1-L10
کلیدهای حرکت | ۶ کلید تک سرعته | ۸ کلید دو سرعته
حرکت دوطرفه | ۳ | تا ۴
توقف اضطراری | دارد | دارد
ابعاد فرستنده (mm) | ۱۶۳×۴۹×۴۵ | ۱۶۳×۴۹×۴۵
ابعاد گیرنده (mm) | ۱۶۱×۷۴×۵۲ | ۱۶۷×۱۵۴×۸۸
```
**۶ — پیوست P6**
```text
Image 6. Advertisement. Dark graphite background. The set is large and fills most of the free height, with a real shadow so it does not float. One thin rust orange accent only.
Headline (largest): ۶ کلید برای ۳ حرکت جرثقیل
Second line: ریموت ساگا L8B
Three facts in one row: IP65 | برد تا ۱۰۰ متر | توقف اضطراری
Button: برای استعلام تماس بگیرید
Headline at least 110 px, facts at least 70 px.
```

## صفحه‌ی فرستنده
**۷ — پیوست P5**
```text
Image 7. Studio shot of the middle (front) transmitter only, upright and centred. No text.
```
**۸ — پیوست P3**
```text
Image 8. Studio shot of the upper item only (the transmitter seen from the side, with its stickers and strap). No text.
```
**۹ — پیوست P5**
```text
Image 9. "Where is the channel number" diagram. Left: the front transmitter, small. Right: a large crop of the white label on the back of the right-hand unit (crop below the screw, so no battery compartment is visible). Blur the S/N value. Draw an arrow to the CH value.
Title: شماره کانال فرستنده L8B
Arrow label: کانال (CH)
```
**۱۰ — پیوست P2**
```text
Image 10. Keep the hand and the transmitter exactly. Replace only the background with a softly blurred workshop with an overhead bridge crane. No load near any person. No text.
```
**۱۱ — پیوست P5**
```text
Image 11. Advertisement for the transmitter only (the middle front unit). Background: softly blurred workshop with an overhead crane, darkened. The transmitter is very large.
Headline: دستک ساگا L8B لازم دارید؟
Second line: فرستنده جداگانه برای گیرنده سالم
Button: شماره کانال پشت دستک را بفرستید
```

## صفحه‌ی گیرنده
**۱۲ — پیوست P6**
```text
Image 12. Studio shot of the receiver with its antenna only. Remove the transmitter, strap and cable coil; keep the cable gland. No text.
```
**۱۳ — پیوست P9**
```text
Image 13. Studio shot of the receiver front, rotated upright so the label reads correctly (antenna socket at the top, cable gland at the bottom). The antenna is not fitted; do not add one. No text.
```
**۱۴ — پیوست P8**
```text
Image 14. Close-up of the cable and the fork terminals on the wire ends. Replace the cardboard with the studio background. Keep every wire colour. No text.
```
**۱۵ — پیوست P6**
```text
Image 15. Advertisement for the receiver only. Background: clean light workbench. The receiver is very large.
Headline: گیرنده ساگا L8B لازم دارید؟
Second line: رسیور جداگانه برای دستک سالم
Button: شماره کانال پشت دستک را بفرستید
```

## نام فایل‌ها
| تصویر | جای صفحه | نام فایل |
|---|---|---|
| ۱ | ست، گالری ۱ | `saga1-l8b-saga-studio-01.jpg` |
| ۲ | ست، گالری ۲ | `saga1-l8b-saga-box-contents-02.jpg` |
| ۳ | ست، میان متن | `saga1-l8b-saga-key-map-03.jpg` |
| ۴ | ست، میان متن | `saga1-l8b-saga-box-label-04.jpg` |
| ۵ | ست، میان متن | `saga1-l8b-vs-l10-05.jpg` |
| ۶ | ست، پایان | `saga1-l8b-saga-ad-06.jpg` |
| ۷ | فرستنده، گالری ۱ | `saga1-l8b-transmitter-photo-01.jpg` |
| ۸ | فرستنده، گالری ۲ | `saga1-l8b-transmitter-side-02.jpg` |
| ۹ | فرستنده، میان متن | `saga1-l8b-transmitter-channel-map-03.jpg` |
| ۱۰ | فرستنده، میان متن | `saga1-l8b-transmitter-in-hand-04.jpg` |
| ۱۱ | فرستنده، پایان | `saga1-l8b-transmitter-ad-05.jpg` |
| ۱۲ | گیرنده، گالری ۱ | `saga1-l8b-receiver-antenna-01.jpg` |
| ۱۳ | گیرنده، گالری ۲ | `saga1-l8b-receiver-label-02.jpg` |
| ۱۴ | گیرنده، میان متن | `saga1-l8b-receiver-cable-ends-03.jpg` |
| ۱۵ | گیرنده، پایان | `saga1-l8b-receiver-ad-05.jpg` |
| (دستیار) ✅ | گیرنده، میان متن | `saga1-l8b-receiver-wire-diagram-04.jpg` |

## بررسی پیش از تحویل
- هر تصویر کنار عکس مرجعش دیده شود: تعداد و رنگ دکمه، برچسب، آنتن، رنگ سیم. هر تفاوت = رد.
- هر واژه‌ی فارسی و هر عدد حرف‌به‌حرف.
- قالب لوگو و تماس خودمان روی **همه** افزوده شود؛ تصویر بی لوگو منتشر نمی‌شود.
- تصویرهای ۱۱ و ۱۵ فقط اگر فروش جداگانه‌ی فرستنده و گیرنده تأیید شود.

## افزوده‌ها (دستیار می‌سازد)
| افزوده | صفحه | شرط |
|---|---|---|
| نمودار رنگ سیم و فیوز ✅ | گیرنده، میان متن | ساخته شد (۱۲۰۰×۱۵۱۰، از برچسب قطعه‌ی ما)؛ همان جدول در متن صفحه هم بیاید |
| نمودار مراحل جفت کردن L8B | راهنمای جفت کردن | دفترچه ص ۸؛ ترتیب کلیدها برعکس L10/L12 |
| جدول وضعیت‌های چراغ و عیب | ست و فرستنده | دفترچه ص ۱۰ و ۱۱ |
| جدول ولتاژ | گیرنده | قطعه‌ی ما AC220V است؛ ولتاژهای دیگر فقط اگر عرضه شوند |
| مقایسه با تله‌کرین F21-E1B | ست | فقط پس از خواندن مشخصات از سازنده‌ی تله‌کرین |

## بازبینی دور دوم (۱۷ آذر ۱۴۰۵) — `l8b-photos/new/`، پنج تصویر ۲۰۴۸×۲۰۴۸
| فایل | شماره‌ی سفارش | حکم | دلیل |
|---|---|---|---|
| `image.jpeg` | ۱ | رد | هر دو دستگاه از نو کشیده شده‌اند: بدنه‌ی دیگر، برچسب سیم‌بندی ساختگی بی فیوز، کابل چهار پنج رشته |
| `image2.jpeg` | ۲ | رد | دستک، کیف، کابل و جعبه بازکشیده |
| `image3.jpeg` | ۳ | اصلاح | دستک وفادار است؛ نوشته‌ی روی شستی توقف به‌هم‌ریخته و چراغ IND روشن شده |
| `image4.jpeg` | ۵ | رد | L10 و L8B ساختگی‌اند؛ برچسب L10 فهرست سیم L8B با واژه‌های بی‌معنی است. متن و عدد جدول درست است |
| `image5.jpeg` | ۶ | رد (چیدمان خوب) | چیدمان و متن و شماره‌ها درست؛ محصول همان محصول ساختگی تصویر ۱ |

- ⚠️ **لوگو در هر پنج تصویر ساختگی است** (قلاب جرثقیل، هر بار شکلی دیگر)؛ لوگوی ما `public/logo.png` است.
- ساخته نشده: ۴ و ۷ تا ۱۵.
- نتیجه: Gemini با وجود دستور «بازنکش»، محصول و لوگو را بازمی‌کشد. جایگزینِ آزموده: بریدن محصول از عکس خود ما با
  ماسک روی دستگاه macOS (پیکسل محصول دست نمی‌خورد؛ روی P6 آزموده شد) و چیدن آن با لوگو و متن واقعی، مانند نمودار
  رنگ سیم. ⏳ منتظر تأیید کارفرما، اول با یک نمونه.

**نمونه ساخته شد:** تبلیغ ست در `l8b-photos/sample/saga1-l8b-saga-ad-06.jpg` (۱۶۰۰×۱۶۰۰؛ محصول بریده از P6 با حذف
۱٫۵ پیکسل هاله‌ی لبه، لوگوی `public/logo.png`). ⏳ پس از تأیید، بقیه‌ی تصویرها به همین روش ساخته می‌شوند و سازنده‌ی
آن‌ها در مخزن ذخیره می‌شود.
