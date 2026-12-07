// src/lib/faults.test.mts — npm run test:faults (در check)
// یابنده‌ی خرابی از وردپرس (قاعده‌ی ۱۰): buildFaultGroups نشانه‌ی ناقص را کنار می‌گذارد — ورودی خراب عمداً (قاعده‌ی ۶).
import { buildFaultGroups, faultProblems, type Fault, type RawFault } from './fault-shape.ts';
import { readFileSync } from 'node:fs';

const SLUGS = new Set([...readFileSync('src/data/taxonomy.generated.ts', 'utf8').matchAll(/slug: '([a-z0-9-]+)'/g)].map((m) => m[1]));
let failed = 0;
const t = (name: string, ok: boolean) => { console.log(`  ${ok ? '✓' : '✗'} ${name}`); if (!ok) failed++; };

console.log('── buildFaultGroups');
const ok: RawFault = { title: 'نشانه', menuOrder: 2, faultFields: { meaning: 'م', action: 'ا', category: 'remote-control', guide: '', sourceTitle: 'منبع', sourceUrl: 'https://x.org', sourceRef: '1' }, craneFaultGroups: { nodes: [{ slug: 'remote', name: 'ریموت', faultGroupFields: { order: 2 } }] } };
const first: RawFault = { ...ok, title: 'اول', menuOrder: 1 };
const other: RawFault = { ...ok, title: 'دیگر', craneFaultGroups: { nodes: [{ slug: 'rope', name: 'سیم‌بکسل', faultGroupFields: { order: 1 } }] } };
const bad: RawFault = { title: 'خراب', faultFields: { meaning: '', action: 'ا', category: 'no-such', guide: '/blog/x', sourceTitle: '', sourceUrl: 'ftp://x', sourceRef: '' }, craneFaultGroups: { nodes: [] } };
const r = buildFaultGroups([ok, bad, first, other], SLUGS);
t('گروه‌ها به ترتیب فیلد order (rope=1 پیش از remote=2)', r.groups.map((g) => g.id).join() === 'rope,remote');
t('نشانه‌ها به ترتیب menuOrder', r.groups[1].faults.map((f) => f.symptom).join() === 'اول,نشانه');
t('ورودی خراب کنار رفت و گزارش شد', r.rejected.length === 1 && r.groups.flatMap((g) => g.faults).every((f) => f.symptom !== 'خراب'));
const badF: Fault = { symptom: 'x', meaning: '', action: 'y', category: 'no-such', guide: '/blog/x', sourceTitle: '', sourceUrl: 'ftp://x', ref: '' };
t('faultProblems: ۵ مشکل ورودی خراب', faultProblems(badF, SLUGS).length === 5);

if (failed) { console.error(`\n❌ ${failed} مورد ناموفق`); process.exit(1); }
console.log('\n✅ یابنده‌ی خرابی: منطق سالم.');
