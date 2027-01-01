#!/usr/bin/env node
// scripts/team/approval.mjs — hash | status | record (منطق و دلیل: approval-lib.mjs)
//   hash   content/articles/x                      پیش از خواندن صفحه
//   record seo PASS content/articles/x <hash>      فقط عامل همان نقش (هوک agent-guard)؛ PASS بی lint سبز ثبت نمی‌شود
//   status content/articles/x
import { spawnSync } from 'node:child_process';
import { pageDir, readVotes, record, workingHash, ROLES } from './approval-lib.mjs';

const [cmd, ...a] = process.argv.slice(2);
const root = process.cwd();
try {
  const dir = pageDir(cmd === 'record' ? a[2] : a[0]);
  if (!dir || !['hash', 'status', 'record'].includes(cmd)) throw new Error('usage: hash|status <content/kind/slug> · record <seo|facts> <PASS|REJECT> <content/kind/slug> <hash>');
  if (cmd === 'hash') console.log(workingHash(root, dir));
  if (cmd === 'status') {
    const now = workingHash(root, dir), v = readVotes(root, dir);
    for (const r of ROLES) console.log(`${r}: ${!v[r] ? 'no vote' : v[r].hash !== now ? `${v[r].verdict}, but the page changed after the vote` : v[r].verdict}`);
  }
  if (cmd === 'record') {
    if (a[1] === 'PASS') {
      const l = spawnSync('node', ['scripts/content/cli.mjs', 'lint', dir], { cwd: root, encoding: 'utf8' });
      if (l.status !== 0) throw new Error(`content lint is red, PASS not recorded:\n${`${l.stdout}${l.stderr}`.trim().split('\n').slice(-15).join('\n')}`);
    }
    record(root, a[0], a[1], dir, a[3]);
    console.log(`recorded: ${a[0]} ${a[1]} ${dir}`);
  }
} catch (e) {
  console.error(`❌ ${e.message}`);
  process.exit(1);
}
