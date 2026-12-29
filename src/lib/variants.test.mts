// src/lib/variants.test.mts — npm run test:variants
import { attachVariants, listPrice, filterStock, schemaModels, modelKey, modelPath, variantRedirects, modelFacets } from './variants.ts';

let failed = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { failed++; console.error(`✗ ${name}\n   خروجی: ${JSON.stringify(got)}\n   انتظار: ${JSON.stringify(want)}`); } else console.log(`✓ ${name}`);
};
const P = (slug: string, extra: object = {}): any => ({
  slug, name: slug, variantLabel: null, variants: [], buyMode: 'rfq', stockStatus: 'unknown', price: null, salePrice: null, saleStart: null, saleEnd: null,
  priceUpdatedAt: null, priceValidUntil: null, maxOnlineAmount: null, ...extra,
});
const now = new Date('2026-12-24T10:00:00Z');
const priced = (price: number, extra: object = {}) => ({ buyMode: 'cart', stockStatus: 'in_stock', price, priceValidUntil: '2026-12-30T00:00:00Z', ...extra });
const L = (parent: string, label: string) => ({ parent, label });
const run = (products: any[], links: [string, { parent: string; label: string }][]) => {
  const warnings: string[] = [];
  return { out: attachVariants(products, new Map(links), (m) => warnings.push(m)), warnings };
};

const five = [P('l8b'), P('l4'), P('shared'), P('l6b'), P('other'), P('l6'), P('l8')];
const links = [['l8b', L('shared', 'L8B')], ['l4', L('shared', 'L4')], ['l6b', L('shared', 'L6B')], ['l6', L('shared', 'L6')], ['l8', L('shared', 'L8')]] as [string, any][];
const r = run(five, links);
eq('گونه‌ها از فهرست بیرون می‌روند', r.out.map((p) => p.slug), ['shared', 'other']);
eq('ترتیب مدل‌ها عددی است', r.out[0].variants.map((v: any) => v.variantLabel), ['L4', 'L6', 'L6B', 'L8', 'L8B']);
eq('بی هشدار', r.warnings, []);
eq('ورودی دست نمی‌خورد', five[2].variants, []);
eq('افزونه‌ی قدیمی (بی رابطه) = همان آرایه', attachVariants(five, new Map()) === five, true);
eq('ریدایرکت هر مدل به صفحه‌ی مشترک', variantRedirects(r.out)['/products/l6b'], '/products/shared/');
eq('شمار ریدایرکت', Object.keys(variantRedirects(r.out)).length, 5);

// ورودی خراب: هرگز صفحه‌ی جدا، هرگز بی‌صدا.
for (const [name, products, bad] of [
  ['صفحه‌ی مشترک نیست', [P('a')], [['a', L('gone', 'A')]]],
  ['خود-ارجاع', [P('a')], [['a', L('a', 'A')]]],
  ['نام فارسی خالی می‌شود', [P('s'), P('a')], [['a', L('s', 'مدل')]]],
] as [string, any[], any][]) {
  const b = run(products, bad);
  eq(`${name}: مدل کنار می‌ماند و هشدار دارد`, [b.out.some((p) => p.slug === 'a'), b.warnings.length], [false, 1]);
}
const chain = run([P('s'), P('a'), P('b')], [['a', L('s', 'A')], ['b', L('a', 'B')]]);
eq('زنجیره: فقط حلقه‌ی خراب کنار می‌ماند', [chain.out.map((p) => p.slug), chain.out[0].variants.length, chain.warnings.length], [['s'], 1, 1]);
const dup = run([P('s'), P('a'), P('b')], [['a', L('s', 'L6B')], ['b', L('s', 'l6b')]]);
eq('نام تکراری: فقط اولی', [dup.out[0].variants.length, dup.warnings.length], [1, 1]);

const group = (...v: object[]) => P('s', { variants: v.map((x, i) => P(`v${i}`, x)) });
eq('محصول معمولی: قیمت خودش', listPrice(P('x', priced(500)), now).effective, 500);
eq('گروه: کم‌ترین قیمت جاری', listPrice(group({}, priced(170), priced(160)), now).effective, 160);
eq('گروه: قیمت منقضی یا ناموجود شمرده نمی‌شود', listPrice(group(priced(100, { priceValidUntil: '2026-12-01T00:00:00Z' }), priced(90, { stockStatus: 'on_order' }), priced(170)), now).effective, 170);
eq('گروه بی قیمت جاری: بی قیمت، نه «آخرین قیمت»', [listPrice(group(priced(100, { priceValidUntil: null })), now).hasPrice, listPrice(group({}), now).payable], [false, false]);
eq('گروه: قیمت ثبت‌شده روی خود صفحه‌ی مشترک نادیده گرفته می‌شود', listPrice({ ...group({}), ...priced(1) } as any, now).hasPrice, false);
eq('فیلتر موجودی: یک مدل موجود کافی است', [filterStock(group({}, priced(1))), filterStock(group({}))], ['in_stock', 'unknown']);
eq('داده‌ی ساختاریافته: مدل قیمت‌دارِ بی کد یا بی قیمت گونه نمی‌شود', schemaModels(group(priced(1, { sku: 'L6B RX' }), priced(2, { sku: null }), priced(3, { sku: ' ' }), { sku: 'X' }).variants as any, now).map(({ v }) => v.sku), ['L6B RX']);
eq('کلید مدل', [modelKey('L6B'), modelKey(' SAGA1 L-8 '), modelKey('مدل')], ['l6b', 'saga1-l-8', '']);
eq('نشانی مدل', modelPath('shared', 'L6B'), '/products/shared/?model=l6b');

const six = ['۲ دکمه، تک سرعته، بی قارچی', '۲ دکمه، تک سرعته، با قارچی', '۲ دکمه، دو سرعته، بی قارچی', '۴ دکمه، تک سرعته، بی قارچی', '۴ دکمه، دو سرعته، بی قارچی', '۸ دکمه، تک سرعته، بی قارچی'];
eq('فیلتر مدل: سه گروه، به ترتیب جمله', modelFacets(six), [['۲ دکمه', '۴ دکمه', '۸ دکمه'], ['تک سرعته', 'دو سرعته'], ['با قارچی', 'بی قارچی']]);
eq('فیلتر مدل: توضیح ناهم‌شکل یا خالی = بی فیلتر', [modelFacets([...six.slice(1), '۸ دکمه، تک سرعته']), modelFacets([...six.slice(1), null])], [[], []]);
eq('فیلتر مدل: فهرست کوتاه = بی فیلتر', modelFacets(six.slice(0, 5)), []);
eq('فیلتر مدل: ویژگی مشترک همه گروه نمی‌سازد', modelFacets(six.map((x) => x.replace('دو سرعته', 'تک سرعته'))).length, 2);

if (failed) { console.error(`\n❌ ${failed} آزمون گونه‌ها شکست خورد.`); process.exit(1); }
console.log('\n✅ آزمون گونه‌های صفحه‌ی مشترک گذشت.');
