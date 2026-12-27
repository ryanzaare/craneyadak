// src/lib/video-embed.test.mts — npm run test:video
// ورودی خراب شناخته‌شده عمداً هست (قاعده‌ی ۶): نشانی ناشناخته نباید iframe بگیرد.
import { parseVideoUrl, firstVideoToTop } from './video-embed.ts';
import { aparatVideoObject } from './video-schema.ts';

let failed = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : `  → got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
  if (!ok) failed++;
};

console.log('── آپارات');
// نشانی واقعی که کارفرما در وردپرس گذاشت (۲۵ آبان ۱۴۰۵)
eq('لینک اشتراک /v/', parseVideoUrl('https://www.aparat.com/v/inl6nb2')?.embedUrl, 'https://www.aparat.com/video/video/embed/videohash/inl6nb2/vt/frame?autoplay=true');
eq('بدون www و با / پایانی', parseVideoUrl('https://aparat.com/v/inl6nb2/')?.id, 'inl6nb2');
eq('کد جاسازی', parseVideoUrl('https://www.aparat.com/video/video/embed/videohash/inl6nb2/vt/frame')?.id, 'inl6nb2');
eq('صفحه‌ی کانال آپارات ویدیو نیست', parseVideoUrl('https://www.aparat.com/craneyadak'), null);

console.log('── یوتیوب');
eq('watch?v=', parseVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')?.embedUrl, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0');
eq('youtu.be', parseVideoUrl('https://youtu.be/dQw4w9WgXcQ?t=3')?.id, 'dQw4w9WgXcQ');
eq('shorts', parseVideoUrl('https://youtube.com/shorts/dQw4w9WgXcQ')?.id, 'dQw4w9WgXcQ');
eq('شناسه‌ی کوتاه/خراب', parseVideoUrl('https://www.youtube.com/watch?v=abc'), null);

console.log('── نشانی‌های خراب');
eq('دامنه‌ی دلخواه iframe نمی‌گیرد', parseVideoUrl('https://evil.example/v/inl6nb2'), null);
eq('javascript:', parseVideoUrl('javascript:alert(1)'), null);
eq('دامنه‌ی شبیه آپارات', parseVideoUrl('https://aparat.com.evil.example/v/inl6nb2'), null);
eq('رشته‌ی خالی', parseVideoUrl(''), null);
eq('null', parseVideoUrl(null), null);

console.log('── ترتیب بلوک‌ها');
const b = (h: string, video = false) => ({ heading: h, media: video ? [{ kind: 'video', videoUrl: 'https://aparat.com/v/x' }] : [] });
eq('ویدیو اول، بقیه با همان ترتیب', firstVideoToTop([b('a'), b('b'), b('v', true), b('c')]).map((x) => x.heading), ['v', 'a', 'b', 'c']);
eq('ویدیوی دوم کنار متن خودش می‌ماند', firstVideoToTop([b('a'), b('v1', true), b('b'), b('v2', true), b('c')]).map((x) => x.heading), ['v1', 'a', 'b', 'v2', 'c']);
eq('بلوک تصویری ویدیو حساب نمی‌شود', firstVideoToTop([b('a'), { heading: 'img', media: [{ kind: 'image', videoUrl: null }] }]).map((x) => x.heading), ['a', 'img']);
eq('ویدیو بی‌نشانی ویدیو حساب نمی‌شود', firstVideoToTop([b('a'), { heading: 'e', media: [{ kind: 'video', videoUrl: null }] }]).map((x) => x.heading), ['a', 'e']);

console.log('── VideoObject آپارات (src/lib/video-schema.ts)');
// پاسخ واقعی API آپارات برای euslkyt (۲۴ آذر ۱۴۰۵)، کوتاه‌شده
const real = { title: 'ریموت کنترل جرثقیل سقفی ساگا وان SAGA1-L12', description: 'معرفی ریموت L12.\nhttps://craneyadak.com/products/saga-saga1-l12/\nکرین یدک &mdash; تامین', big_poster: 'https://static.cdn.asset.aparat.com/avt/74787755-4843-l__2135.jpg?width=900', create_date: '2026-12-15 21:23:43', duration: 55 };
const opts = { id: 'euslkyt', pageUrl: 'https://craneyadak.com/products/saga-saga1-l12/', fallbackName: 'ویدیو' };
const vo = aparatVideoObject(real, opts);
eq('تاریخ با منطقه‌ی زمانی تهران', vo?.uploadDate, '2026-12-15T21:23:43+03:30');
eq('مدت ISO 8601', vo?.duration, 'PT55S');
eq('نشانی و امضای برند از توضیح حذف', vo?.description, 'معرفی ریموت L12. کرین یدک — تامین');
eq('embedUrl بی autoplay', vo?.embedUrl, 'https://www.aparat.com/video/video/embed/videohash/euslkyt/vt/frame');
// ورودی خراب شناخته‌شده (قاعده‌ی ۶): اسکیمای ناقص نباید ساخته شود
eq('بی جلد ← null', aparatVideoObject({ ...real, big_poster: '' }, opts), null);
eq('جلد http ناامن ← null', aparatVideoObject({ ...real, big_poster: 'http://x/a.jpg' }, opts), null);
eq('تاریخ نامفهوم ← null', aparatVideoObject({ ...real, create_date: '24 آذر 1405' }, opts), null);
eq('پاسخ خالی (ویدیوی حذف‌شده) ← null', aparatVideoObject(null, opts), null);
eq('مدت نامعتبر حذف می‌شود، نه PT0S', aparatVideoObject({ ...real, duration: 'x' }, opts)?.duration, undefined);
eq('بی عنوان ← نام جایگزین', aparatVideoObject({ ...real, title: '' }, opts)?.name, 'ویدیو');

if (failed) {
  console.error(`\n❌ ${failed} مورد ناموفق`);
  process.exit(1);
}
console.log('\n✅ همه‌ی آزمون‌های ویدیو گذشت.');
