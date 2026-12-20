# اتصال فرانت‌اند Astro به بک‌اند Headless WordPress

> **این سند وضعیت *فعلی* را توصیف می‌کند، نه یک نقشه‌ی پیشنهادی.**
> نسخه‌ی قبلی این فایل یک سند طراحی از پیش از پیاده‌سازی بود و بخش زیادی
> از آن دیگر درست نبود: از CPTهایی حرف می‌زد که حذف شده‌اند و از
> «داده‌ی Mock» که دیگر وجود ندارد. اگر چیزی در این سند با کد نمی‌خواند،
> **کد درست است و این سند باید اصلاح شود.**

آخرین بازبینی: ۲۰ آذر ۱۴۰۵ (CPTها، گروه‌های ACF، REST و موجودی با افزونه‌ی ۳.۳۶.۰ سنجیده شد؛ بازبینی سطر‌به‌سطر قبلی ۲۹ مهر ۱۴۰۵؛ نام‌های `cyh_*`، گروه‌های ACF و دستورهای npm این سند را `npm run check` با کد زنده می‌سنجد) (شماره‌ی نسخه‌ی افزونه عمداً اینجا نیست؛ فقط یک zip در `wordpress-plugin/` هست).

---

## معماری در یک نگاه

```
WordPress (admin.craneyadak.com)         Astro (static) → craneyadak.com
├── CPT / Taxonomy / ACF        ──┐
├── WPGraphQL  /graphql           ├──►  npm run build  ──►  dist/  (HTML خالص)
└── REST  /wp-json/…            ──┘      (فقط زمان build)
```

نکته‌ی حیاتی: **بازدیدکننده هرگز با وردپرس حرف نمی‌زند.** تمام واکشی داده در
زمان build اتفاق می‌افتد و خروجی، HTML استاتیک است. اگر وردپرس خاموش شود،
سایت منتشرشده کار می‌کند؛ فقط build بعدی شکست می‌خورد.

---

## ۱. Content Typeها — آنچه واقعاً ثبت می‌شود

| CPT | برچسب پنل | در GraphQL | توضیح |
|---|---|---|---|
| `product` | محصولات کرین یدک | `craneProducts` | کاتالوگ قطعات — **با ووکامرس مشترک است، ↓ ببینید** |
| `brand` | برندهای کرین یدک | `craneBrands` | سازندگان |
| `inquiry` | پیام‌های فرم تماس | ❌ عمداً منتشر نمی‌شود | لاگ فرم تماس — شامل داده‌ی شخصی |
| `cyh_quote` | درخواست‌های استعلام | ❌ عمداً منتشر نمی‌شود | سبد استعلام مشتری |
| `cyh_catalog` | کاتالوگ‌ها | `craneCatalogs` | دفترچه/کاتالوگ PDF سازنده (`/catalogs/`)؛ فایل PDF اجباری است |
| `cyh_question` | پرسش‌های دسته | `craneQuestions` | پرسش کاربر روی دسته/محصول و پاسخ کارشناس (`includes/class-questions.php`) |
| `cyh_fault` | نشانه‌های خرابی | `craneFaults` | یابنده‌ی خرابی (`includes/class-faults.php`) |

| Taxonomy | برچسب | در GraphQL |
|---|---|---|
| `crane_category` | دسته‌بندی قطعات | `craneCategories` |
| `cyh_fault_group` | گروه‌های خرابی | `craneFaultGroups` |

`crane_category` **سلسله‌مراتبی و دوسطحی** است: ترم بدون والد = سیلو،
ترم با والد = دسته. جزئیات کامل در `docs/taxonomy-ssot.md`.

### حذف‌شده‌ها — دنبالشان نگردید

| چه بود | چرا حذف شد |
|---|---|
| CPT `datasheet` | شش سند با عنوان ساختگی برای فایل‌هایی که وجود نداشتند |
| گروه ACF `Datasheet Fields` | برای CPTای که دیگر نبود |
| فیلد `datasheet_files` روی محصول | Relationship به CPT حذف‌شده — همیشه خالی |
| CPT `industry` | صفحات صنایع از سایت حذف شدند |
| گروه ACF `price_history` | نمودار قیمت حذف شد؛ نامش با `productFields` تصادم داشت |
| ابزار «همگام‌سازی دسته‌بندی‌ها» | دسته‌های حذف‌شده را دوباره می‌ساخت — ضد «وردپرس مرجع است» |

