# درخت دسته‌بندی کرین یدک — پیش‌نویس برای تأیید (O41، ۹ آذر ۱۴۰۵)

**وضعیت: ۱۱ گروه تأیید شد (۱۶ آذر ۱۴۰۵)؛ بقیه‌ی بندهای بخش ۶ باز است. هیچ چیزی پیاده‌سازی نشده است.** تا بندهای باز جواب نگیرند، نه افزونه تغییر می‌کند نه سایت.

## ۱. منابع و محدودیت

- ساختار فعلی (`src/data/taxonomy.generated.ts`، ۷ گروه و ۳۱ دسته).
- درس‌های `taxonomy-v2-review.md`.
- `competitors.md` (craneset: فرستنده و گیرنده صفحه‌ی جدا) و `search-console-2026-11-26.md`.
- 🔶 **منوی رقبا و کاتالوگ قطعات سازندگان در این نشست خوانده نشد** (اجازه‌ی اجرای دستور خواندن داده نشد). پس درخت
  زیر از نظر «کامل بودن» تأیید بیرونی ندارد، و هیچ ادعایی درباره‌ی حجم جستجوی دسته‌های تازه نداریم.

## ۲. اصل‌ها

1. دسته = چیزی که **جدا خریده** و **جدا جستجو** می‌شود.
2. هر مفهوم یک صفحه؛ نام دیگر در «نام‌های دیگر» همان صفحه (قاعده‌ی ۱۱).
3. برند دسته نیست؛ ظرفیت، نوع و اندازه فیلتر است.
4. **دو سطح صفحه** (گروه ← دسته). مولد تاکسونومی سطح سوم را عمداً رد می‌کند (`scripts/generate-taxonomy.mjs`)، پس سطح
   سوم تغییر کد و نشانی می‌خواهد. پیشنهاد: فعلاً نه؛ وقتی زیرنوعی ۵+ محصول و جستجوی جدا داشت، دسته‌ی مستقل شود.
5. نشانی ایندکس‌شده بی‌دلیل عوض نمی‌شود.

## ۳. درخت پیشنهادی

✱ = دسته‌ی امروزی با همان نشانی. ➜ = دسته‌ی امروزی که گروهش (و نشانی‌اش) عوض می‌شود. ＋ = تازه. 🔶 = نیاز به نظر کارفرما.
اسلاگ‌های تازه پیشنهادند.

| گروه (اسلاگ) | دسته‌ها |
|---|---|
| تجهیزات فرمان (`control-safety` ✱) | ✱ `remote-control` ریموت کنترل (فیلتر: ست، فرستنده، گیرنده، قطعات: قاب جلو، قاب عقب، دکمه، امرجنسی) · ✱ `control-switch` کلید فرمان · ＋ `joystick` جوی‌استیک · 🔶 `power-switch` کلید قدرت |
| سنسور و حفاظت (`sensors-limit` ＋) | ➜ `microswitch` میکروسوئیچ (شامل قطع‌کن حد بالا و پایین) · ➜ `load-cell` لودسل · ➜ `anti-collision` ضد تصادم · 🔶 `sensor` سنسور |
| تابلو برق (`electrical-panel` ＋) | ➜ `inverter` اینورتر · ➜ `contactor` کنتاکتور · ➜ `panel-equipment` تجهیزات تابلو (فیلتر: رله‌ی کنترل فاز، کلید حرارتی، فیوز، ترانس، فریم) · ＋ `brake-resistor` مقاومت ترمز |
| وینچ و بالابر (`hoists` ＋) | ➜ `wire-rope-hoist` جرثقیل بکسلی · ➜ `electric-chain-hoist` زنجیری برقی · ➜ `manual-chain-hoist` زنجیری دستی · 🔶 `single-phase-hoist` وینچ تک‌فاز · 🔶 `lever-hoist` پولیفت |
| لوازم یدکی وینچ (`hoist-accessories` ✱) | ✱ `rope-guide` کمربند · ✱ `crane-coupling` کوپلینگ · ✱ `crane-drum` درام · ＋ `hoist-flange` فلنج · ＋ `hoist-shaft` شفت (فیلتر: روتور، گیربکس) |
| ترمز (`brake` ✱) | ✱ `brake-wheel-disc` · ✱ `brake-magnet` · ✱ `rectifier` · 🔶 `shoe-brake` ترمز کفشکی |
| محرکه (`drive-units` ✱) | ✱ `gearbox-motor` · ✱ `crane-wheel` · ✱ `bearing` · ＋ `wheel-block` ویلبلاک |
| برق‌رسانی (`power-supply` ✱) | ✱ `busbar-power-line` · ✱ `c-rail-power-line` · ✱ `wire-rope-power-line` · ✱ `current-collector` · ✱ `wire-and-cable` · 🔶 `box-rail` باکس‌ریل · 🔶 `beam-power-line` خط برق تیرآهنی |
| ترولی (`trolleys` ＋) | ＋ `trolley` ترولی (فیلتر: دستی، برقی، بکسلی، زنجیری) · ＋ `trolley-parts` قطعات ترولی |
| باربرداری (`lifting-rigging` ✱) | ✱ `loading-equipment` · ✱ `wire-rope` · ✱ `crane-hook` قلاب (نام‌های دیگر: قالب، هوک؛ فیلتر تا رسیدن محصول: قاب قرقره، شیطانک) · ＋ `shackle` شگل · ＋ `lifting-sling` تسمه · ＋ `lifting-chain` زنجیر · 🔶 `plate-clamp` ورق‌گیر · 🔶 `lifting-magnet` مگنت باربرداری · 🔶 `crane-scale` باسکول سرقلاب · 🔶 `rigging-hook` قلاب باربرداری (فیلتر: S، شاخ‌دار، گردون) · 🔶 `dynamo-hook` قلاب دینام · 🔶 `rigging-tensioner` مهارکش |
| ریل و سازه (`rail-structure` ✱) | ✱ `end-carriage` · ✱ `crane-rail` · ✱ `shock-absorber` · 🔶 `crane-cabin` کابین |

