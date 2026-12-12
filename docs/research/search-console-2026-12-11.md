# Search Console — ۳ ماه تا ۱۸ آذر ۱۴۰۵ (۲۰۲۶-۱۰-۱۰ تا ۲۰۲۶-۱۲-۰۹)

خلاصه‌ی خروجی کارفرما (پوشه‌ی خام CSV پس از خلاصه‌سازی حذف شد، مانند گزارش ۵ آذر). وب، متنی، «Last 3 months».
داده‌ی واقعی — هیچ عددی تخمین نیست. این گزارش جای گزارش ۲۸ روزه‌ی ۵ آذر را گرفت (حذف ۲۰ آذر؛ `git log` آن را دارد).

## کل
- ۴۰ کلیک، ۲۳۲ نمایش، CTR ۱۷٪. موبایل ۲۰ کلیک / ۱۴۳ نمایش (جایگاه ۱۷٫۱)؛ دسکتاپ ۲۰ / ۸۹ (۲۳٫۱).
- ایران ۳۸ کلیک / ۲۰۸ نمایش؛ بقیه پراکنده (آلمان ۲ کلیک).
- روند: روزانه ۰ تا ۴ کلیک؛ پس از ۲۸ آبان نمایش روزانه به ۱ تا ۸ افتاده و رشدی دیده نمی‌شود.

## صفحه‌ها (برتر)
| صفحه | کلیک | نمایش | جایگاه | وضعیت امروز |
|---|---|---|---|---|
| `/contact/` | ۱۲ | ۲۷ | ۱٫۶ | ایندکس‌پذیر |
| `/brands/konecranes/` | ۴ | ۱۹ | ۷٫۲ | ⚠️ noindex |
| `/products/saga-saga1-l12/` | ۴ | ۸ | ۵۸٫۱ | ایندکس‌پذیر |
| `/categories/lifting-rigging/` (+ بی «/» ۰ / ۲۶) | ۳ | ۲۹ | ۲۵ | ⚠️ noindex |
| `/about/` | ۳ | ۱۴ | ۳٫۷ | ایندکس‌پذیر |
| `/brands/stahl/` | ۲ | ۱۵ | ۸٫۳ | ⚠️ noindex |
| `/categories/control-safety/` | ۲ | ۱۲ | ۵٫۲ | ایندکس‌پذیر |
| `/blog/calibration-brake-pad-demag/` | ۲ | ۴ | ۱۷٫۵ | ایندکس‌پذیر |
| `/brands/brima/` | ۰ | ۲۱ | ۷٫۶ | ⚠️ noindex |
| `/brands/rexon/` (+ بی «/») | ۲ | ۲۱ | ۲۹ تا ۴۵ | ⚠️ noindex |
| `/brands/ikusi/`، `/brands/hbc/`، `/brands/telecrane/`، `/brands/podem/`، `/brands/vital/`، `/brands/kito` | هر کدام ۱ | ۱ تا ۹ | ۱٫۷ تا ۴۰ | ⚠️ noindex |
| `/categories/control-safety/remote-control/` | ۰ | ۳ | ۷۳ | ایندکس‌پذیر |

هیچ صفحه‌ی L6B، L8B یا L10 در فهرست نیست: یعنی در این بازه هیچ نمایشی نگرفته‌اند.

## پرسش‌ها (همه ۰ کلیک)
تجهیزات حمل بار ۱۴ نمایش (۳۷٫۹)؛ جرثقیل برقی رکسون ۷ (۶۶٫۷)؛ تجهیزات باربرداری ۷ (۶۸٫۶)؛ تجهیزات schneider ۶ (۸۸٫۷)؛
بریما ۵ (۷٫۲)؛ تجهیزات بارگیری ۲ (۲۷)؛ برند ویتال ۲ (۵۷)؛ ریموت جرثقیل بی سیم ۲ (۶۳٫۵)؛ اشنایدر ۲ (۸۸٫۵)؛ و تک‌نمایش‌ها:
balkancar (۵)، ترمز جرثقیل (۲۰)، مگنت ترمز جرثقیل سقفی (۲۵)، قطعات جرثقیل سقفی (۳۵)، نمایندگی ساگا (۳۹)، وینچ برقی رکسون
(۵۳)، نمایندگی وینچ رکسون (۷۱)، ریموت کنترل جرثقیل سقفی (۹۲). گوگل پرسش‌های کم‌نمایش را پنهان می‌کند؛ ۴۰ کلیک بیشتر از
مجموع این جدول است.

