# برند Podem (Podemcrane AD) — پژوهش مرحله‌ی کاتالوگ (۲۹ آذر ۱۴۰۵)

**وضعیت: کاتالوگ‌ها پیدا شد؛ منتظر اجازه‌ی کارفرما برای انتشار در `/catalogs/` (قاعده‌ی ۱۸). صفحه‌ی برند نوشته نشده.**
نوبت O85: پس از مقاله‌ی سایش زنجیر، نوبت برند است. Podem انتخاب شد چون ۱۲ PDF رسمی دارد و صفحه‌ی `/brands/podem/` در Search Console نمایش گرفته (noindex).
Balkancar (یک نمایش جستجو): سایت رسمی هیچ PDF، مشخصات یا پلاک ندارد → در فایل برند `noCatalog:` با دلیل؛ نوبت بعد.

## منبع رسمی (خوانده‌شده ۲۹ آذر)
- سایت: https://podem.bg/ (انگلیسی پیش‌فرض)، «Podemcrane AD». ادعای خود سایت: «60+ years of experience»، «biggest manufacturer of electrical wire rope hoists in Central and Eastern Europe»، «2M+ manufactured hoists»، «60+ global markets».
- 🔶 شهر و سال تأسیس در متن خوانده‌شده نبود؛ «Gabrovo» نوشته نشود تا تأیید شود (صفحه‌ی `/company/history/` هنوز خوانده نشده؛ ۴۲۹ داد).
- 🔶 فهرست نمایندگان (`/company/distributors-network/`) ۴۲۹ داد؛ ایران دیده نشد. «نمایندگی» ادعا نشود (قاعده‌ی ۳).
- ⚠️ فهرست «Spare parts catalogue» (سری M) پشت ورود به سامانه است؛ PDF عمومی ندارد. فرم درخواست قطعه: https://podem.bg/contacts/request-for-spare-parts/. نسخه‌های Scribd (MT/MTL) غیررسمی‌اند؛ منتشر نمی‌شوند.

## PDFهای رسمی (HEAD: همه ۲۰۰؛ حجم از هدر)
| سند | حجم | نشانی |
|---|---|---|
| Technical Catalogue Standard Wire Rope Hoists (v8، EN) | ۱۳٫۰ MB | podem.bg/wp-content/uploads/2021/10/Podem-Technical-Catalogue-Standard-Wire-Rope-Hoists-v8-low-resolution-EN.pdf |
| Crane Components — Main Products Outline (09.2018، EN) | ۱٫۹ MB | podem.bg/wp-content/uploads/2020/06/Podem-Crane-Components-Main-Products-Outline-09.2018-v5-EN.pdf |
| Chain Hoists (CLF) & Jib Cranes (04.2020، EN) | ۹٫۹ MB | podem.bg/wp-content/uploads/2020/06/Podem-Chain-Hoists-Jib-Cranes-04.2020-v10-EN.pdf |
| Control Devices (Air & HY) | ۱٫۱ MB | podem.bg/wp-content/uploads/2020/06/Podem-Control-Devices-EN.pdf |
| Radio Remote Control (Air) | ۱٫۴ MB | podem.bg/wp-content/uploads/2020/06/Podem-Radio-Remote-Control-Air-EN.pdf |
| Pendant Control (HY 2020) | ۰٫۸ MB | podem.bg/wp-content/uploads/2020/06/Podem-Pendant-Control-EN.pdf |
| Technical Notice — Rope Guide Replacement Compatibility M640/M750 (2025) | ۰٫۴ MB | podem.bg/wp-content/uploads/2025/10/Technical-Notice-Rope-Guide-Replacement-Compatibility-M640_M750.pdf |
| End Carriages & Wheel Blocks (v7) | ۱۳٫۰ MB | podem.bg/wp-content/uploads/2024/03/Podem-End-Carriages-Wheel-Blocks-EN-v7.pdf |
| TM Hoist brochure (سری تازه، v5) | ۳٫۲ MB | podem.bg/wp-content/uploads/2024/03/Podem-TM-Hoist-EN-v5-for-print.pdf |
بی ارتباط با کالای کرین یدک: General Terms of Sale، نامه‌ی رنگ‌بندی جدید.

## گام‌های بعد (پس از اجازه)
1. دانلود با `curl`، sha256، خواندن (فهرست سری M، ظرفیت، گام سیم‌بکسل، کنترل). 2. `content/catalogs/podem-*/index.md` با `brand: podem`. 3. پژوهش رقبا (قاعده‌ی ۱۲)، نقشه‌ی عبارت‌ها («پودم»، «پادم»، Podem، «جرثقیل پودم»؛ 🔶 املا از Search Console). 4. دستور عکس (قاعده‌ی ۱۸). 5. صفحه‌ی برند، ویدیو (O79)، Lighthouse.
