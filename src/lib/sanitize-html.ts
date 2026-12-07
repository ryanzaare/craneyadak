// src/lib/sanitize-html.ts
// ---------------------------------------------------------------------------
// فهرست سفید برای HTMLای که از وردپرس می‌آید و با `set:html` رندر می‌شود (O34).
//
// ⚠️ چرا: متن ویرایشگر خام وارد صفحه می‌شد و توکن حساب کاربر در localStorage
// است. یک حساب ویرایشگر نفوذشده یا یک تکه‌کد چسبانده‌شده از سایتی دیگر، توکن
// همه‌ی بازدیدکنندگان را می‌خواند.
//
// ⚠️ تجزیه با parse5 است، نه regex: همان الگوریتم HTML5 مرورگر. پالایش با
// regex را `<scr<script>ipt>` و `java&#x09;script:` دور می‌زنند.
//
// ⚠️ فهرست *سفید* است. تگ ناشناخته باز می‌شود (متنش می‌ماند)، صفت ناشناخته
// حذف می‌شود. فهرست سیاه همیشه از مرورگر عقب است.
// ---------------------------------------------------------------------------

import { parseFragment, serialize, type DefaultTreeAdapterTypes as Tree } from 'parse5';
import { parseVideoUrl } from './video-embed.ts';

const ALLOWED = new Set(
  ('a abbr address article aside b bdi bdo blockquote br caption cite code col colgroup dd del details dfn div dl dt em ' +
    'figcaption figure h1 h2 h3 h4 h5 h6 hr i iframe img ins kbd li mark ol p picture pre q s samp section small source span ' +
    'strong sub summary sup table tbody td tfoot th thead time tr u ul var wbr').split(' '),
);

/** این‌ها با محتوایشان حذف می‌شوند: محتوایشان متن خواندنی نیست. */
const DROP = new Set(
  'script style template noscript noembed noframes xmp plaintext object embed applet frame frameset form select textarea button input title head base meta link'.split(' '),
);

