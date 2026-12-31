// src/lib/price-matrix.test.mts — npm run test:price-matrix
import { priceMatrix, matrixValidUntil } from './price-matrix.ts';

let failed = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { failed++; console.error(`✗ ${name}\n   خروجی: ${JSON.stringify(got)}\n   انتظار: ${JSON.stringify(want)}`); } else console.log(`✓ ${name}`);
};
const now = new Date('2026-12-31T10:00:00Z');
const P = (slug: string, sku: string | null, price: number | null, extra: object = {}): any => ({
  slug, sku, name: slug, variants: [], buyMode: 'cart', stockStatus: 'in_stock', price, salePrice: null, saleStart: null, saleEnd: null,
  priceUpdatedAt: null, priceValidUntil: '2027-01-06T00:00:00Z', maxOnlineAmount: null, ...extra,
});
const shared = P('shared-receiver', null, null, { variants: [P('l4-receiver', null, 150), P('l6-receiver', null, 160, { priceValidUntil: '2027-01-03T00:00:00Z' })] });
const all = [P('l10', 'L10', 580), P('l10-transmitter', 'L10 TX', 289), P('l10-receiver', 'L10 RX', 290), P('l6', 'L6', 480), P('l4', 'L4', 479), shared, P('other', 'X', 5)];
const rows = priceMatrix(all, now);
const eff = (c: any) => (c?.price.offer ? c.price.effective : null);

eq('ترتیب عددی؛ کالای بی قطعه‌ی جدا و خود صفحه‌ی مشترک ردیف نیست', rows.map((r) => r.model), ['L4', 'L6', 'L10']);
eq('ست، فرستنده، گیرنده', rows.map((r) => [eff(r.set), eff(r.transmitter), eff(r.receiver)]), [[479, null, 150], [480, null, 160], [580, 289, 290]]);
eq('گیرنده‌ی مشترک به صفحه‌ی مشترک می‌رود', rows[0].receiver!.slug, 'shared-receiver');
eq('زودترین پایان اعتبار', matrixValidUntil(rows), '2027-01-03');
eq('پایان تخفیف زودتر از اعتبار قیمت', matrixValidUntil(priceMatrix(all.map((p) => (p.slug === 'l10' ? { ...p, salePrice: 570, saleEnd: '2027-01-01' } : p)), now)), '2027-01-01');
// ورودی خراب
const old = all.map((p) => (p.slug === 'l10' ? { ...p, priceValidUntil: '2026-12-01T00:00:00Z' } : p));
eq('قیمت منقضی جاری شمرده نمی‌شود', eff(priceMatrix(old, now)[2].set), null);
eq('ناموجود جاری شمرده نمی‌شود', eff(priceMatrix(all.map((p) => (p.slug === 'l4' ? { ...p, stockStatus: 'on_order' } : p)), now)[0].set), null);
eq('کمتر از سه مدل: بی جدول', priceMatrix(all.slice(0, 4), now), []);
const none = priceMatrix(all.map((p) => ({ ...p, buyMode: 'rfq', variants: p.variants.map((v: any) => ({ ...v, buyMode: 'rfq' })) })), now);
eq('هیچ قیمت جاری: جدول می‌ماند، بی عدد', none.map((r) => [eff(r.set), eff(r.transmitter), eff(r.receiver)]), [[null, null, null], [null, null, null], [null, null, null]]);
eq('هیچ قیمت جاری: بی تاریخ', matrixValidUntil(none), null);
eq('ست بی کد فنی ردیف نمی‌شود', priceMatrix(all.map((p) => (p.slug === 'l4' ? { ...p, sku: null } : p)), now), []);
eq('بی محصول', priceMatrix([], now), []);

if (failed) { console.error(`${failed} آزمون شکست خورد`); process.exit(1); }
