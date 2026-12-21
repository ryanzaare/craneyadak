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
// ⚠️ نویسنده‌ی نام‌دار = کاربری که «نقش در کرین یدک» *و* عکس دارد (۳۰ آذر ۱۴۰۵، کارفرما: «همه‌ی مقاله‌ها نباید به نام
// رایان زارع باشند؛ هر کس مقاله می‌نویسد عکس داشته باشد»). کاربر بی نقش — مثل مدیر سایت که متخصص جرثقیل نیست — یا بی عکس
// هرگز نویسنده‌ی عمومی نمی‌شود: مقاله به «تحریریه‌ی کرین یدک» نسبت داده می‌شود و اسکیما Organization می‌ماند. نام روی
// مقاله ادعاست، نه تزئین. پیش‌تر هر کاربر با حروف اول نامش (و عنوان پیش‌فرض «کارشناس فنی») نویسنده می‌شد.
// ---------------------------------------------------------------------------

import { wpQueryPublic } from './wp';
import { type Author } from '../data/trust';

// ⚠️ فهرست کارکنان از فیلد `craneStaff` افزونه‌ی ۳.۴۳ می‌آید، نه `users` خود WPGraphQL: آن کاربرِ بدون نوشته‌ی منتشرشده را
// پنهان می‌کند و مدیرعامل یا بازبینی که خودش مقاله ننوشته هرگز نمی‌آمد. افزونه فقط کارمند «کامل» (نقش + عکس) و فقط فیلدهای
// نمایشی را می‌دهد؛ ایمیل و نام ورود هرگز. نبودِ فیلد (افزونه‌ی قدیمی) = هیچ نویسنده‌ی نام‌داری = تحریریه، نه خطا.
const AUTHOR_SHAPES = [
  {
    name: 'فهرست کارکنان افزونه',
    query: `query CraneStaff { craneStaff { slug name role jobTitle bio photoUrl profileUrl expertise yearsExperience } }`,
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


interface RawStaff {
  slug?: string | null;
  name?: string | null;
  role?: string | null;
  jobTitle?: string | null;
  bio?: string | null;
  photoUrl?: string | null;
  profileUrl?: string | null;
  expertise?: (string | null)[] | null;
  yearsExperience?: number | null;
}

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

let authorsPromise: Promise<Author[]> | null = null;

async function fetchAuthors(): Promise<Author[]> {
  let nodes: RawStaff[] = [];

  for (const shape of AUTHOR_SHAPES) {
    try {
      const data = await wpQueryPublic<{ craneStaff?: RawStaff[] | null }>(shape.query, {});
      nodes = data?.craneStaff ?? [];
      break;
    } catch {
      console.info('[author] فیلد craneStaff در اسکیما نیست (افزونه‌ی ۳.۴۳ نصب نیست) — نویسنده‌ی نام‌داری ندارد.');
    }
  }

  const authors = nodes.flatMap((u): Author[] => {
    const staffRole = clean(u.role);
    const roleLabel = STAFF_ROLE_LABELS[staffRole] ?? '';
    const photoUrl = clean(u.photoUrl);
    // بی نقش یا بی عکس = نویسنده‌ی عمومی نیست (توضیح بالای فایل)؛ افزونه هم چنین کسی را نمی‌دهد، این دومین قفل است.
    if (!clean(u.slug) || !clean(u.name) || !roleLabel || !/^https?:\/\//i.test(photoUrl)) return [];

    const years = Number(u.yearsExperience ?? NaN);
    const expertise = (u.expertise ?? []).map((t) => clean(t)).filter((t) => t.length > 0);
    // ⚠️ فقط آدرس عمومی. اگر مدیر به‌اشتباه آدرس پنل را گذاشته باشد، منتشر نمی‌شود — آن آدرس نباید در JSON-LD عمومی بیاید.
    const profile = clean(u.profileUrl);
    return [
      {
        slug: clean(u.slug),
        name: clean(u.name),
        jobTitle: clean(u.jobTitle) || roleLabel,
        staffRole,
        bio: clean(u.bio),
        expertise: Number.isFinite(years) && years > 0 ? [...expertise, `${years} سال سابقه`] : expertise,
        image: photoUrl,
        sameAs: profile && !/admin\.|\/wp-admin/i.test(profile) ? [profile] : [],
        verified: true,
      },
    ];
  });

  if (authors.length === 0) {
    console.warn(
      '[author] هیچ نویسنده‌ی نام‌داری (نقش + عکس) از وردپرس برنگشت — مقاله‌ها «تحریریه‌ی کرین یدک» می‌شوند.\n' +
        '         علت‌های رایج: افزونه‌ی ۳.۴۳ نصب نیست؛ نقش یا عکس در پروفایل کاربر خالی است.',
    );
  }

  return authors;
}

export function getAuthors(): Promise<Author[]> {
  authorsPromise ??= fetchAuthors();
  return authorsPromise;
}

/** نویسنده یا بازبین با نامک (از `staffWriter`/`staffReviewer` افزونه). نامک ناموجود = null. */
export async function getAuthorBySlug(slug: string | null): Promise<Author | null> {
  if (!slug) return null;
  return (await getAuthors()).find((a) => a.slug === slug) ?? null;
}
