// src/lib/home-content.ts
// ---------------------------------------------------------------------------
// متن‌های صفحه‌ی اصلی و نشان‌های اعتماد — فقط از وردپرس («تنظیمات کرین یدک ← صفحه‌ی اصلی»؛ افزونه: class-home-content.php؛
// گروه ACF: homeContentFields، خودش در گراف‌کیوال پنهان است و craneHomeContent را افزونه می‌سازد).
//
// ⚠️ متن جایگزین ندارد و عمداً خطا می‌دهد (کارفرما، ۲۵ آذر ۱۴۰۵: «هیچ داده‌ی هاردکدی در فرانت‌اند پذیرفته نیست»). اگر
// وردپرس پاسخ ندهد یا افزونه قدیمی باشد، build می‌ایستد و سایت منتشرشده‌ی قبلی سر جایش می‌ماند؛ صفحه‌ی اصلیِ بی‌تیتر یا
// بی‌نشان هرگز منتشر نمی‌شود. برای همین است که افزونه باید *پیش از* ادغام این کد نصب شود.
// ---------------------------------------------------------------------------
import { wpQueryPublic } from './wp';
import { fillText } from './home-text';

export type HomeSectionKey = 'meta' | 'hero' | 'tools' | 'sets' | 'categories' | 'wear' | 'advantages' | 'brands' | 'process' | 'urgent' | 'faq';
export interface HomeSection { title: string; lead: string }
export interface HomeTool { title: string; body: string; link: string }
export interface HomeStep { title: string; body: string }
export interface TrustBadge { key: string; title: string; description: string; onlyOriginal: boolean; onProduct: boolean }
export interface HomeContent {
  slogan: string;
  tagline: string;
  sections: Partial<Record<HomeSectionKey, HomeSection>>;
  tools: HomeTool[];
  steps: HomeStep[];
  badges: TrustBadge[];
}

const QUERY = `query CraneHomeContent { craneHomeContent {
  slogan tagline
  sections { key title lead }
  tools { title body link }
  steps { title body }
  badges { key title description onlyOriginal onProduct }
} }`;

type Raw = { slogan: string | null; tagline: string | null; sections: (HomeSection & { key: HomeSectionKey })[]; tools: HomeTool[]; steps: HomeStep[]; badges: TrustBadge[] };

let promise: Promise<HomeContent> | null = null;

async function load(): Promise<HomeContent> {
  const help = 'افزونه‌ی «کرین یدک» باید ۳.۳۹.۰ یا تازه‌تر باشد و یک‌بار پیشخوان وردپرس باز شده باشد؛ بعد «تنظیمات کرین یدک ← صفحه‌ی اصلی» را ببینید.';
  let raw: Raw | null | undefined;
  try {
    raw = (await wpQueryPublic<{ craneHomeContent?: Raw | null }>(QUERY, {})).craneHomeContent;
  } catch (error) {
    throw new Error(`[home-content] متن‌های صفحه‌ی اصلی از وردپرس خوانده نشد: ${error instanceof Error ? error.message : error}\n  ${help}`);
  }
  const sections = Object.fromEntries((raw?.sections ?? []).map((s) => [s.key, { title: s.title, lead: s.lead ?? '' }])) as HomeContent['sections'];
  if (!raw?.slogan || !raw.tagline || !sections.hero || !sections.meta) {
    throw new Error(`[home-content] شعار، جمله‌ی هدر، «بالای صفحه» یا «عنوان گوگل» در وردپرس خالی است.\n  ${help}`);
  }
  return { slogan: raw.slogan, tagline: raw.tagline, sections, tools: raw.tools ?? [], steps: raw.steps ?? [], badges: raw.badges ?? [] };
}

export function getHomeContent(): Promise<HomeContent> {
  return (promise ??= load());
}

/** متن بخش‌ها با شمارهای زنده به‌جای نشانه‌های {categories}… . */
export async function getHomeSections(counts: Record<string, string>): Promise<HomeContent> {
  const c = await getHomeContent();
  const fill = (t: string) => fillText(t, counts);
  return {
    ...c,
    sections: Object.fromEntries(Object.entries(c.sections).map(([k, s]) => [k, { title: fill(s!.title), lead: fill(s!.lead) }])),
    tools: c.tools.map((t) => ({ ...t, title: fill(t.title), body: fill(t.body) })),
  };
}

/** نشان‌های صفحه‌ی محصول: نشان «فقط کالای اصلی» فقط با همان برچسب اصالت می‌آید (وگرنه ادعای نادرست است). */
export async function productTrustBadges(authenticity: 'original' | 'non_original' | null): Promise<TrustBadge[]> {
  return (await getHomeContent()).badges.filter((b) => b.onProduct && (!b.onlyOriginal || authenticity === 'original'));
}