---

## ۱.۵ ووکامرس — مالکیت مشترک `product`

⚠️ **ووکامرس هم نوع محتوایی به اسلاگ `product` ثبت می‌کند — دقیقاً مثل ما.**
دو ثبت هم‌نام یکدیگر را بازنویسی می‌کنند و نتیجه‌اش خرابیِ یکی از دو طرف است.

یکپارچه‌سازی ووکامرس **کاملاً حذف شد** (استفاده نمی‌شد). تنها چیزی که
ماند، یک نگهبان ده‌خطی در `includes/class-post-types.php` است:

| ووکامرس فعال؟ | چه اتفاقی می‌افتد |
|---|---|
| خیر | ما `product` را ثبت می‌کنیم؛ `craneProducts` در گراف‌کیوال هست |
| بله | ما **اصلاً ثبت نمی‌کنیم** و یک اعلان روشن در پنل می‌گذاریم؛ `craneProducts` وجود نخواهد داشت |

دلیلِ ماندنِ همان ده خط: بدون آن، نصب ووکامرس سایت را سفید می‌کرد بدون
اینکه کسی بفهمد چرا. هر دو مسیر با هارنس آزموده می‌شوند
(`CYH_TEST_WOO=1`).

قیمت (`productFields.price`، با `price_updated_at`) و پرداخت آنلاین زرین‌پال
(`class-checkout.php`) از ایست ۲ وجود دارند؛ قیمتِ تأییدنشده یا منقضی هرگز
Offer/پرداخت نمی‌شود و قلم به سبد استعلام می‌رود. جزئیات و وضعیت: `docs/backlog.md`
(ایست ۲). موجودی فیلد مستقل `productFields.stockStatus` دارد (`in_stock`، `on_order`، `unknown`) که فقط از پنل پر
می‌شود. از افزونه‌ی ۳.۳۶.۰ (۱۸ آذر ۱۴۰۵) پیش‌فرض پنل `in_stock` است و هر محصولِ «موجود» تاریخ تأیید `stock_checked_at`
دارد که پس از ۳۰ روز در صفحه‌ی «موجودی‌ها» یادآوری می‌شود (`includes/class-stock-review.php`)؛ فرانت‌اند مقدار خالی را
همچنان `unknown` می‌خواند و حدس نمی‌زند. Offer در JSON-LD فقط برای قلم پرداخت‌پذیر ساخته می‌شود — و پرداخت‌پذیر یعنی موجود — پس
`availability` آن همیشه `InStock` است (`src/lib/wp.ts`، `productJsonLd`).


## ۲. گروه‌های ACF

| گروه | `graphql_field_name` | روی چه چیزی | تعریف |
|---|---|---|---|
| Product Fields | `productFields` | CPT `product` | `acf-json/group_cyh_product_fields.json` |
| Brand Fields | `brandFields` | CPT `brand` | `acf-json/group_cyh_brand_fields.json` |
| بلوک‌های محتوا | `contentBlocks` | برند، دسته، محصول | `acf-json/group_cyh_content_blocks.json` |
| پروفایل کارکنان (نقش، عکس، سمت) | `authorProfile` | کاربر وردپرس (E-E-A-T)؛ نقش بی عکس ذخیره نمی‌شود (`class-staff.php`) | `acf-json/group_cyh_author_profile.json` |
| متن‌های صفحه‌ی اصلی، شعار و نشان‌های اعتماد | `homeContentFields` | همان صفحه‌ی تنظیمات | `acf-json/group_cyh_home.json` |
| تنظیمات سراسری سایت | `siteOptionsFields` | صفحه‌ی تنظیمات (`craneSiteSettings`) | `acf-json/group_cyh_site_options.json` |
| کاتالوگ | `catalogFields` | CPT `cyh_catalog` | `acf-json/group_cyh_catalog_fields.json` |
| نشانه‌ی خرابی | `faultFields` | CPT `cyh_fault` | `acf-json/group_cyh_fault_fields.json` |
| ترتیب گروه خرابی | `faultGroupFields` | ترم `cyh_fault_group` | `acf-json/group_cyh_fault_group_fields.json` |
| هویت دسته (سئو و نمایش) | `categoryMeta` | ترم `crane_category` | PHP: `includes/class-category-meta.php` |