**تفاوت با پیشنهاد قبلی (۱۴ گروه):** ۱۱ گروه. قلاب گروه جدا نشد (ریدایرکت کمتر). «قطع‌کن حد» دسته‌ی جدا نشد، چون همان
میکروسوئیچ حد است و دو صفحه با هم رقابت می‌کنند.

**فرستنده و گیرنده فعلاً دسته نیستند:** دسته‌ی `remote-control` محتوای کمی دارد و جدا کردن محصولاتش آن را ضعیف‌تر
می‌کند. هر کدام صفحه‌ی محصول خودش را دارد؛ دسته‌ی جدا وقتی هر زیرنوع ۵+ محصول داشت (اصل ۴). همین برای قطعات ریموت.

⚠️ **اصل ۱ و فیلترها:** قاب قرقره و شیطانک جدا فروخته می‌شوند؛ «فیلتر» بودنشان موقت است تا محصول و جستجوی جدا داشته باشند.

**ترتیب گروه‌ها در منو:** امروز ترتیب = شناسه‌ی ترم وردپرس، پس گروه‌های تازه ته منو می‌افتند و ترتیب جدول بالا دیده
نمی‌شود. پیشنهاد: فیلد «ترتیب» روی ترم در وردپرس (انتشار افزونه + تغییر مولد تاکسونومی).

**متن گروه‌ها (در وردپرس، قاعده‌ی ۱۰):** هر گروه تازه یا تغییرنام‌داده معرفی، عبارت کلیدی و «نام‌های دیگر» تازه می‌خواهد.
معرفی امروزِ `hoist-accessories` هنوز از «مجموعه‌ی کامل جرثقیل» حرف می‌زند که به گروه `hoists` می‌رود؛ معرفی
`control-safety` درباره‌ی ایمنی است.

## ۴. نشانی‌هایی که عوض می‌شوند (۳۰۱ در `src/data/legacy-redirects.mjs`)

| از | به |
|---|---|
| `/categories/control-safety/microswitch/` | `/categories/sensors-limit/microswitch/` |
| `/categories/control-safety/load-cell/` | `/categories/sensors-limit/load-cell/` |
| `/categories/control-safety/anti-collision/` | `/categories/sensors-limit/anti-collision/` |
| `/categories/control-safety/inverter/` | `/categories/electrical-panel/inverter/` |
| `/categories/control-safety/contactor/` | `/categories/electrical-panel/contactor/` |
| `/categories/control-safety/panel-equipment/` | `/categories/electrical-panel/panel-equipment/` |
| `/categories/hoist-accessories/wire-rope-hoist/` | `/categories/hoists/wire-rope-hoist/` |
| `/categories/hoist-accessories/electric-chain-hoist/` | `/categories/hoists/electric-chain-hoist/` |
| `/categories/hoist-accessories/manual-chain-hoist/` | `/categories/hoists/manual-chain-hoist/` |

`/categories/control-safety/` و `/categories/lifting-rigging/` (دارای کلیک) و `remote-control` تغییر نمی‌کنند. نام نمایشی
گروه `control-safety` و `hoist-accessories` عوض می‌شود. ⚠️ `control-safety` کلیک دارد و نام تازه واژه‌ی «ایمنی» را ندارد.

**ترتیب انتشار:** deploy زمان‌بندی‌شده خودش build می‌کند. اگر جابه‌جایی وردپرس پیش از رسیدن ریدایرکت‌ها دیده شود،
نشانی‌های قدیمی ۴۰۴ می‌شوند. پس: ریدایرکت‌ها آماده‌ی push، مهاجرت وردپرس، و بی‌درنگ push و build در یک بازه.

## ۵. پیشنهاد اجرا: دو موج

- **موج ۱:** گروه‌های `sensors-limit`، `electrical-panel`، `hoists` با دسته‌های جابه‌جاشده و ۳۰۱. منو: ۱۰ گروه.
- **موج ۲:** هر دسته‌ی تازه همراه اولین محصولش؛ گروه `trolleys` هم همین‌جا (امروز هیچ دسته‌ی موجودی ندارد).
  دسته‌ی خالی noindex است و ارزشی ندارد.

منو از ۷ در پایان به ۱۱ گروه می‌رسد: **پیش از پیاده‌سازی ماکت منو** باید تأیید شود.

## ۶. تصمیم‌هایی که با کارفرماست

1. ~~۱۱ گروه بالا تأیید است؟~~ **تأیید شد** (کارفرما، ۱۶ آذر ۱۴۰۵، پس از دیدن ماکت منو).
2. کدام ردیف‌های 🔶 را واقعاً می‌فروشید؟ «کلید قدرت» دقیقاً چه قطعه‌ای است؟
3. دو سطح صفحه (پیشنهاد) یا سطح سوم؟
4. دو موج (پیشنهاد) یا همه یک‌جا؟
5. فرستنده/گیرنده/قطعات ریموت: تا ۵+ محصول فیلتر (پیشنهاد) یا از حالا دسته؟
6. ترتیب منو: فیلد «ترتیب» در وردپرس (پیشنهاد) یا گروه‌های تازه ته منو؟
