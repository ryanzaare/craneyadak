// node src/lib/home-text.test.mts — ورودی خراب عمداً هست (قاعده‌ی ۶).
import assert from 'node:assert/strict';
import { fillText, shortProductName } from './home-text.ts';

assert.equal(fillText('{categories} دسته', { categories: '۳۳' }), '۳۳ دسته');
assert.equal(fillText('بی نشانه', {}), 'بی نشانه');
assert.throws(() => fillText('{catgories} دسته', { categories: '۳۳' }), /ناشناس/);
assert.equal(shortProductName('گیرنده ریموت ساگا L6B (رسیور SAGA1-L6B RX)'), 'گیرنده ریموت ساگا L6B');
assert.equal(shortProductName('ریموت کنترل ساگا L12 دو سرعته ۱۲ کاناله SAGA1-L12'), 'ریموت کنترل ساگا L12');
assert.equal(shortProductName('جاروبک چهارپل'), 'جاروبک چهارپل');
console.log('✅ home-text: نشانه‌ها و نام کوتاه کالا');
