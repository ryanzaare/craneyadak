// src/lib/authors.ts
// ---------------------------------------------------------------------------
// نویسندگان از خودِ وردپرس — جایگزین فهرست ثابت در src/data/trust.ts.
//
// چرا این تغییر لازم بود: نام و بیوگرافی کارشناس فنی، محتوای ویرایشی است
// نه پیکربندی کد. تا وقتی در یک فایل TypeScript بود، هر تغییر کوچک —
// استخدام یک کارشناس جدید، اصلاح یک عنوان شغلی — نیازمند ویرایش کد و
// یک دیپلوی کامل بود. مدیر سایت باید بتواند این‌ها را از پنل وردپرس
// مدیریت کند، دقیقاً مثل بقیه‌ی محتوا.
//
// ⚠️ نکته‌ی حیاتی WPGraphQL:
// کاربران وردپرس به‌صورت پیش‌فرض در گراف‌کیوال عمومی دیده نمی‌شوند مگر
// این‌که حداقل یک پست *منتشرشده* داشته باشند. این یک تصمیم امنیتی آگاهانه
// در خود WPGraphQL است (جلوگیری از شمارش کاربران توسط مهاجم) و ما آن را
// دور نمی‌زنیم. نتیجه‌ی عملی: کارشناسی که هنوز چیزی ننوشته، در فهرست
// نمی‌آید — که رفتار درستی هم هست.
//
// ⚠️ نویسنده‌ی نام‌دار = کاربری که «نقش در کرین یدک» *و* عکس دارد (۳۰ آذر ۱۴۰۵، کارفرما: «همه‌ی مقاله‌ها نباید به نام
// رایان زارع باشند؛ هر کس مقاله می‌نویسد عکس داشته باشد»). کاربر بی نقش — مثل مدیر سایت که متخصص جرثقیل نیست — یا بی عکس
// هرگز نویسنده‌ی عمومی نمی‌شود: مقاله به «تحریریه‌ی کرین یدک» نسبت داده می‌شود و اسکیما Organization می‌ماند. نام روی
// مقاله ادعاست، نه تزئین. پیش‌تر هر کاربر با حروف اول نامش (و عنوان پیش‌فرض «کارشناس فنی») نویسنده می‌شد.
// ---------------------------------------------------------------------------

import { wpQueryPublic } from './wp';
import { type Author } from '../data/trust';

// عمداً ساده و بدون فیلتر `hasPublishedPosts`.
//
// آن فیلتر یک enum از نوع محتوا می‌خواهد و نام enum نوع پست سفارشی ما
// («product») در نسخه‌های مختلف WPGraphQL یکسان نیست. یک enum نامعتبر،
// خطای سطح اسکیما می‌دهد — و در این پروژه خطای گراف‌کیوال عمداً بیلد را
// متوقف می‌کند. یعنی یک حدس اشتباه درباره‌ی نام enum، کل سایت را از کار
// می‌انداخت. WPGraphQL خودش کاربران بدون پست منتشرشده را از پاسخ عمومی
// حذف می‌کند، پس این فیلتر عملاً اضافه بود.
/*
 * ⚠️ دو شکل، چون `authorProfile` یک گروه ACF **تازه** است.
 *
 * اگر تک‌شکلی می‌بود، تا لحظه‌ی نصب افزونه‌ی جدید کوئری می‌افتاد و جعبه‌ی
 * نویسنده از همه‌ی صفحات راهنما محو می‌شد. همان درسی که با `media` و
 * `supplyStatus` گرفتیم: فیلد تازه، پله‌ی تنزل خودش را می‌خواهد.
 */
const USER_CORE = `slug name description`;

// ⚠️ نقش و عکس (افزونه‌ی ۳.۴۲) فقط در شکل اول‌اند. شکل‌های بعدی (افزونه‌ی قدیمی‌تر) نقش و عکس ندارند، پس هیچ نویسنده‌ی
// نام‌داری نمی‌دهند — یعنی تحریریه. تنزل امن است، نه جعل نویسنده.
const AUTHOR_SHAPES = [
  {
    name: 'با نقش و عکس کارکنان',
    query: `query CraneAuthors($first: Int!) {
      users(first: $first) { nodes {
        ${USER_CORE}
        authorProfile { staffRole photo { node { sourceUrl mediaDetails { width height } } } jobTitle yearsExperience profileUrl credentials { title } }
      } }
    }`,
  },
  {
    name: 'پروفایل بی نقش و عکس',
    query: `query CraneAuthors($first: Int!) {
      users(first: $first) { nodes {
        ${USER_CORE}
        authorProfile { jobTitle yearsExperience profileUrl credentials { title } }
      } }
    }`,
  },
  {
    name: 'فقط کاربر وردپرس',
    query: `query CraneAuthors($first: Int!) { users(first: $first) { nodes { ${USER_CORE} } } }`,
  },
];