const GLOBAL_ATTRS = ['class', 'id', 'dir', 'lang', 'title'];
const ATTRS: Record<string, string[]> = {
  a: ['href', 'target', 'rel', 'name'],
  img: ['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'loading', 'decoding'],
  source: ['srcset', 'sizes', 'type', 'media'],
  iframe: ['src', 'width', 'height', 'allow', 'allowfullscreen', 'loading'],
  // ⚠️ data-label عنوان ستون جدول مقایسه در موبایل است (global.css، .cy-compare).
  td: ['colspan', 'rowspan', 'headers', 'data-label'],
  th: ['colspan', 'rowspan', 'headers', 'scope', 'abbr'],
  col: ['span'],
  colgroup: ['span'],
  ol: ['start', 'reversed', 'type'],
  li: ['value'],
  time: ['datetime'],
  details: ['open'],
};

/** نشانی نسبی مجاز است؛ پروتکل با همان تجزیه‌گر URL مرورگر سنجیده می‌شود. */
function safeUrl(value: string, protocols: string[]): boolean {
  try {
    return protocols.includes(new URL(value, 'https://craneyadak.com/').protocol);
  } catch {
    return false;
  }
}

const WEB = ['http:', 'https:'];

// ⚠️ حذف بی‌صدا ممنوع: اگر ویرایشگر چیزی گذاشت که منتشر نمی‌شود، لاگ build
// باید بگوید. هر مورد یک بار، نه به‌ازای هر صفحه.
const reported = new Set<string>();
function report(what: string): void {
  if (reported.has(what)) return;
  reported.add(what);
  console.warn(`[sanitize] ⚠ از متن وردپرس حذف شد: ${what}`);
}

function safeAttr(tag: string, name: string, value: string): string | null {
  // ویرایشگر وردپرس تراز متن را با style می‌نویسد؛ فقط همان می‌ماند.
  // style آزاد یعنی لایه‌ی تمام‌صفحه‌ی جعلی روی فرم ورود.
  if (name === 'style') return /text-align\s*:\s*(left|right|center|justify)/i.exec(value)?.[0] ?? null;
  if (!GLOBAL_ATTRS.includes(name) && !ATTRS[tag]?.includes(name)) return null;
  if (name === 'href') return safeUrl(value, [...WEB, 'mailto:', 'tel:']) ? value : null;
  if (name === 'src') {
    if (tag === 'img' && /^data:image\/(png|jpe?g|gif|webp|avif);/i.test(value)) return value;
    return safeUrl(value, WEB) ? value : null;
  }
  if (name === 'srcset') {
    return value.split(',').every((c) => safeUrl(c.trim().split(/\s+/)[0] ?? '', WEB)) ? value : null;
  }
  return value;
}

function clean(nodes: Tree.ChildNode[], parent: Tree.ParentNode): Tree.ChildNode[] {
  const out: Tree.ChildNode[] = [];
  for (const node of nodes) {
    if (node.nodeName === '#text') {
      node.parentNode = parent;
      out.push(node);
      continue;
    }
    // توضیح‌ها (از جمله توضیح‌های بلوک گوتنبرگ) و doctype حذف می‌شوند.
    if (!('tagName' in node)) continue;

    const tag = node.tagName;
    // svg و math فضای نام خودشان را دارند و قاعده‌ی تجزیه‌شان فرق می‌کند —
    // منشأ بیشتر دورزدن‌های پالایش‌گرها. متن راهنما به آن‌ها نیاز ندارد.
    if (node.namespaceURI !== 'http://www.w3.org/1999/xhtml' || DROP.has(tag)) {
      report(`<${tag}>`);
      continue;
    }
    if (!ALLOWED.has(tag)) {
      out.push(...clean(node.childNodes, parent));
      continue;
    }

    node.attrs = node.attrs.flatMap((attr) => {
      const value = safeAttr(tag, attr.name, attr.value);
      if (value === null) report(`<${tag} ${attr.name}>`);
      return value === null ? [] : [{ ...attr, value }];
    });

    if (tag === 'iframe') {
      // فقط پخش‌کننده‌های شناخته‌شده (همان فهرست بلوک ویدیو).
      const src = node.attrs.find((a) => a.name === 'src')?.value;
      if (!parseVideoUrl(src)) {
        report(`<iframe src="${src ?? ''}">`);
        continue;
      }
      node.childNodes = [];
    } else {
      node.childNodes = clean(node.childNodes, node);
    }

    // لینک تازه‌بازشده نباید به صفحه‌ی ما دسترسی داشته باشد.
    if (tag === 'a' && node.attrs.some((a) => a.name === 'target') && !node.attrs.some((a) => a.name === 'rel')) {
      node.attrs.push({ name: 'rel', value: 'noopener' });
    }

    node.parentNode = parent;
    out.push(node);
  }
  return out;
}

export function sanitizeHtml(html: string): string {
  if (!html) return '';
  const fragment = parseFragment(html);
  fragment.childNodes = clean(fragment.childNodes, fragment);
  // ⚠️ serialize نویسه‌های < و > داخل صفت را خام می‌نویسد. الگوهای بعدی
  // (prose-html، toc، حذف تگ در JSON-LD) پایان تگ را با اولین > می‌شناسند.
  return serialize(fragment).replace(/="[^"]*"/g, (m) => m.replace(/</g, '&lt;').replace(/>/g, '&gt;'));
}

/**
 * JSON برای داخل `<script type="application/ld+json">`.
 *
 * ⚠️ `JSON.stringify` نویسه‌ی `<` را دست‌نخورده می‌گذارد؛ پرسشی که در متنش
 * `</script>` داشته باشد تگ را می‌بندد و بقیه‌اش به‌عنوان HTML اجرا می‌شود.
 */
export const safeJsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c');
