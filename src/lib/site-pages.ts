// src/lib/site-pages.ts
// ---------------------------------------------------------------------------
// متن صفحه‌های ثابت سایت (درباره‌ی ما، متن پایین دسته‌ها و برندها) — از «برگه‌ها»ی وردپرس.
//
// چرا این فایل هست (۲۹ آذر ۱۴۰۵): کارفرما پرسید «چرا هنوز متن کدنویسی‌شده در فرانت‌اند هست؟». کل متن /about/ (حدود
// ۳۵۰ واژه) در خود about.astro نوشته شده بود، با ادعای تأییدنشده‌ی «واردات بی‌واسطه»؛ نه پنل آن را نشان می‌داد، نه
// نگهبان معماری (که فقط src/data/ را می‌بیند) آن را می‌گرفت. قاعده‌ی ۱۰: متنی که کارفرما باید بتواند عوض کند در وردپرس است.
//
// چرا برگه و نه فیلد ACF: همان دلیل legal-pages.ts — متن یک‌تکه است و `page` بی هیچ افزونه‌ی تازه در WPGraphQL هست.
//
// ⚠️ نبود برگه = توقف build، نه صفحه‌ی خالی و نه متن جایگزین در کد. متن جایگزین یعنی دو نسخه از یک حقیقت: پنل عوض
// می‌شود و سایت بی‌صدا نسخه‌ی قدیمی کد را نشان می‌دهد.
// ---------------------------------------------------------------------------
import { isWpConfigured, wpQueryPublic } from './wp';
import { acfString, acfText } from './acf';
import { metaExcerpt } from './seo-meta';
import { wrapProseTables, normalizeProseImages } from './prose-html';
import { sanitizeHtml } from './sanitize-html';

/** نامک برگه در وردپرس → جایی که متنش دیده می‌شود. فهرست بسته، مثل legal-pages.ts. */
const SITE_PAGES = {
  about: '/about/',
  categories: 'متن پایین /categories/',
  brands: 'متن پایین /brands/',
} as const;

export interface SitePage {
  title: string;
  /** توضیح متا از بند اول متن. */
  excerpt: string;
  bodyHtml: string;
}

interface RawPage {
  slug?: string | null;
  title?: string | null;
  content?: string | null;
}

let cache: Promise<Map<string, SitePage>> | null = null;

async function fetchSitePages(): Promise<Map<string, SitePage>> {
  const data = await wpQueryPublic<{ pages?: { nodes?: RawPage[] } | null }>(
    `query SitePages($first: Int!) {
      pages(first: $first, where: { status: PUBLISH }) { nodes { slug title content } }
    }`,
    { first: 50 },
  );
  const out = new Map<string, SitePage>();
  for (const node of data?.pages?.nodes ?? []) {
    const slug = acfString(node.slug);
    const title = acfString(node.title);
    if (!slug || !(slug in SITE_PAGES) || !title) continue;
    const bodyHtml = normalizeProseImages(wrapProseTables(sanitizeHtml(acfText(node.content)))).html;
    if (!bodyHtml.trim()) continue;
    out.set(slug, { title, excerpt: metaExcerpt(node.content), bodyHtml });
  }
  return out;
}

/** بی پیکربندی وردپرس (توسعه‌ی محلی) null؛ با وردپرس، نبود برگه خطاست. */
export async function getSitePage(slug: keyof typeof SITE_PAGES): Promise<SitePage | null> {
  if (!isWpConfigured()) return null;
  cache ??= fetchSitePages();
  const page = (await cache).get(slug);
  if (!page) {
    throw new Error(
      `[pages] برگه‌ی «${slug}» (${SITE_PAGES[slug]}) در وردپرس منتشر نشده یا خالی است. پنل ← برگه‌ها ← نامک ${slug}.`,
    );
  }
  return page;
}
