// scripts/content/content.test.mjs — npm run test:content
// قاعده‌ی ۶: هر قاعده‌ی lint روی ورودی خرابِ شناخته‌شده قرمز می‌شود و روی ورودی سالم سبز.
import { brandNoun, brandTail, DEFAULT_BRAND_TAIL } from '../../src/lib/brand-heading.mjs';
import { compileContent, parseFaq, parseParts, parseHeading, extractDirectives, imageSize, plainText as lintText } from './compile.mjs';
import { lintDoc, norm, shingles, VISUAL_DEBT, KEYWORD_DEBT, PHOTO_DEBT, INSIGHT_DEBT } from './lint.mjs';
import { readFileSync, existsSync } from 'node:fs';

let failed = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `\n      got  ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`}`);
  if (!ok) failed++;
};
const has = (name, issues, rule, level = 'error') => {
  const ok = issues.some((i) => i.rule === rule && i.level === level);
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → ${JSON.stringify(issues.map((i) => `${i.level}:${i.rule}`))}`}`);
  if (!ok) failed++;
};
const hasNot = (name, issues, rule) => {
  const ok = !issues.some((i) => i.rule === rule);
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → ${JSON.stringify(issues.filter((i) => i.rule === rule))}`}`);
  if (!ok) failed++;
};

const GOOD = `---
kind: article
slug: sample-pairing
title: جفت کردن ریموت ساگا با گیرنده
blogCategory: آموزش فنی
featured: images/pair.jpg
reviewer: expert-reviewer
author: writer-one
primaryKeyword: جفت کردن ریموت ساگا
intent: informational
excerpt: راهنمای گام‌به‌گام جفت کردن ریموت ساگا با گیرنده طبق دفترچه‌ی سازنده؛ پیش‌نیازها، مراحل و هشدار کارگاه‌های چندریموتی.
sources:
  - { title: دفترچه SAGA1-L12, url: https://example.com }
newInsights:
  - کد شناسه روی گیرنده نوشته می‌شود، نه روی فرستنده (دفترچه)
---
برای **جفت کردن ریموت ساگا** با گیرنده‌ی تازه، فرستنده کد شناسه را روی گیرنده می‌نویسد. [ریموت ساگا L12](/products/saga-saga1-l12/) و [دسته‌ی ریموت](/categories/control-safety/remote-control/) و [راهنمای عیب‌یابی](/blog/saga-troubleshooting/).

![مراحل جفت کردن فرستنده با گیرنده](images/pair.jpg "مراحل")

## پیش‌نیازهای جفت کردن ریموت ساگا {nav="پیش‌نیازها"}
هم‌مدل و هم‌کانال.

| مورد | مقدار |
|---|---|
| کانال | یکسان |

![نمودار مراحل جفت کردن](images/pair-chart.jpg "نمودار")

:::callout warning هشدار
همه‌ی رادیوهای هم‌مدل در برد اثر می‌گیرند.
:::

:::aside
نکته‌ی کناری.
:::

## پرسش‌های متداول
:::faq
### چند دقیقه فرصت دارم؟
چهار دقیقه پس از روشن کردن گیرنده.
### کلید چه نقشی دارد؟
بی‌اثر است.
:::

## ویدیو
:::video url="https://www.aparat.com/v/inl6nb2" alt="ویدیوی جفت کردن"

## کمک می‌خواهید؟
[![ویژه‌ی صفحه: تماس برای جفت کردن ریموت ساگا](images/pair-ad.jpg)](/contact/)

برای جفت کردن ریموت خودتان تماس بگیرید.
`;

console.log('── کامپایل');
const g = compileContent(GOOD, { file: 'a.md' });
eq('بی خطای نحوی', g.errors, []);
eq('انواع بلوک به ترتیب', g.blocks.map((b) => b.type), ['text', 'text', 'faq', 'media', 'text']);
eq('مقدمه بی‌عنوان', g.blocks[0].heading, '');
eq('برچسب ناوبری از {nav}', g.blocks[1].nav_label, 'پیش‌نیازها');
eq('عنوان بدون {nav}', g.blocks[1].heading, 'پیش‌نیازهای جفت کردن ریموت ساگا');
eq('کادر هشدار با کلاس سایت', /<div class="cy-callout cy-callout--warning"><strong>هشدار<\/strong>/.test(g.blocks[1].body), true);
eq('ستون کناری جدا', g.blocks[1].aside, '<p>نکته‌ی کناری.</p>');
eq('FAQ دو پرسش', g.blocks[2].faqs.length, 2);
eq('ویدیو', g.blocks[3].media[0], { kind: 'video', video_url: 'https://www.aparat.com/v/inl6nb2', alt: 'ویدیوی جفت کردن', caption: '' });
eq('تصویر خط جدا ← figure با نشانگر رسانه', /<figure><img src="\{\{asset:images\/pair\.jpg\}\}" alt="مراحل جفت کردن فرستنده با گیرنده"><figcaption>مراحل<\/figcaption><\/figure>/.test(g.blocks[0].body), true);
eq('دارایی ثبت شد', g.assets, [{ file: 'images/pair.jpg', alt: 'مراحل جفت کردن فرستنده با گیرنده', role: 'inline' }, { file: 'images/pair-chart.jpg', alt: 'نمودار مراحل جفت کردن', role: 'inline' }, { file: 'images/pair-ad.jpg', alt: 'ویژه‌ی صفحه: تماس برای جفت کردن ریموت ساگا', role: 'inline' }]);
eq('parseHeading', parseHeading('عنوان بلند {nav="کوتاه"}'), { heading: 'عنوان بلند', nav: 'کوتاه' });
eq('parseFaq پاسخ چندخطی', parseFaq('### الف؟\nیک\nدو'), [{ q: 'الف؟', a: 'یک دو' }]);
eq('parseParts', parseParts('- شستی | control-switch | فرسودگی'), [{ name: 'شستی', category: 'control-switch', reason: 'فرسودگی' }]);
eq('دستور بسته‌نشده خطا می‌دهد', extractDirectives(':::faq\n### q?').directives[0].error !== undefined, true);
eq('دستور بلوکی داخل متن خطا', compileContent('---\nkind: article\n---\n## الف\nمتن\n:::faq\n### q؟\nا\n:::').errors.length > 0, true);
eq('nav روی H3 خطا', compileContent('---\nkind: article\n---\n## ب {nav="ب"}\nمتن\n### ج {nav="ج"}\nمتن').errors.some((e) => /nav/.test(e)), true);
eq('nav روی H2 مجاز', compileContent('---\nkind: article\n---\n## ب {nav="ب"}\nمتن\n### ج\nمتن').errors.length, 0);
eq('H1 در متن خطا', compileContent('---\nkind: article\n---\n# عنوان\n## ب\nمتن').errors.some((e) => /سطح ۱/.test(e)), true);
eq('norm یکسان‌سازی ی/ک/نیم‌فاصله/رقم', norm('ريموت‌ كنترل  ۱۲'), 'ریموت کنترل 12');

eq('جدول با کلاس سایت', /<table class="cy-compare">/.test(compileContent('---\nkind: article\n---\n|a|b|\n|-|-|\n|1|2|').blocks[0].body), true);
const png = Buffer.alloc(32); png.writeUInt32BE(0x89504e47, 0); png.writeUInt32BE(1600, 16); png.writeUInt32BE(900, 20);
eq('ابعاد PNG', imageSize(png), { width: 1600, height: 900 });
const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 0x03, 0x84, 0x06, 0x40, 3, 0, 0, 0]);
eq('ابعاد JPEG (SOF0)', imageSize(jpg), { width: 1600, height: 900 });
eq('فایل خراب ← null', imageSize(Buffer.from('not an image')), null);

console.log('── lint روی ورودی سالم');
const ok = lintDoc(g, { registry: [], routes: new Set(['/products/saga-saga1-l12/', '/categories/control-safety/remote-control/', '/blog/saga-troubleshooting/']) });
eq('بی خطا', ok.filter((i) => i.level === 'error'), []);

console.log('── lint روی ورودی خراب');
const bad = (patch) => lintDoc(compileContent(GOOD.replace(...patch), { file: 'a.md' }), { registry: [] });
has('بی نمودار (قاعده‌ی ۱۴)', bad(['images/pair-chart.jpg', 'images/pair-two.jpg']), 'visuals');
has('بی عکس، فقط نمودار (قاعده‌ی ۱۴)', lintDoc(compileContent(GOOD.replaceAll('images/pair.jpg', 'images/pair-map.jpg').replace('images/pair-ad.jpg', 'images/pair-ad-map.jpg'), { file: 'a.md' }), { registry: [] }), 'visuals');
has('بی عکس پایانی (قاعده‌ی ۱۵)', bad(['[![ویژه‌ی صفحه: تماس برای جفت کردن ریموت ساگا](images/pair-ad.jpg)](/contact/)', 'بدون عکس.']), 'photos');
has('عکس پایانی بی لینک تماس (قاعده‌ی ۱۵)', bad(['](/contact/)', '](/products/saga-saga1-l12/)']), 'photos');
has('عکس پایانی نمودار است نه عکس (قاعده‌ی ۱۵)', bad(['images/pair-ad.jpg', 'images/pair-ad-chart.jpg']), 'photos');
hasNot('عکس‌های کامل = سالم (قاعده‌ی ۱۵)', ok, 'photos');
// دسته، تصویر شاخص و بازبین مقاله (۳۰ آذر ۱۴۰۵) — هر قاعده روی ورودی خراب
has('مقاله بی دسته‌ی وردپرس = خطا', bad(['blogCategory: آموزش فنی\n', '']), 'blog-category');
has('مقاله بی تصویر شاخص = خطا', bad(['featured: images/pair.jpg\n', '']), 'featured');
has('تصویر شاخص خارج از تصویرهای مقاله = خطا', bad(['featured: images/pair.jpg', 'featured: images/elsewhere.jpg']), 'featured');
hasNot('مقاله بی بازبین فنی = سالم (اختیاری از ۱ دی ۱۴۰۵)', bad(['reviewer: expert-reviewer\n', '']), 'reviewer');
has('بازبین با نویسنده یکی = خطا', bad(['reviewer: expert-reviewer', 'reviewer: writer-one']), 'reviewer');
has('بازبین نامک نامعتبر = خطا', bad(['reviewer: expert-reviewer', 'reviewer: Ali Reza']), 'reviewer');

has('بی جدول (قاعده‌ی ۱۴)', bad(['| مورد | مقدار |\n|---|---|\n| کانال | یکسان |', 'کانال یکسان.']), 'visuals');
has('لینک در سرستون جدول (قاعده‌ی ۱۷)', bad(['| مورد | مقدار |', '| مورد | [مقدار](/contact/) |']), 'link-in-th');
hasNot('لینک در خانه‌ی عادی جدول', bad(['| کانال | یکسان |', '| کانال | [یکسان](/contact/) |']), 'link-in-th');
has('بی حرف تازه (قاعده‌ی ۲۲)', bad(['newInsights:\n  - کد شناسه روی گیرنده نوشته می‌شود، نه روی فرستنده (دفترچه)\n', '']), 'insight');
has('حرف تازه‌ی پرکننده و کوتاه (قاعده‌ی ۲۲)', bad(['کد شناسه روی گیرنده نوشته می‌شود، نه روی فرستنده (دفترچه)', 'دارد']), 'insight');
hasNot('صفحه با حرف تازه = سالم', bad(['intent: informational', 'intent: informational']), 'insight');
has('عبارت هدف غایب از متن (قاعده‌ی ۱۳)', bad(['intent: informational', 'intent: informational\nsecondaryKeywords: [رسیور ساگا]']), 'keyword-visible');
hasNot('عبارت هدف حاضر در متن', bad(['intent: informational', 'intent: informational\nsecondaryKeywords: [ریموت ساگا L12]']), 'keyword-visible');
has('کلیدواژه نه در عنوان', bad(['title: جفت کردن ریموت ساگا با گیرنده', 'title: راهنمای گیرنده']), 'keyword-title');
has('کلیدواژه نه در ابتدای متن', bad(['برای **جفت کردن ریموت ساگا** با', 'برای اتصال با']), 'keyword-intro');
has('excerpt بلند', bad([/excerpt: .*/, `excerpt: ${'الف '.repeat(60)}`]), 'excerpt-length');
has('بی منبع (قاعده‌ی ۲)', bad([/sources:\n.*\n/, '']), 'sources');
has('ادعای نمایندگی رسمی (قاعده‌ی ۳)', bad(['هم‌مدل و هم‌کانال.', 'نمایندگی رسمی ساگا در ایران.']), 'dealer-claim');
has('نشان 🔶 مانده', bad(['هم‌مدل و هم‌کانال.', 'ولتاژ 🔶']), 'unverified');
has('لینک بی «/» پایانی', bad(['(/products/saga-saga1-l12/)', '(/products/saga-saga1-l12)']), 'link-slash');
hasNot('پیوند فایل PDF کاتالوگ بی «/» مجاز', bad(['(/products/saga-saga1-l12/)', '(/catalogs/files/saga-l12-manual.pdf)']), 'link-slash');
has('فقط PDF کاتالوگ استثناست، نه هر پسوند', bad(['(/products/saga-saga1-l12/)', '(/catalogs/files/saga-l12.html)']), 'link-slash');
has('PDF بیرون از /catalogs/files/ استثنا نیست', bad(['(/products/saga-saga1-l12/)', '(/products/saga-l12.pdf)']), 'link-slash');
has('مقاله با کمتر از ۳ لینک داخلی', lintDoc(compileContent(GOOD.replace('و [راهنمای عیب‌یابی](/blog/saga-troubleshooting/)', '').replace('](/contact/)', '](https://example.com/)'), { file: 'a.md' }), { registry: [] }), 'internal-links');
has('تصویر بی alt', bad(['![مراحل جفت کردن فرستنده با گیرنده]', '![]']), 'alt');
has('FAQ بی‌پاسخ', bad(['بی‌اثر است.', '']), 'faq');
has('عنوان تکراری', bad(['## ویدیو', '## پرسش‌های متداول']), 'heading-dup');
has('ویدیو از دامنه‌ی ناشناخته', bad(['https://www.aparat.com/v/inl6nb2', 'https://evil.example/v/x']), 'video');
has('بی intent', bad(['intent: informational\n', '']), 'intent');
has('بی عنصر بصری', lintDoc(compileContent('---\nkind: article\nslug: a\ntitle: الف ب\nprimaryKeyword: الف\nintent: informational\nexcerpt: x\nsources: [1]\n---\nالف متن\n## ب\nمتن'), {}), 'visual');
const reg = [{ file: 'other.md', kind: 'product', slug: 'x', primaryKeyword: 'جفت‌کردن ريموت ساگا' }];
has('هم‌نوع‌خواری: همان کلیدواژه با املای دیگر', lintDoc(g, { registry: reg }), 'cannibalization');
hasNot('خود فایل با خودش مقایسه نمی‌شود', lintDoc(g, { registry: [{ file: 'a.md', kind: 'article', slug: 'sample-pairing', primaryKeyword: 'جفت کردن ریموت ساگا' }] }), 'cannibalization');
const prod = compileContent(GOOD.replace('kind: article', 'kind: product'), { file: 'p.md' });
has('محصول بی گالری', lintDoc(prod, {}), 'gallery');
has('محصول بی برند', lintDoc(prod, {}), 'product');
has('محصول بی جدول داخل متن (درس L10) = خطا', lintDoc(compileContent(GOOD.replace('kind: article', 'kind: product').replace('| مورد | مقدار |\n|---|---|\n| کانال | یکسان |', ''), { file: 'p.md' }), {}), 'product-visual');
has('محصول بی برچسب اصالت = هشدار', lintDoc(prod, {}), 'authenticity', 'warn');
has('محصول بی aka (قاعده‌ی ۱۱) = خطا', lintDoc(prod, {}), 'variants');
has('مدل L10 در عنوان بی «ال ۱۰» در aka = خطا', lintDoc(compileContent(GOOD.replace('kind: article', 'kind: product\naka: [SAGA L10, ریموت ساگا L10]').replace(/title: .*/, 'title: ریموت ساگا L10'), { file: 'p.md' }), {}), 'variants');
hasNot('aka با «ال ۱۰» = بی خطای variants', lintDoc(compileContent(GOOD.replace('kind: article', 'kind: product\naka: [ریموت ساگا ال ۱۰, SAGA L10]').replace(/title: .*/, 'title: ریموت ساگا L10'), { file: 'p.md' }), {}), 'variants');
has('مدل L8B (پسوند حرف) بی «ال ۸» در aka = خطا', lintDoc(compileContent(GOOD.replace('kind: article', 'kind: product\naka: [SAGA L8B, ریموت ساگا L8B]').replace(/title: .*/, 'title: ریموت ساگا L8B'), { file: 'p.md' }), {}), 'variants');
{
  const V = (list, extra = '') => lintDoc(compileContent(GOOD.replace('kind: article', `kind: product${extra}\nvariants:\n${list.map((v) => `  - ${JSON.stringify(v)}`).join('\n')}`).replace('هم‌مدل و هم‌کانال.', 'مدل‌های L6B و L8.'), { file: 'p.md' }), { registry: [{ file: 'o.md', kind: 'product', slug: 'taken', primaryKeyword: 'ی' }] });
  const v = (label, over = {}) => ({ slug: `rx-${label.toLowerCase()}`, label, title: `گیرنده ${label}`, aka: ['یک', 'دو'], ...over });
  const word = ['L6B', 'L8'];
  hasNot('مدل‌های سالم', V([v(word[0]), v(word[1])]), 'variant-list');
  for (const [name, list, extra] of [
    ['یک مدل', [v(word[0])]],
    ['قیمت در فایل', [v(word[0], { price: 1 }), v(word[1])]],
    ['موجودی در فایل', [v(word[0], { stock: 'in_stock' }), v(word[1])]],
    ['نامک تکراری', [v(word[0], { slug: 'same' }), v(word[1], { slug: 'same' })]],
    ['مدل بی aka', [v(word[0], { aka: [] }), v(word[1])]],
    ['مدلی که متن نامش را نبرده', [v('ZZ99'), v(word[1])]],
    ['مدلی که هنوز فایل جدا دارد', [v(word[0], { slug: 'taken' }), v(word[1])]],
    ['عکسی که در گالری نیست', [v(word[0], { image: 'images/zz.jpg' }), v(word[1], { image: 'images/zz.jpg' })]],
    ['فقط یک مدل عکس دارد', [v(word[0], { image: 'images/zz.jpg' }), v(word[1])]],
    ['sku روی صفحه‌ی مشترک', [v(word[0]), v(word[1])], '\nsku: ABC'],
  ]) has(`مدل‌ها: ${name} = خطا`, V(list, extra ?? ''), 'variant-list');
}
has('برچسب اصالت ناشناخته = خطا', lintDoc(compileContent(GOOD.replace('kind: article', 'kind: product\nauthenticity: genuine'), { file: 'p.md' }), {}), 'authenticity');

console.log('── برچسب یکسان مشخصات ریموت (درس «—» در انتخاب‌گر صفحه‌ی اصلی)');
{
  const rm = (rows) => lintDoc(compileContent(GOOD.replace('kind: article', `kind: product\ncategories: [remote-control]\nspecs:\n${rows.map(([l, v]) => `  - { label: ${l}, value: ${v} }`).join('\n')}`), { file: 'p.md' }), {});
  const SET = [['نوع', 'ست کامل؛ فرستنده و گیرنده'], ['کلیدهای حرکت', '۶ کلید تک سرعته؛ UP، DOWN'], ['برد موثر', 'تا ۱۰۰ متر'], ['درجه حفاظت', 'IP65']];
  hasNot('ست کامل با برچسب‌های یگانه = سالم', rm(SET), 'spec-label');
  has('L8 پیش از اصلاح: کلیدها زیر «دکمه‌های دسته» = خطا', rm([SET[0], ['دکمه‌های دسته', '۸ دکمه‌ی گرد'], SET[2], SET[3]]), 'spec-label');
  has('«برد» به‌جای «برد موثر» = خطا', rm([SET[0], SET[1], ['برد', 'تا ۱۰۰ متر'], SET[3]]), 'spec-label');
  has('L12 پیش از اصلاح: «تعداد نقاط فرمان» = خطا', rm([...SET, ['تعداد نقاط فرمان', '۱۱ دو سرعته']]), 'spec-label');
  has('«دو پله» به‌جای «دو سرعته» = خطا', rm([SET[0], ['کلیدهای حرکت', '۴ کلید دو پله؛ UP'], SET[2], SET[3]]), 'spec-label');
  hasNot('ست جوی‌استیکی (L40) = سالم', rm([SET[0], ['کلیدهای حرکت', '۲ جوی‌استیک ۵ سرعته؛ چهار جهت'], SET[2], SET[3]]), 'spec-label');
  has('جوی‌استیک با «پنج‌پله» به‌جای «N سرعته» = خطا', rm([SET[0], ['کلیدهای حرکت', '۲ جوی‌استیک پنج‌پله'], SET[2], SET[3]]), 'spec-label');
  hasNot('گیرنده‌ی تنها کلید لازم ندارد', rm([['نوع', 'گیرنده (رسیور) تنها، بدون فرستنده'], SET[2], SET[3]]), 'spec-label');
}

console.log('── متن محصول از قیمت خبر نمی‌دهد (کارفرما، ۲۲ آذر ۱۴۰۵)');
{
  // جمله‌های خراب، عیناً از صفحه‌های منتشرشده‌ی L6B، L8B و L10.
  const withText = (s) => lintDoc(compileContent(GOOD.replace('kind: article', 'kind: product') + `\n\n## قیمت و خرید\n${s}\n`, { file: 'p.md' }), {});
  has('«قیمتی روی صفحه نمی‌گذاریم»', withText('قیمتی روی صفحه نمی‌گذاریم؛ زنگ بزنید.'), 'price-state');
  has('«فروش استعلامی است»', withText('فروش استعلامی است و قیمت روز با پیش‌فاکتور اعلام می‌شود.'), 'price-state');
  has('بخش با برچسب ناوبری «استعلام»', lintDoc(compileContent(GOOD.replace('kind: article', 'kind: product') + '\n\n## دسته می‌خواهید؟ {nav="استعلام"}\nعکس پلاک را بفرستید.\n', { file: 'p.md' }), {}), 'price-state');
  hasNot('ارجاع به جعبه‌ی خرید = سالم', withText('قیمت در جعبه‌ی خرید بالای همین صفحه است.'), 'price-state');
  hasNot('مقاله می‌تواند از استعلام بنویسد', lintDoc(compileContent(GOOD + '\n\n## خرید\nبرای استعلام زنگ بزنید.\n', { file: 'a.md' }), {}), 'price-state');
}