## یافته‌ها
1. ⚠️ **بیشترِ کلیک غیر از «تماس» از صفحه‌هایی است که خودمان noindex کرده‌ایم.** برندهای کونه‌کرین، اشتال، بریما، رکسون،
   ایکوسی، HBC، تله‌کرین و دسته‌ی lifting-rigging در جایگاه ۲ تا ۸ رتبه دارند و دست‌کم ۱۶ کلیک آورده‌اند؛ همه به قاعده‌ی
   «برند/دسته‌ی بی محصول = noindex» (تصمیم کارفرما ۷ و ۱۹ مهر، `src/lib/indexability.ts`) noindex شده‌اند. گوگل با دیدن
   noindex این رتبه‌ها را دور می‌ریزد. تصمیم با کارفرماست (backlog O18): یا استثنای «صفحه‌ی دارای کلیک در Search Console»،
   یا پر کردن این برندها با محصول، یا پذیرش افت.
2. **L10 «ایندکس نشده» مشکل sitemap یا noindex نیست** (بررسی ۲۰ آذر روی سایت زنده): `/products/saga-saga1-l10/` پاسخ ۲۰۰،
   `robots: index, follow`، canonical خودش، بی X-Robots-Tag، در `sitemap-0.xml` با lastmod، و robots.txt مسدودش نمی‌کند.
   پس وضعیتش در گوگل به احتمال زیاد «Discovered/Crawled – currently not indexed» است: تصمیم کیفیت/اعتبار خود گوگل، نه
   خطای فنی. علت‌های محتمل: دامنه‌ی تازه با اعتبار کم؛ ۳۵ نشانی در sitemap در برابر ده‌ها صفحه‌ی noindex؛ سه صفحه‌ی
   نزدیک به هم (ست/فرستنده/گیرنده). تأیید قطعی فقط با URL Inspection (پایین).
3. محصول L12 ۴ کلیک با جایگاه میانگین ۵۸: چند نمایش با جایگاه خوب و بیشتر در صفحه‌های دور.
4. تقاضای بیرون از کاتالوگ همان گزارش قبلی است و بیشتر شده: «تجهیزات حمل بار» ۷ ← ۱۴ نمایش؛ رکسون (جرثقیل برقی، وینچ،
   «نمایندگی»)؛ اشنایدر. ورودی انتخاب دسته‌ی بعدی (O3). «نمایندگی …» ادعا نمی‌شود (قاعده‌ی ۳).
5. نشانی‌های بی «/» و `/contact?…` هنوز در گزارش‌اند (تاریخچه‌ی پیش از ۳۰۱ و نگهبان تله‌ی خزش). اقدامی لازم نیست.

## تکمیلی ۲۰ آذر: Indexing، URL Inspection، Sitemaps، Crawl stats
(اسکرین‌شات و CSV کارفرما؛ پوشه‌ی خام پس از خلاصه‌سازی حذف شد.)

**Why pages aren't indexed:** noindex ۴۶ (عمدی، `indexability.ts`)؛ Discovered – currently not indexed ۱۱ (رو به افزایش)؛
۴۰۴ ۴؛ Duplicate without user-selected canonical ۳؛ Page with redirect ۳؛ Alternate with proper canonical ۲؛ Google chose
different canonical ۱؛ Crawled – currently not indexed ۱.

**URL Inspection `/products/saga-saga1-l10/`:** «Discovered – currently not indexed». کشف از `sitemap-index.xml`؛ Referring
page: None detected؛ Last crawl: N/A. یعنی گوگل نشانی را می‌شناسد ولی **هرگز آن را نخزیده** — نه کیفیت صفحه، نه noindex.

**Sitemaps:** `/sitemap-index.xml` ارسال ۱۵ نوامبر، آخرین خواندن ۵ دسامبر، Success، ۳۰ صفحه‌ی کشف‌شده. سالم.

**Crawl stats (۸ اکتبر تا ۸ دسامبر):** ۴۳۵ درخواست در کل، که ۲۶۷ تای آن روز اول بود؛ از ۱۲ اکتبر تقریباً هر روز ۰ تا ۵
درخواست. پاسخ ۲۰۰: ۷۷٪، ۳۰۱: ۱۸٪، ۴۰۴: ۴٪. میانگین زمان پاسخ ۶۸۵ms (۵ دسامبر ۱۱۴۹ms). **Host status: «Host had problems
last week» — Server connectivity: High fail rate last week** (robots.txt و DNS سالم).

### نتیجه: گلوگاه اصلی خزش است، نه محتوا یا sitemap
1. گوگل وقتی اتصال به سرور خطا می‌دهد یا کند است، نرخ خزش را پایین می‌آورد. سایت روی هاست ایرانی است
   (`5.144.129.138`، NS `hostiran.net`) و Googlebot از بیرون ایران وصل می‌شود؛ قطعی‌ها و کندی ارتباط بین‌الملل مستقیماً
   «Server connectivity» را خراب می‌کنند. TTFB یک فایل HTML استاتیک از بیرون ایران در آزمون ۲۰ آذر ~۱ ثانیه بود.
