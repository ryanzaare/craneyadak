// src/lib/posts.ts
// ---------------------------------------------------------------------------
// مقالات مجله — از **نوشته‌های وردپرس**، نه از آرایه‌ی داخل کد.
//
// ═══════════════════════════════════════════════════════════════════════════
// چرا این فایل ساخته شد
// ═══════════════════════════════════════════════════════════════════════════
// سه مقاله‌ی سایت در `src/data/content.ts` به‌صورت آرایه‌ی هاردکد نوشته شده
// بودند. یعنی «بخش بلاگ» در پنل وجود نداشت و کارفرما برای تغییر یک جمله
// باید به کد دست می‌زد — دقیقاً همان چیزی که کل بازنویسی ۳.۰.۰ برای حذفش
// انجام شد، ولی این گوشه از قلم افتاد.
//
// وردپرس از ابتدا «نوشته‌ها» را داشت؛ سایت فقط نگاهش نمی‌کرد. پس نه CPT
// تازه‌ای لازم است، نه فیلد تازه‌ای — فقط خواندن از جایی که همیشه بوده.
//
// ⚠️ نردبان کوئری: هر فیلدِ تازه باید پله‌ی خودش را داشته باشد. سه بار در
// این پروژه یک فیلد تازه داخل کوئری اصلی رفت و کل صفحه را خالی کرد.
// ---------------------------------------------------------------------------

import { isWpConfigured, wpQueryPublic } from './wp';
import { acfString, acfText } from './acf';
import { metaExcerpt } from './seo-meta';
import { wrapProseTables, normalizeProseImages } from './prose-html';
import { sanitizeHtml } from './sanitize-html';

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  /** تاریخ شمسی برای نمایش. */
  date: string;
  /** ISO برای `<time datetime>` و JSON-LD. */
  isoDate: string;
  /** تاریخ آخرین ویرایش — برای `dateModified` در schema. */
  isoModified: string;
  category: string;
  bodyHtml: string;
  /** نام نویسنده از وردپرس. با پروفایل `authors.ts` تطبیق داده می‌شود. */
  authorName: string | null;
  /** نامک نویسنده‌ی نام‌دار (نقش + عکس) از افزونه‌ی ۳.۴۳؛ null = تحریریه. */
  writerSlug: string | null;
  /** نامک بازبین فنی؛ null = تعیین نشده. */
  reviewerSlug: string | null;
  /** تصویر شاخص — هر مقاله‌ی تازه دارد (افزونه و lint اجبار می‌کنند)؛ null فقط برای مقاله‌ی قدیمی. */
  image: { url: string; width: number; height: number } | null;
}

const CORE_POST_FIELDS = `
  slug
  title
  excerpt
  date
  modified
  content
  categories(first: 1) { nodes { name } }
`;

// ⚠️ فیلدهای staffWriter، staffReviewer و featuredImage (افزونه‌ی ۳.۴۳) فقط در شکل اول‌اند؛ شکل‌های بعدی همان صفحه را بی
// آن‌ها می‌سازند تا نصب‌نبودن افزونه‌ی تازه مجله را خالی نکند (قاعده‌ی نردبان کوئری).
const POST_SHAPES = [
  {
    name: 'با کارکنان و تصویر شاخص',
    query: `query CranePosts($first: Int!) {
      posts(first: $first, where: { status: PUBLISH, orderby: { field: DATE, order: DESC } }) {
        nodes { ${CORE_POST_FIELDS} author { node { name } } staffWriter staffReviewer featuredImage { node { sourceUrl mediaDetails { width height } } } }
      }
    }`,
  },
  {
    name: 'با نویسنده',
    query: `query CranePosts($first: Int!) {
      posts(first: $first, where: { status: PUBLISH, orderby: { field: DATE, order: DESC } }) {
        nodes { ${CORE_POST_FIELDS} author { node { name } } }
      }
    }`,
  },
  {
    name: 'بدون نویسنده',
    query: `query CranePosts($first: Int!) {
      posts(first: $first, where: { status: PUBLISH, orderby: { field: DATE, order: DESC } }) {
        nodes { ${CORE_POST_FIELDS} }
      }
    }`,
  },
];

interface RawPost {
  slug?: string | null;
  title?: string | null;
  excerpt?: string | null;
  date?: string | null;
  modified?: string | null;
  content?: string | null;
  categories?: { nodes?: { name?: string | null }[] } | null;
  author?: { node?: { name?: string | null } | null } | null;
  staffWriter?: string | null;
  staffReviewer?: string | null;
  featuredImage?: { node?: { sourceUrl?: string | null; mediaDetails?: { width?: number | null; height?: number | null } | null } | null } | null;
}

