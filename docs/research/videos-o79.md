# ویدیوی صفحه‌های بی ویدیو (قاعده‌ی ۱۹؛ backlog O79، O76)

روند هر ویدیو: (۱) متن گوینده از همین فایل، فقط با واقعیت‌های متن صفحه؛ (۲) کارفرما صدا را با Gemini می‌سازد و فایل WAV
را در `gemini/photos/` کنار عکس‌های همان صفحه می‌گذارد؛ (۳) دستیار زمان‌بندی را با `ffmpeg silencedetect` می‌سنجد و موشن
را روی همان زمان‌ها می‌سازد (منبع HTML با `render(t)` قطعی، مثل `gemini/photos/brands/telecrane/claude-motion-vo-src/`)؛
(۴) آپلود آپارات با کارفرما؛ (۵) `:::video` در صفحه.

⚠️ کیفیت (کارفرما، ۲۴ آذر): موشن تله‌کرین «ساده و مبتدی» بود. هر ویدیو مفهوم و چیدمان خودش را دارد، نه ستون متن راست +
عکس بریده چپ. پیش از ساخت کامل، آزمون سبک ۱۰ ثانیه‌ای. کتاب برند: Vazirmatn، JetBrains Mono برای کد، سرمه‌ای فولادی،
#F97316. هر عدد روی تصویر فقط از متن صفحه. عددها در متن گوینده با حروف نوشته شده تا Gemini درست بخواند.

ترتیب: دو دسته‌ی ریموت (پربازدیدترین صفحه‌های بی ویدیو)، HBC، پنج مقاله. فرستنده و گیرنده‌ی L10 و کونه‌کرین در دست
نشست‌های دیگرند (دستور کونه‌کرین: `docs/research/konecranes.md`).

---

## ۱. دسته‌ی فرستنده ریموت جرثقیل (`/categories/control-safety/remote-transmitter/`)

**مفهوم تصویر: «پلاک، دستک را انتخاب می‌کند».** نمای نزدیک پلاک گیرنده؛ خط نور روی MODEL می‌دود و از میان چهار دستک
(L6B، L8B، L10، L12؛ عکس `saga-remote-transmitters-lineup-01`) فقط هم‌مدلش روشن می‌ماند و بقیه خاموش و کم‌رنگ می‌شوند.
شمار کلیدها با تایپوگرافی جنبشی روی خود دکمه‌ها شمرده می‌شود (۴، ۶، ۸، ۱۱). صحنه‌ی کد: S/N و CH از برچسب به دستک نو
«کپی» می‌شود. صحنه‌ی هشدار: دستک گم‌شده با هاله‌ی نارنجی هنوز بالابر را تکان می‌دهد، سپس «کد تازه» آن را خاموش می‌کند.
۱۶:۹، حدود ۶۵ ثانیه.

**۲۵ آذر: آزمون سبک ۱۰ ثانیه‌ای ساخته شد:** `gemini/photos/categories/remote-transmitter/remote-transmitter-motion-style-test-10s.mp4` (منبع: `claude-motion-src/` کنارش؛ صحنه‌ی سه‌بعدی واقعی با کف بازتابی، پلاک با لیزر و تایپ MODEL، پرتو به دستک L8B، محو عمق میدان روی بقیه). برش دستک‌ها با `scripts/cutout.swift` از عکس استودیویی خود محصولات. منتظر نظر کارفرما و صدای Gemini.
**همان روز، کارفرما: «سبک حرفه‌ای‌تر لازم است».** پس از دیدن ارجاع‌های `smaple of design/motion templates/` (کلاژ مجله‌ای، واژه‌ی بزرگ پشت سوژه، دایره‌ی رنگی، حاشیه‌نویسی دست‌نویس، گذار فوکوس) دو آزمون تازه ساخته شد، کنار همان فایل: **A «مجله‌ای»** (`remote-transmitter-style-A-editorial-10s.mp4`؛ کاغذ روشن، «دستک» غول‌آسا پشت دستک، دایره‌ی نارنجی، حلقه و پیکان دست‌نویس دور MODEL، گذار با تاری فوکوس) و **B «سینمایی»** (`remote-transmitter-style-B-cinematic-10s.mp4`؛ استودیوی تاریک، نور سقفی با غبار، نمای ماکرو کلیدها با برچسب فنی، پلاک فلزی با جاروی نور، سایه‌نمای مدل‌های دیگر). منبع هر کدام: `claude-motion-src-A/` و `-B/`. انتخاب با کارفرما.

