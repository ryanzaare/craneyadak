// src/lib/post-comments.ts
// ---------------------------------------------------------------------------
// دیدگاه‌های تأییدشده‌ی خوانندگان زیر مقاله‌های مجله (افزونه‌ی ۳.۴۶.۰).
//
// کوئری جدا از `posts.ts` است تا فیلد تازه هیچ‌وقت مقاله‌ها را خالی نکند (CLAUDE.md «نردبان کوئری»): افزونه‌ی قدیمی
// فیلد `readerComments` ندارد، کوئری خطا می‌دهد و فقط همین بخش ساخته نمی‌شود. بخش *با فرم* هم ساخته نمی‌شود، چون
// مسیر `/comment` هم در همان افزونه است و فرمی که به ۴۰۴ می‌فرستد بدتر از نبودن فرم است.
// ---------------------------------------------------------------------------
import { isWpConfigured, wpQueryPublic } from './wp';

export interface ReaderComment {
  id: number;
  author: string;
  content: string;
  date: string | null;
  answer: string | null;
  answerAuthor: string | null;
}

export interface PostComments {
  /** شناسه‌ی نوشته در وردپرس — فرم دیدگاه را به آن می‌فرستد. */
  postId: number;
  comments: ReaderComment[];
}

const QUERY = `query CranePostComments($first: Int!) {
  posts(first: $first, where: { status: PUBLISH }) {
    nodes { slug databaseId readerComments { id author content date answer answerAuthor } }
  }
}`;

interface RawNode {
  slug?: string | null;
  databaseId?: number | null;
  readerComments?: Partial<Record<keyof ReaderComment, unknown>>[] | null;
}

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

let cache: Promise<Map<string, PostComments>> | null = null;

async function load(): Promise<Map<string, PostComments>> {
  const map = new Map<string, PostComments>();
  if (!isWpConfigured()) return map;
  try {
    const data = await wpQueryPublic<{ posts?: { nodes?: RawNode[] } | null }>(QUERY, { first: 100 });
    for (const node of data?.posts?.nodes ?? []) {
      const slug = text(node.slug);
      const postId = Number(node.databaseId ?? 0);
      if (!slug || postId < 1) continue;
      const comments = (node.readerComments ?? [])
        .map((c) => ({
          id: Number(c.id ?? 0),
          author: text(c.author),
          content: text(c.content),
          date: text(c.date) || null,
          answer: text(c.answer) || null,
          answerAuthor: text(c.answerAuthor) || null,
        }))
        .filter((c) => c.author && c.content);
      map.set(slug, { postId, comments });
    }
  } catch (err) {
    console.warn(
      `[blog] ⚠ دیدگاه مقاله‌ها خوانده نشد (افزونه‌ی کمتر از ۳.۴۶.۰؟)؛ بخش دیدگاه ساخته نمی‌شود. ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  return map;
}

/** null = پشتیبانی نمی‌شود یا مقاله پیدا نشد؛ در هر دو حالت بخشی ساخته نمی‌شود. */
export async function getPostComments(slug: string): Promise<PostComments | null> {
  cache ??= load();
  return (await cache).get(slug) ?? null;
}