console.log('── برند (۲۲ آذر ۱۴۰۵)');
{
  // title فایل برند نام برند است؛ کلیدواژه با H1 ساخته‌شده («قطعات {نام}») سنجیده می‌شود.
  const BRAND = GOOD.replace('kind: article', 'kind: brand\nbrandFields: { seo_desc: قطعات ساگا با کد فنی., founded_year: "1994" }').replace(/title: .*/, 'title: ساگا').replace('primaryKeyword: جفت کردن ریموت ساگا', 'primaryKeyword: قطعات ساگا');
  const brand = (...patch) => lintDoc(compileContent(patch.length ? BRAND.replace(...patch) : BRAND, { file: 'b.md' }), { registry: [] });
  hasNot('کلیدواژه «قطعات ساگا» با title «ساگا» = سالم', brand(), 'keyword-title');
  hasNot('brandFields درست = سالم', brand(), 'brand-fields');
  has('کلیدواژه‌ی برند دیگر = خطا', brand('title: ساگا', 'title: دماگ'), 'keyword-title');
  eq('H1 صفحه‌ی برند از brandNoun چاپ می‌شود', /const noun = brandNoun\(brand\.slug\)[\s\S]*<h1[^>]*>\s*\{noun\} \{brand\.nameFa\}/.test(readFileSync('src/pages/brands/[slug].astro', 'utf8')), true);
  eq('ایکوزی و ساگا با «ریموت کنترل» آغاز می‌شوند، بقیه با «قطعات»', [brandNoun('ikusi'), brandNoun('saga'), brandNoun('stahl')], ['ریموت کنترل', 'ریموت کنترل', 'قطعات']);
  for (const slug of ['saga', 'rexon', 'demag', 'kito', 'balkancar']) eq(`عنوان ${slug} عبارت خرید خودش را دارد`, brandTail(slug) !== DEFAULT_BRAND_TAIL && /قیمت/.test(brandTail(slug)), true);
  eq('برندی که هم‌اکنون دیده می‌شود عنوانش عوض نشده', brandTail('stahl'), DEFAULT_BRAND_TAIL);
  const IKUSI = [/slug: .*/, 'slug: ikusi'];
  has('«قطعات ساگا» برای برندی با H1 «ریموت کنترل …» = خطا', brand(...IKUSI), 'keyword-title');
  has('برند بی عکس پایانی (قاعده‌ی ۱۵)', brand('](/contact/)', '](/products/saga-saga1-l12/)'), 'photos');
  has('برند بی منبع (قاعده‌ی ۲)', brand(/sources:\n.*\n/, ''), 'sources');
  has('فیلد ناشناخته در brandFields', brand('founded_year', 'foundedYear'), 'brand-fields');
  has('عدد بی گیومه در brandFields', brand('"1994"', '1994'), 'brand-fields');
  hasNot('founded_year: null = پاک‌کردن آگاهانه', brand('"1994"', 'null'), 'brand-fields');
  has('seo_desc: null رد می‌شود', brand('seo_desc: قطعات ساگا با کد فنی.', 'seo_desc: null'), 'brand-fields');
  has('seo_desc بلند', brand('قطعات ساگا با کد فنی.', 'الف '.repeat(60)), 'brand-fields');
  has('ادعای نمایندگی در seo_desc (قاعده‌ی ۳)', brand('قطعات ساگا با کد فنی.', 'نمایندگی رسمی ساگا'), 'dealer-claim');
}