/**
 * تاریخ شمسی.
 *
 * ⚠️ `timeZone: 'UTC'` عمدی است. بدون آن، تاریخِ ساخته‌شده در ساعت‌های
 * ابتدایی روز یک روز عقب می‌افتد و تاریخ نمایشی با `datetime` نمی‌خواند.
 * ⚠️ فقط بخش روز خوانده می‌شود: تاریخ وردپرس آفست ندارد و `new Date` آن را ساعت محلی
 * ماشین build می‌گیرد. build محلی روی مک «۴ دی» نشان داد و CI «۳ دی» (۳ دی ۱۴۰۵).
 */
const JALALI = new Intl.DateTimeFormat('fa-IR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

function toJalali(iso: string): string {
  const d = new Date(iso.slice(0, 10));
  return Number.isNaN(d.getTime()) ? '' : JALALI.format(d);
}

function normalizePost(node: RawPost): BlogPost | null {
  const slug = acfString(node.slug);
  const title = acfString(node.title);
  // بدون این دو، نه مسیری قابل ساخت است نه عنوانی قابل نمایش.
  if (!slug || !title) return null;

  const iso = acfString(node.date) ?? '';
  // ⚠️ `normalizeProseImages` شیء `{ html, audit }` می‌دهد، نه رشته.
  const body = normalizeProseImages(wrapProseTables(sanitizeHtml(acfText(node.content)))).html;

  return {
    slug,
    title,
    excerpt: metaExcerpt(node.excerpt),
    date: toJalali(iso),
    isoDate: iso ? iso.slice(0, 10) : '',
    isoModified: (acfString(node.modified) ?? iso).slice(0, 10),
    category: acfString(node.categories?.nodes?.[0]?.name) ?? 'مقاله',
    bodyHtml: body,
    /* ⚠️ این تا امروز واکشی می‌شد و همین‌جا دور ریخته می‌شد: کوئری
       `author { node { name } }` را می‌خواست ولی `normalizePost` آن را
       برنمی‌داشت، و صفحه‌ی مقاله به‌جایش «تیم مهندسی» را هاردکد چاپ
       می‌کرد. یعنی سیگنال E-E-A-T داشتیم و مصرفش نمی‌کردیم. */
    authorName: acfString(node.author?.node?.name),
    writerSlug: acfString(node.staffWriter),
    reviewerSlug: acfString(node.staffReviewer),
    image: (() => {
      const f = node.featuredImage?.node;
      const url = acfString(f?.sourceUrl);
      return url && /^https?:\/\//i.test(url)
        ? { url, width: Number(f?.mediaDetails?.width) || 1200, height: Number(f?.mediaDetails?.height) || 675 }
        : null;
    })(),
  };
}

let cache: Promise<BlogPost[]> | null = null;

async function fetchPosts(): Promise<BlogPost[]> {
  if (!isWpConfigured()) return [];

  const failures: string[] = [];

  for (const shape of POST_SHAPES) {
    try {
      const data = await wpQueryPublic<{ posts?: { nodes?: RawPost[] } | null }>(shape.query, {
        first: 100,
      });
      const nodes = data?.posts?.nodes ?? [];
      const posts = nodes.map(normalizePost).filter((p): p is BlogPost => p !== null);

      // مقاله‌ی بی تصویر شاخص یا بی دسته‌ی واقعی = بدهی (پنل و افزونه مقاله‌ی تازه‌ی ناقص را منتشر نمی‌کنند؛ این‌ها قدیمی‌اند).
      const noImage = posts.filter((p) => !p.image).map((p) => p.slug);
      const noCategory = posts.filter((p) => p.category === 'دسته‌بندی نشده' || p.category === 'مقاله').map((p) => p.slug);
      if (shape === POST_SHAPES[0] && noImage.length) console.warn(`[blog] ⚠ ${noImage.length} مقاله تصویر شاخص ندارد: ${noImage.join('، ')}`);
      if (noCategory.length) console.warn(`[blog] ⚠ ${noCategory.length} مقاله دسته‌ی واقعی ندارد: ${noCategory.join('، ')}`);

      // همیشه گزارش — سکوت همان چیزی بود که گذاشت این بخش ماه‌ها هاردکد بماند.
      if (posts.length) {
        console.info(`[blog] ${posts.length} مقاله از وردپرس خوانده شد (پله‌ی ${shape.name}).`);
      } else {
        console.warn(
          '[blog] ⚠ هیچ نوشته‌ی منتشرشده‌ای در وردپرس نیست. ' +
            'صفحه‌ی مجله خالی می‌ماند تا اولین مقاله در پنل منتشر شود.',
        );
      }
      return posts;
    } catch (err) {
      failures.push(`پله‌ی «${shape.name}» → ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  console.warn(
    '[blog] ⚠ خواندن مقالات شکست خورد؛ صفحه‌ی مجله خالی ساخته می‌شود.\n' +
      failures.map((f) => `        • ${f}`).join('\n'),
  );
  return [];
}

export function getPosts(): Promise<BlogPost[]> {
  cache ??= fetchPosts();
  return cache;
}

export async function getPost(slug: string): Promise<BlogPost | null> {
  return (await getPosts()).find((p) => p.slug === slug) ?? null;
}