/** برچسب نقش‌ها — همان کلیدهای `cyh_staff_roles()` در افزونه (class-staff.php). */
const STAFF_ROLE_LABELS: Record<string, string> = {
  ceo: 'مدیرعامل',
  writer: 'نویسنده',
  editor: 'سردبیر',
  reviewer: 'بازبین فنی',
  sales: 'کارشناس فروش',
  other: 'سایر',
};


interface RawUser {
  slug?: string | null;
  name?: string | null;
  description?: string | null;
  authorProfile?: {
    staffRole?: string | string[] | null;
    photo?: { node?: { sourceUrl?: string | null; mediaDetails?: { width?: number | null; height?: number | null } | null } | null } | null;
    jobTitle?: string | null;
    yearsExperience?: number | string | null;
    profileUrl?: string | null;
    credentials?: { title?: string | null }[] | null;
  } | null;
}

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

let authorsPromise: Promise<Author[]> | null = null;

async function fetchAuthors(): Promise<Author[]> {
  let nodes: RawUser[] = [];

  for (const shape of AUTHOR_SHAPES) {
    try {
      const data = await wpQueryPublic<{ users?: { nodes?: RawUser[] } }>(shape.query, { first: 20 });
      nodes = data?.users?.nodes ?? [];
      if (shape !== AUTHOR_SHAPES[0]) {
        console.info(`[author] اسکیمای وردپرس شکل «${shape.name}» را دارد (فیلدهای نقش و عکس افزونه‌ی ۳.۴۲ در اسکیما نیست) — نویسنده‌ی نام‌دار ندارد.`);
      }
      break;
    } catch {
      // شکل بعدی امتحان می‌شود.
    }
  }

  const authors = nodes
    .filter((u) => clean(u.slug) && clean(u.name))
    .flatMap((u) => {
      const p = u.authorProfile ?? null;
      const rawRole = Array.isArray(p?.staffRole) ? p?.staffRole[0] : p?.staffRole;
      const staffRole = clean(rawRole);
      const roleLabel = STAFF_ROLE_LABELS[staffRole] ?? '';
      const photo = p?.photo?.node ?? null;
      const photoUrl = clean(photo?.sourceUrl);
      // بی نقش یا بی عکس = نویسنده‌ی عمومی نیست (توضیح بالای فایل). افزونه هم ذخیره‌ی چنین پروفایلی را نمی‌پذیرد.
      if (!roleLabel || !/^https?:\/\//i.test(photoUrl)) return [];

      const jobTitle = clean(p?.jobTitle) || roleLabel;
      const bio = clean(u.description);

      const years = Number(p?.yearsExperience ?? NaN);
      const expertise = (p?.credentials ?? [])
        .map((c) => clean(c?.title))
        .filter((t) => t.length > 0);

      return [{
        slug: clean(u.slug),
        name: clean(u.name),
        jobTitle,
        staffRole,
        bio,
        expertise: Number.isFinite(years) && years > 0 ? [...expertise, `${years} سال سابقه`] : expertise,
        image: photoUrl,
        imageWidth: Number(photo?.mediaDetails?.width) || 0,
        imageHeight: Number(photo?.mediaDetails?.height) || 0,
        // ⚠️ فقط آدرس عمومی. اگر مدیر به‌اشتباه آدرس پنل را گذاشته باشد،
        // منتشر نمی‌شود — آن آدرس نباید در JSON-LD عمومی بیاید.
        sameAs: (() => {
          const url = clean(p?.profileUrl);
          return url && !/admin\.|\/wp-admin/i.test(url) ? [url] : [];
        })(),
        verified: true,
      }];
    });

  if (authors.length === 0) {
    console.warn(
      '[author] هیچ نویسنده‌ی نام‌داری (نقش + عکس) از وردپرس برنگشت — مقاله‌ها «تحریریه‌ی کرین یدک» می‌شوند.\n' +
        '         علت‌های رایج: افزونه‌ی ۳.۴۲ نصب نیست؛ نقش یا عکس در پروفایل کاربر خالی است؛ WPGraphQL کاربرِ بدون\n' +
        '         نوشته‌ی *منتشرشده* را عمداً پنهان می‌کند.',
    );
  }

  return authors;
}

export function getAuthors(): Promise<Author[]> {
  authorsPromise ??= fetchAuthors();
  return authorsPromise;
}

/**
 * نویسنده بر اساس نامی که وردپرس روی نوشته گذاشته.
 *
 * ⚠️ تطبیق روی **نام** است نه اسلاگ، چون چیزی که `posts` برمی‌گرداند نام
 * نمایشی است. اگر پیدا نشد `null` می‌دهد و صفحه بدون جعبه‌ی نویسنده رندر
 * می‌شود — بهتر از نسبت‌دادن مقاله به آدم اشتباه.
 */
export async function getAuthorByName(name: string | null): Promise<Author | null> {
  if (!name) return null;
  const needle = name.trim();
  if (!needle) return null;
  return (await getAuthors()).find((a) => a.name.trim() === needle) ?? null;
}