| زمان | فارسی (برای Gemini) | معنی |
|---|---|---|
| 0–6 | دستکِ ریموتِ جرثقیل گم شده یا شکسته؟ همیشه لازم نیست کلِ ست را عوض کنید. | Crane remote handset lost or broken? You don't always need a whole new set. |
| 6–14 | اگر چراغِ برقِ گیرنده روشن است و جرثقیل پیش از خرابی درست کار می‌کرد، یک فرستنده‌ی تکی کافی است. | If the receiver's power light is on and the crane worked before, one transmitter is enough. |
| 14–23 | مدل را از پلاکِ گیرنده بخوانید، نه از شکل و رنگِ دستک؛ چند مدلِ ساگا بدنه‌ی یکسان دارند. | Read the model on the receiver plate, not from the handset's look; several Saga models share one body. |
| 23–33 | ال شش بی، چهار کلیدِ دو پله. ال هشت بی، شش کلیدِ تک پله. ال ده، هشت کلید. و ال دوازده، یازده کلیدِ دو سرعته. | L6B: 4 two-step buttons. L8B: 6 single-step. L10: 8 buttons. L12: 11 two-speed buttons. |
| 33–40 | دستکِ ال ده به گیرنده‌ی ال دوازده نمی‌خورد؛ هر گیرنده فقط دستکِ هم‌مدلِ خودش را می‌شناسد. | An L10 handset won't work an L12 receiver; each receiver only knows its own model. |
| 40–50 | از برچسبِ پشتِ دستکِ قدیمی یا پلاکِ گیرنده عکس بگیرید؛ کد و کانال پیش از ارسال روی دستکِ نو گذاشته می‌شود. | Photograph the label on the old handset or the receiver plate; code and channel are set before shipping. |
| 50–59 | دستکِ گم‌شده تا وقتی کدِ گیرنده عوض نشده، هنوز جرثقیل را حرکت می‌دهد. اگر نگرانید، کدِ تازه بخواهید. | A lost handset still moves the crane until the code changes. If worried, ask for a new code. |
| 59–65 | عکسِ پلاک را بفرستید. کرین یدک. | Send the plate photo. Crane Yadak. |

## ۲. دسته‌ی گیرنده ریموت جرثقیل (`/categories/control-safety/remote-receiver/`)

**مفهوم تصویر: «درون تابلو».** دوربین از بیرون تابلو برق به داخل می‌رود؛ گیرنده روی بدنه‌ی تابلو می‌نشیند (نه داخل آن)،
اینورتر با هاله‌ی پارازیت دور می‌شود. صحنه‌ی ولتاژ: عدد پلاک (۲۴ / ۴۸ / ۲۲۰ / ۳۸۰) روی خط مدار فرمان قفل می‌شود.
صحنه‌ی L6B و L8B: دو جعبه‌ی هم‌شکل کنار هم، یازده سیم رنگی؛ فقط سیم خاکستری و سفید روشن می‌شوند و برچسب کارشان در هر
مدل جدا ظاهر می‌شود. صحنه‌ی ابعاد: نمودار `remote-receiver-size-comparison-02` با رشد جعبه‌ها به یک مقیاس.
۱۶:۹، حدود ۶۴ ثانیه.

| زمان | فارسی (برای Gemini) | معنی |
|---|---|---|
| 0–7 | گیرنده‌ی ریموتِ جرثقیل سوخته ولی دستک سالم است؟ گیرنده‌ی تکی کافی است. | Receiver burnt but the handset is fine? A single receiver is enough. |
| 7–16 | از برچسبِ پشتِ دستک و از پلاکِ گیرنده‌ی قدیمی عکس بگیرید، حتی اگر سوخته است؛ مدل و ولتاژ از همین پلاک خوانده می‌شود. | Photograph the handset label and the old receiver plate, even if burnt; model and voltage come from that plate. |
| 16–24 | ولتاژِ گیرنده باید با مدارِ فرمانِ تابلو یکی باشد، نه لزوماً با برقِ اصلیِ جرثقیل. | Receiver voltage must match the panel's control circuit, not necessarily the crane's main power. |
| 24–34 | گیرنده‌ی ال شش بی و ال هشت بی از بیرون یکی‌اند؛ ولی سیمِ خاکستری و سفید در این دو، کارِ دیگری می‌کنند. مدل را از پلاک بخوانید. | L6B and L8B receivers look identical, but the grey and white wires do different jobs. Read the model on the plate. |
| 34–42 | پیش از سفارش، جای جعبه را روی تابلو بسنجید؛ گیرنده‌ی ال دوازده از ال شش بی خیلی بزرگ‌تر است. | Before ordering, measure the space on the panel; the L12 receiver is much bigger than the L6B. |
| 42–50 | گیرنده را روی تابلو نصب کنید، نه داخلِ آن، و دور از اینورتر؛ جای نصب بیشترین اثر را بر برد دارد. | Mount the receiver on the panel, not inside, away from the inverter; placement affects range most. |
| 50–58 | چراغِ برقِ گیرنده خاموش است؟ اول فیوزِ تغذیه و ولتاژِ ترانس را ببینید. فیوز و رله قطعه‌ی مصرفی‌اند. | Power light off? Check the supply fuse and transformer voltage first. Fuses and relays are consumables. |
| 58–64 | عکسِ پلاک و برچسبِ دستک را بفرستید. کرین یدک. | Send the plate and handset label photos. Crane Yadak. |