console.log('── هرگز تکرار (کارفرما، ۲۹ آبان ۱۴۰۵)');
{
  const asset = (file, role) => ({ file, abs: `/nope/${file}`, alt: 'تصویر آزمون قطعه', role, width: 800, height: 800 });
  const base = compileContent(GOOD.replace('kind: article', 'kind: product'), { file: 'p.md' });
  const withAssets = (assets) => ({ ...base, assets });
  has('همان تصویر در گالری و متن = خطا (همان باگ صفحه‌ی L12)', lintDoc(withAssets([asset('images/a.jpg', 'gallery'), asset('images/a.jpg', 'inline')]), {}), 'image-dup');
  has('همان تصویر دو بار در گالری = خطا', lintDoc(withAssets([asset('images/a.jpg', 'gallery'), asset('images/a.jpg', 'gallery')]), {}), 'image-dup');
  has('محصول با یک عکس گالری (قاعده‌ی ۱۵)', lintDoc(withAssets([asset('images/a.jpg', 'gallery'), ...base.assets]), {}), 'photos');
  hasNot('محصول با دو عکس گالری (قاعده‌ی ۱۵)', lintDoc(withAssets([asset('images/a.jpg', 'gallery'), asset('images/b.jpg', 'gallery'), ...base.assets]), {}), 'photos');
  hasNot('تصویرهای متفاوت = سالم', lintDoc(withAssets([asset('images/a.jpg', 'gallery'), asset('images/b.jpg', 'inline')]), {}), 'image-dup');
  const other = { file: 'o.md', kind: 'product', slug: 'o', primaryKeyword: 'دیگر', cover: 'name:images/a.jpg', shingles: new Set() };
  has('تصویر اول گالری مشترک با محصول دیگر = خطا', lintDoc(withAssets([asset('images/a.jpg', 'gallery')]), { registry: [other] }), 'cover-dup');
  const copy = { ...other, cover: null, shingles: shingles(lintText(base)) };
  has('متن کپی‌شده در صفحه‌ی دیگر = خطا', lintDoc(base, { registry: [copy] }), 'text-dup');
  hasNot('متن مستقل = سالم', lintDoc(base, { registry: [{ ...copy, shingles: shingles('متنی کاملاً دیگر درباره‌ی گیرنده با واژه‌های خودش که هیچ جمله‌ی مشترکی ندارد و فقط برای آزمون نوشته شده است') }] }), 'text-dup');
}

