// scripts/team/approval-lib.mjs — رأی سئو و راستی‌آزما، گره‌خورده به همان نسخه‌ی فایل (O109).
// ---------------------------------------------------------------------------
// اثر انگشت = sha256 فهرست (نام فایل + blob گیت). همان عدد از پوشه‌ی کاری و از HEAD درمی‌آید، پس رأیی که روی فایل داده شده با
// چیزی که واقعاً push می‌شود سنجیده می‌شود. یک ویرگول پس از رأی = رأی باطل.
// رأی‌ها در .astro/ می‌مانند (بی کامیت؛ مخزن عمومی است). پاک شدنشان یعنی بازبینی دوباره، نه انتشار بی بازبینی.
// ---------------------------------------------------------------------------
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const ROLES = ['seo'];
export const STORE = '.astro/team-approvals';
const PAGE = /^content\/(articles|products|brands|categories)\/([^/]+)(?=\/|$)/;

const git = (root, args, input) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], { cwd: root, encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
const digest = (rows) => createHash('sha256').update(rows.sort().join('\n')).digest('hex').slice(0, 16);

export const pageDir = (p) => String(p ?? '').replace(/^\.\//, '').match(PAGE)?.[0] ?? null;

export function workingHash(root, dir) {
  const files = readdirSync(path.join(root, dir), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name !== '.DS_Store')
    .map((e) => path.relative(path.join(root, dir), path.join(e.parentPath, e.name)));
  const shas = git(root, ['hash-object', '--stdin-paths'], files.map((f) => `${dir}/${f}`).join('\n')).trim().split('\n');
  return digest(files.map((f, i) => `${f} ${shas[i]}`));
}

/** null = پوشه در آن نسخه نیست. */
export function treeHash(root, ref, dir) {
  const rows = git(root, ['ls-tree', '-r', ref, '--', `${dir}/`]).trim().split('\n').filter(Boolean)
    .map((l) => { const [meta, f] = l.split('\t'); return `${f.slice(dir.length + 1)} ${meta.split(' ')[2]}`; });
  return rows.length ? digest(rows) : null;
}

const file = (root, dir) => path.join(root, STORE, `${dir.replace(/\//g, '__')}.json`);
export const readVotes = (root, dir) => (existsSync(file(root, dir)) ? JSON.parse(readFileSync(file(root, dir), 'utf8')) : {});

export function record(root, role, verdict, dir, hash) {
  if (!ROLES.includes(role) || !['PASS', 'REJECT'].includes(verdict)) throw new Error('usage: record <seo|facts> <PASS|REJECT> <content/kind/slug> <hash>');
  const now = workingHash(root, dir);
  if (hash !== now) throw new Error(`the page changed since you read it (you read ${hash}, now ${now}). Read it again, then vote.`);
  mkdirSync(path.join(root, STORE), { recursive: true });
  const votes = { ...readVotes(root, dir), [role]: { verdict, hash, at: new Date().toISOString() } };
  writeFileSync(file(root, dir), JSON.stringify(votes, null, 2));
}

/** صفحه‌هایی که با push به سایت می‌رسند و رأی معتبر ندارند. isNew = هنوز در origin/main نیست. */
export function unreviewed(root, base = 'origin/main', head = 'HEAD') {
  const changed = git(root, ['diff', '--name-only', `${base}...${head}`, '--', 'content']).trim().split('\n').filter(Boolean);
  const out = [];
  for (const dir of new Set(changed.map(pageDir).filter(Boolean))) {
    const hash = treeHash(root, head, dir);
    if (!hash) continue; // صفحه‌ی حذف‌شده چیزی برای بازبینی ندارد
    const votes = readVotes(root, dir);
    const missing = ROLES.filter((r) => votes[r]?.verdict !== 'PASS' || votes[r].hash !== hash);
    if (missing.length) out.push({ dir, missing, isNew: treeHash(root, base, dir) === null });
  }
  return out;
}