~~`categoryContent`~~ (محتوای سئوی دسته) حذف شد — با پالت بلوک (`contentBlocks`) جایگزین شد؛ `docs/architecture.md` §۴.

> ⚠️ **هیچ دو گروهی نباید یک `graphql_field_name` داشته باشد.**
> WPGraphQL نمی‌تواند دو گروه را در یک تایپ ادغام کند؛ یکی بی‌صدا حذف
> می‌شود. این باگ یک‌بار سه بیلد را سوزاند. یک نگهبان در فایل اصلی پلاگین
> این تصادم را در پنل هشدار می‌دهد، و هارنس تست هم آن را می‌گیرد.

گروه‌ها با `acf_add_local_field_group()` **بلافاصله** ثبت می‌شوند — نه از
طریق Local JSON که نیازمند کلیک دستی Sync است. نصب پلاگین یعنی وجود فیلدها.

---

## ۳. کوئری واقعی محصولات

کل کاتالوگ **یک‌بار در هر build** با pagination واکشی و در حافظه فیلتر
می‌شود. عمداً از `taxQuery`/`metaQuery` استفاده نشده — هرکدام یک افزونه‌ی
جداگانه لازم دارند و ما فقط به WPGraphQL + WPGraphQL for ACF وابسته‌ایم.

```graphql
query AllProducts($first: Int!, $after: String) {
  craneProducts(first: $first, after: $after) {
    pageInfo { hasNextPage endCursor }
    nodes {
      title
      slug
      craneCategories { nodes { slug name } }
      productFields {
        sku
        buyMode
        stockStatus
        price
        oemCrossReference { oemBrand oemPartNumber }
        compatibleModels { craneBrand modelName }
        technicalSpecs { specLabel specValue }
      }
    }
  }
}
```

---

## ۴. ماژول‌های فرانت‌اند

| فایل | کارش |
|---|---|
| `src/lib/wp.ts` | واکشی محصولات، کش build، preflight |
| `src/lib/categories.ts` | نام/توضیح دسته از وردپرس |
| ~~`src/lib/category-content.ts`~~ | حذف شد — گروه `categoryContent` با پالت بلوک جایگزین شد |
| `src/lib/content-blocks.ts` | بلوک‌های محتوا برای برند و دسته |
| `src/lib/block-shape.ts` | نرمال‌سازی خالص بلوک‌ها (بدون وابستگی، آزمون‌پذیر) |
| `src/lib/acf.ts` | تنها مرز تبدیل مقادیر ACF |
| `src/lib/category-facets.ts` | فیلترهای فنی دسته از `categoryMeta.spec_facets` |
| `src/lib/posts.ts` | مقالات مجله از نوشته‌های وردپرس |
| `src/lib/authors.ts` | نویسنده‌ی نام‌دار = کاربر وردپرس با نقش و عکس؛ وگرنه «تحریریه» (E-E-A-T) |
| `src/lib/brands.ts` | اجتماع برندهای وردپرس و تاکسونومی |
| `src/lib/site-options.ts` | تماس، ساعت کاری، پرسش‌های متداول |
| `src/lib/search-index.ts` | فهرست جستجو، دو لایه |
| `src/data/taxonomy.generated.ts` | **تولیدشده** — ساختار سیلو از وردپرس |

### قاعده‌ی «غنی‌سازی اختیاری»

کوئری اصلی (محصولات، ساختار دسته) اگر شکست بخورد، **build را می‌خواباند**.
کوئری اختیاری (توضیح برند، محتوای سئو) اگر شکست بخورد، هشدار می‌دهد و ادامه
می‌دهد.

دلیل: کاتالوگ خالی که بی‌سروصدا منتشر شود، صفحات واقعی را از ایندکس گوگل
حذف می‌کند بدون این‌که کسی بفهمد. شکست خاموش در مسیر اصلی ممنوع است.

---

## ۵. اندپوینت‌های REST

