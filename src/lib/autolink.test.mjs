// آزمون لینک خودکار (O118). autolink.ts داده‌ی دسته‌ها را بی پسوند وارد می‌کند، پس با esbuild (وابستگی Vite) بسته و با تاکسونومی ساختگی
// آزموده می‌شود؛ نام‌های دسته در وردپرس عوض می‌شوند و آزمون نباید به آن‌ها گیر باشد.
import { build } from 'esbuild';

const TAXONOMY = `
export const ALL_CATEGORIES = [
  { slug: 'sling', name: 'تسمه، شگل و اسلینگ', aka: ['شکل', 'شیکل'] },
  { slug: 'rope', name: 'سیم بکسل جرثقیل سقفی', aka: ['سیم بکسل جرثقیل', 'بکسل'] },
  { slug: 'guide', name: 'کمربند جرثقیل سقفی', aka: ['راهنمای سیم‌بکسل'] },
  { slug: 'remote', name: 'ریموت کنترل جرثقیل سقفی', aka: ['ریموت جرثقیل', 'دسته فرمان'] },
  { slug: 'receiver', name: 'گیرنده ریموت جرثقیل', aka: [] },
  { slug: 'inverter', name: 'اینورتر جرثقیل سقفی', aka: ['درایو'] },
  { slug: 'hook', name: 'قلاب جرثقیل سقفی', aka: ['هوک بلاک'] },
];
export const BRANDS = [{ slug: 'demag', nameFa: 'دماگ' }];
export const categoryPath = (c) => '/c/' + c.slug + '/';`;

const { outputFiles } = await build({
  entryPoints: ['src/lib/autolink.ts'], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error',
  plugins: [{ name: 'fake-taxonomy', setup(b) {
    b.onResolve({ filter: /data\/taxonomy$/ }, () => ({ path: 'taxonomy', namespace: 'fake' }));
    b.onLoad({ filter: /.*/, namespace: 'fake' }, () => ({ contents: TAXONOMY, loader: 'js' }));
  } }],
});
const { autolinkHtml } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);

let bad = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? '✅' : '❌'} ${name}${ok ? '' : ` — ${JSON.stringify(got)}`}`);
};
const run = (html, opt = {}) => autolinkHtml(html, { currentPath: '/x/', ...opt });
/** [متن لینک، مقصد] هر لینک ساخته‌شده. */
const links = (html) => [...html.matchAll(/<a href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[2], m[1]]);
const text = (html) => html.replace(/<[^>]+>/g, '');

eq('خراب واقعی: «در شکل دفترچه» لینک نمی‌شود', links(run('<p>در شکل دفترچه‌ی اشتال</p>')), []);
eq('املای بی‌ابهام همان دسته لینک می‌شود', links(run('<p>به آن شیکل هم می‌گویند</p>')), [['شیکل', '/c/sling/']]);
eq('خراب واقعی: کل «سیم‌بکسل»، نه نیمه‌اش', links(run('<p>قطر سیم‌بکسل را بنویسید</p>')), [['سیم‌بکسل', '/c/rope/']]);
eq('با فاصله هم کل واژه', links(run('<p>قطر سیم بکسل را بنویسید</p>')), [['سیم بکسل', '/c/rope/']]);
eq('«بکسل» تنها', links(run('<p>بکسل نو</p>')), [['بکسل', '/c/rope/']]);
eq('نام با فاصله، متن با نیم‌فاصله', links(run('<p>سیم‌بکسل جرثقیل نو</p>')), [['سیم‌بکسل جرثقیل', '/c/rope/']]);
eq('تکه‌ی پیش از نیم‌فاصله لینک نمی‌شود', links(run('<p>هوک بلاک‌ها</p>')), []);
eq('خراب واقعی: لینک تودرتو نمی‌سازد', links(run('<p>راهنمای سیم‌بکسل</p>')), [['راهنمای سیم‌بکسل', '/c/guide/']]);
const nested = run('<p>راهنمای سیم‌بکسل و بعد سیم‌بکسل</p>');
eq('نام کوتاه‌تر بیرون از لینک پیدا می‌شود', links(nested), [['راهنمای سیم‌بکسل', '/c/guide/'], ['سیم‌بکسل', '/c/rope/']]);

eq('خراب واقعی: شستی سیمی اشتال به ریموت نمی‌رود', links(run('<p>دسته فرمان اشتال سه خانواده‌ی اصلی دارد</p>')), []);
eq('خراب واقعی: نام تجاری «رکسون درایو»', links(run('<p>نام REXON DRIVE (رکسون درایو) نوشته شده</p>')), []);
eq('خراب واقعی: «درایو حرکت ضدانفجار»', links(run('<p>درایو حرکت ضدانفجار، ص ۳۳</p>')), []);
eq('درایو به معنی اینورتر لینک می‌شود', links(run('<p>Altivar برای درایو.</p>')), [['درایو', '/c/inverter/']]);
eq('خراب واقعی: نام خود صفحه از داخل لینک نمی‌شود', links(run('<p>گیرنده ریموت جرثقیل</p>', { currentPath: '/c/receiver/' })), []);
eq('نام تکراری هم از داخل لینک نمی‌شود', links(run('<p>گیرنده ریموت جرثقیل و باز گیرنده ریموت جرثقیل</p>')), [['گیرنده ریموت جرثقیل', '/c/receiver/']]);

const used = new Set();
const blocks = ['<p>سیم‌بکسل</p>', '<p>سیم‌بکسل و دماگ</p>', '<p>دماگ</p>'].map((h) => links(run(h, { used })).length);
eq('خراب واقعی: هر مقصد یک بار در همه‌ی بلوک‌های صفحه', blocks, [1, 1, 0]);

eq('لینک و سرتیتر موجود دست نمی‌خورد', run('<h2>دماگ</h2><a href="/y/">دماگ</a>'), '<h2>دماگ</h2><a href="/y/">دماگ</a>');
eq('به خود صفحه لینک نمی‌دهد', links(run('<p>دماگ</p>', { currentPath: '/brands/demag/' })), []);
eq('سقف لینک', links(run('<p>دماگ، سیم‌بکسل، شیکل</p>', { max: 2 })).length, 2);
const digits = '<h2>عنوان</h2><p>بار 0 تن، کد 1 و سیم‌بکسل</p>';
eq('عدد میان دو فاصله عوض نمی‌شود', text(run(digits)), text(digits));

if (bad) { console.error(`❌ ${bad} آزمون لینک خودکار رد شد.`); process.exit(1); }
console.log('همه‌ی آزمون‌های لینک خودکار گذشت.');