2. با ۰ تا ۵ درخواست در روز، ۱۱ نشانی در صف «Discovered» می‌مانند. L10 و L8B و L6B همین‌اند.
3. اقدام (کارفرما، backlog O51): از HostIran گزارش قطعی/فایروال برای ربات‌های خارجی بخواهید؛ گزینه‌ی پایدار CDN با لبه‌ی
   داخل و خارج ایران (سایت استاتیک است و جابه‌جایی‌اش ساده است). تا رفع نشود، هر صفحه‌ی تازه کند ایندکس می‌شود.

**۲۱ آذر — پاسخ HostIran به کارفرما: ترافیک خارج از ایران بسته است.** Googlebot از خارج می‌آید، پس «High fail rate» همین است.
بسته بودن کامل نیست (GitHub Actions از خارج سایت را می‌خواند). اقدام و معیار سنجش: backlog O51.

## تکمیلی ۲: نشانی‌های هر دلیل (Coverage drilldown، ۲۰ آذر)
(CSV کارفرما؛ پوشه‌ی خام پس از خلاصه‌سازی حذف شد.)

| دلیل | نشانی‌ها | وضعیت امروز (curl) | اقدام |
|---|---|---|---|
| Not found (404) | `/درباره-ما/`، `/تماس-با-ما/`، `/مقایسه-محصولات-2/` (برگه‌های وردپرس پیشین)، `/?page_id=3334` | سه برگه ۴۰۴؛ page_id ۲۰۰ (صفحه‌ی اصلی) | ۳۰۱ به `/about/`، `/contact/`، `/compare/` در `legacy-redirects.mjs`؛ page_id ← ۴۱۰ |
| Duplicate without user-selected canonical | `/?add-to-cart=3513`، `3510`، `3474` (ووکامرس پیشین) | ۲۰۰، همان صفحه‌ی اصلی | ۴۱۰ در `.htaccess` (پارامترهای add-to-cart، wc-ajax، page_id) |
| Crawled – currently not indexed | `/?wc-ajax=%%endpoint%%` | ۲۰۰ | ۴۱۰ |
| Google chose different canonical than user | `/` | `/index.html` ۲۰۰ می‌داد (نسخه‌ی تکراری) | `/index.html` و `/x/index.html` ← ۳۰۱ به پوشه |
| Page with redirect | `/categories/brake`، `/brands/stahl`، `/brands/balkancar` (بی «/») | ۳۰۱ به نسخه‌ی با «/» | درست است؛ کاری ندارد |
| Alternate page with proper canonical | `/contact/?brand=DEMAG` و `?category=…` | canonical درست | درست است |
| Excluded by noindex | ۴۶: دسته‌ها و برندهای بی محصول (O18)، `/account/*`، `/checkout/`، `/track/`، و نشانی‌های قدیمی دسته (`control-safety/microswitch` …) و بی «/» | قدیمی‌ها حالا ۳۰۱ | عمدی؛ با پر شدن محتوا کم می‌شود (O52) |
| Discovered – currently not indexed | ۱۱: L10 و L10/L12 فرستنده و گیرنده، `/products/`، `/fault-finder/`، ۴ مقاله‌ی ساگا — همه «Last crawled 1969» (هرگز) | — | گلوگاه خزش، O51 |

قاعده‌های تازه روی Apache 2.4 محلی با ورودی سالم و خراب آزموده شد: `/contact/?brand=` و `/products/?sort=` ۲۰۰ می‌مانند،
`/?xadd-to-cart=1` ۲۰۰ (زیررشته گرفته نمی‌شود)، `/?foo=1&add-to-cart=2` ۴۱۰. `verify-deploy.mjs` همین‌ها را پس از هر انتشار
روی سایت زنده می‌سنجد. ⚠️ `http://www` هنوز دو مرحله است (`→ https://www → https://`): ریدایرکت اول را خود هاست پیش از
`.htaccess` می‌دهد؛ اثرش کم است.

## داده‌ی بیشتر که هنوز مفید است
1. Host status (اسکرین‌شات ۲۰ آذر، Last updated 12/9/26): robots.txt و DNS «Acceptable fail rate»، **Server connectivity «High fail rate last week»**. ردیف باز نشده بود؛ برای تاریخ‌ها روی فلش همان ردیف کلیک و اسکرین‌شات شود.
2. یک ماه پس از رفع خزش: همین گزارش‌ها دوباره، برای مقایسه.
