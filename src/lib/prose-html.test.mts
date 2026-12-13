// src/lib/prose-html.test.mts — npm run test:prose
// عنوان ستون روی خانه‌های جدول (کارت موبایل). قاعده‌ی ۶: ورودی خراب هم آزموده می‌شود.
import { wrapProseTables, labelTableCells } from './prose-html.ts';

let failed = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → ${extra}`}`);
  if (!ok) failed++;
};
const table = (rows: string, head = '<th>مدل</th><th><b>۲</b> رشته</th><th>۴ "رشته"</th>', cls = 'cy-compare') =>
  `<table class="${cls}"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;

console.log('── عنوان ستون روی خانه‌ی جدول');
const out = labelTableCells(table('<tr><td>CXT500</td><td>۵ تن</td><td class="x">۱۰ تن</td></tr><tr><th>CXT600</th><td>۸ تن</td><td>۱۶ تن</td></tr>'));
t('هر خانه عنوان ستون خودش', out.includes('<td data-label="۲ رشته">۵ تن</td>') && out.includes('<td class="x" data-label="۴ &quot;رشته&quot;">۱۰ تن</td>'), out);
t('ردیف بعد از ستون اول شروع می‌کند', out.includes('<th data-label="مدل">CXT600</th><td data-label="۲ رشته">۸ تن</td>'), out);
t('سرستون دست نمی‌خورد', out.includes('<thead><tr><th>مدل</th>'), out);
t('دو بار اجرا = همان', labelTableCells(out) === out);
t('عنوان دستی موجود حفظ می‌شود', labelTableCells(table('<tr><td data-label="دستی">a</td><td>b</td><td>c</td></tr>')).includes('<td data-label="دستی">a</td>'));
const span = table('<tr><td colspan="2">a</td><td>b</td></tr>');
t('colspan = دست‌نخورده (عنوان غلط بدتر از نبودن است)', labelTableCells(span) === span);
const bare = table('<tr><td>a</td></tr>', undefined, 'other');
t('جدول دیگر (اسکرول افقی) = دست‌نخورده', labelTableCells(bare) === bare);
const nohead = '<table class="cy-compare"><tbody><tr><td>a</td></tr></tbody></table>';
t('بی سرستون = دست‌نخورده', labelTableCells(nohead) === nohead);
t('خانه‌ی اضافه بی عنوان می‌ماند، نه undefined', !labelTableCells(table('<tr><td>1</td><td>2</td><td>3</td><td>4</td></tr>')).includes('undefined'));
const wrapped = wrapProseTables(`<p>x</p>${table('<tr><td>a</td><td>b</td><td>c</td></tr>')}`);
t('wrapProseTables همان را به کار می‌برد و یک بار می‌پیچد', wrapped.includes('data-label="مدل"') && wrapProseTables(wrapped) === wrapped, wrapped);

if (failed) {
  console.error(`\n❌ ${failed} مورد ناموفق`);
  process.exit(1);
}
console.log('\nهمه‌ی آزمون‌های متن HTML گذشت.');