console.log('── ویدیو + کاتالوگ برند (قاعده‌ی ۱۹، ۲۵ آذر ۱۴۰۵)');
{
  const ASK = GOOD + '\n\n## کدام باتری؟\n';
  has('پرسشی که با جدول شروع می‌شود = هشدار', lintDoc(compileContent(ASK + '| الف | ب |\n|---|---|\n| ۱ | ۲ |\n', { file: 'a.md' }), {}), 'answer-first', 'warn');
  hasNot('پرسش با جمله‌ی پاسخ = سالم', lintDoc(compileContent(ASK + 'باتری قلمی.\n\n| الف | ب |\n|---|---|\n| ۱ | ۲ |\n', { file: 'a.md' }), {}), 'answer-first');
  const NOVID = GOOD.replace(/## ویدیو\n:::video[^\n]*\n/, '');
  eq('NOVID واقعاً بی ویدیو است', compileContent(NOVID, { file: 'a.md' }).videos.length, 0);
  // کارفرما ۲۵ آذر: ویدیو یادآور است، نه مانع انتشار — هشدار، هرگز خطا.
  has('صفحه بی ویدیو = هشدار', lintDoc(compileContent(NOVID, { file: 'a.md' }), {}), 'media', 'warn');
  hasNot('صفحه بی ویدیو خطا نیست', lintDoc(compileContent(NOVID, { file: 'a.md' }), {}).filter((i) => i.level === 'error'), 'media');
  has('ویدیو بی نشانی شمرده نمی‌شود', lintDoc(compileContent(NOVID + '\n\n## ویدیو\n:::video alt="خالی"\n', { file: 'a.md' }), {}), 'media', 'warn');
  hasNot('صفحه با یک ویدیو = سالم', lintDoc(compileContent(GOOD, { file: 'a.md' }), {}), 'media');
  const BR = GOOD.replace('kind: article', 'kind: brand\nbrandFields: { seo_desc: قطعات ساگا با کد فنی. }').replace(/title: .*/, 'title: ساگا').replace(/slug: .*/, 'slug: saga');
  has('برند بی کاتالوگ = خطا', lintDoc(compileContent(BR, { file: 'b.md' }), { registry: [] }), 'brand-catalog');
  hasNot('برند با کاتالوگ = سالم', lintDoc(compileContent(BR, { file: 'b.md' }), { registry: [{ file: 'c.md', kind: 'catalog', slug: 'c', brand: 'saga', shingles: new Set() }] }), 'brand-catalog');
  hasNot('برند با کاتالوگ پنل = سالم', lintDoc(compileContent(BR.replace('kind: brand', 'kind: brand\npanelCatalogs: [saga-manual]'), { file: 'b.md' }), { registry: [] }), 'brand-catalog');
  has('panelCatalogs با نامک نامعتبر شمرده نمی‌شود', lintDoc(compileContent(BR.replace('kind: brand', 'kind: brand\npanelCatalogs: ["دفترچه"]'), { file: 'b.md' }), { registry: [] }), 'brand-catalog');
  hasNot('برند با noCatalog مستدل = سالم', lintDoc(compileContent(BR.replace('kind: brand', 'kind: brand\nnoCatalog: سازنده هیچ PDF عمومی منتشر نمی‌کند'), { file: 'b.md' }), { registry: [] }), 'brand-catalog');
}

console.log('── فهرست بدهی فقط کوتاه می‌شود');
for (const [rule, debt] of [['visuals', VISUAL_DEBT], ['keyword-visible', KEYWORD_DEBT], ['photos', PHOTO_DEBT], ['insight', INSIGHT_DEBT]]) {
  for (const page of debt) {
    const [kind, slug] = page.split('/');
    const file = `content/${kind === 'category' ? 'categories' : `${kind}s`}/${slug}/index.md`; // ⚠️ «categorys» نه: بدهی دسته بی‌صدا «درست‌شده» دیده می‌شد
    const still = existsSync(file) && lintDoc(compileContent(readFileSync(file, 'utf8'), { file }), {}).some((i) => i.rule === rule);
    eq(`${page} هنوز در ${rule} بدهکار است (وگرنه از فهرست حذف شود)`, still, true);
  }
}

if (failed) {
  console.error(`\n❌ ${failed} مورد ناموفق`);
  process.exit(1);
}
console.log('\n✅ همه‌ی آزمون‌های سیستم محتوا گذشت.');