| مسیر | کارش |
|---|---|
| `POST /wp-json/crane/v1/inquiry` | فرم تماس |
| `POST /wp-json/crane-yadak/v1/quote` | ثبت سبد استعلام |
| `GET  /wp-json/crane-yadak/v1/quote-status` | پیگیری با کد + شماره |
| `POST /wp-json/crane-yadak/v1/question` | پرسش کاربر |
| `POST /wp-json/crane-yadak/v1/fitment` | گزارش سازگاری |
| `POST /wp-json/crane-yadak/v1/review` | نظر کاربر |
| `POST /wp-json/crane-yadak/v1/checkout/session` · `/checkout/pay` | نشست قیمت ۳۰دقیقه‌ای و آغاز پرداخت (ورود لازم) |
| `GET  /wp-json/crane-yadak/v1/checkout/callback` | بازگشت زرین‌پال؛ verify سمت سرور |
| `/wp-json/crane-yadak/v1/account/*` | ثبت‌نام، ورود، پروفایل، `orders`، `invoice`، `wishlist`، `saved-checkout/clear` (توکن `X-Crane-Token`) |
| `POST /wp-json/crane-yadak/v1/view` | شمارش بازدید صفحه‌ی محصول (`ViewBeacon.astro`) → فیلد گراف‌کیوال `viewCount` برای مرتب‌سازی «پربازدیدترین» (`includes/class-product-views.php`) |
| `POST /wp-json/crane-yadak/v1/content/import` · `/content/media` · `/content/media-meta` | خط انتشار `content/` (فقط ویرایشگر؛ `edit_others_posts`) |

همه با ضداسپم، Rate Limiting و CORS محدود به دامنه‌های مجاز
(تنظیمات کرین یدک ← دامنه‌های CORS).

فرم تماس مستقیماً به وردپرس POST می‌کند — بدون واسطه‌ی Astro. دلیل: خروجی
`output: 'static'` است، پس هیچ API route سمت سرور در بیلد نهایی وجود ندارد.
**اگر `PUBLIC_WP_API_URL` تنظیم نشده باشد، فرم اصلاً رندر نمی‌شود** و
به‌جایش کانال‌های تماس مستقیم نمایش داده می‌شوند — فرمی که به هیچ مقصدی
نمی‌رسد بدتر از نبودِ فرم است.

---

## ۶. متغیرهای محیطی

| متغیر | کاربرد | عمومی؟ |
|---|---|---|
| `WP_GRAPHQL_URL` | فقط زمان build | ❌ هرگز به مرورگر نمی‌رسد |
| `PUBLIC_WP_API_URL` | مقصد فرم‌ها در مرورگر | ✅ |

---

## ۷. زنجیره‌ی build

⚠️ مراحل این‌جا عمداً فهرست نمی‌شوند: نسخه‌ی قبلی این بخش یک زنجیره‌ی پنج‌مرحله‌ای می‌گفت که ماه‌ها با
`package.json` نمی‌خواند. **مرجع یگانه `package.json` است:**

| اسکریپت | چه می‌کند |
|---|---|
| `scripts.build` | ساختار دسته از وردپرس (`npm run taxonomy`) ← همه‌ی نگهبان‌های آفلاین (`npm run check`) ← هارنس افزونه (`npm run check:plugin`) ← `astro build` |
| `scripts.postbuild` | پس از هر build خودکار: پیوندها، `.htaccess`، حذف صفحه‌های noindex از sitemap، pagefind و نگهبان‌های خروجی |
| `scripts.check` | فهرست کامل نگهبان‌ها و آزمون‌ها |

مرحله‌ی ساختار دسته اگر وردپرس در دسترس نباشد **عمداً build را متوقف می‌کند**.
`npm run dev` برعکس، با آخرین ساختار ذخیره‌شده ادامه می‌دهد.

تست جداگانه‌ی افزونه (نیازمند `php`): `npm run check:plugin`.

---

## ۸. قواعدی که نباید شکسته شوند

1. **هیچ داده‌ی ساختگی.** نه کد OEM، نه مشخصات فنی، نه امتیاز، نه موجودی.
2. **هیچ `Offer` بدون قیمت عددی واقعی و تأییدشده (`priceValidUntil` آینده).** `availability` هرگز حدس زده نمی‌شود.
3. **هیچ شکست خاموش در مسیر اصلی.** یا داده‌ی درست، یا build شکست‌خورده.
4. **وردپرس مرجع ساختار دسته است.** هیچ فهرست دسته‌ای در کد نوشته نمی‌شود.
5. **هیچ دو گروه ACF با یک `graphql_field_name`.**
