// Stop hook: runs the quick checks when the agent finishes a turn and sends a failure back to it.
// Skips the turn if nothing but documents has changed since the last run.
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const MAX_OUTPUT = 8000;
// Leaving these out, rather than listing the code, means a changed config or lock file still counts.
const DOCUMENTS = ['*.md', 'docs', 'course', 'community_contributions'];
const cwd = process.env.CLAUDE_PROJECT_DIR;

function git(args, env = {}) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    env: { ...process.env, ...env },
  }).trim();
}

// A hash of every file that git doesn't ignore, committed or not, except the documents. It is made
// in a copy of the index, so that nothing gets staged.
function hashFiles(gitDir) {
  const index = resolve(gitDir, 'check-on-stop-index');
  copyFileSync(resolve(gitDir, 'index'), index);
  git(['add', '--all'], { GIT_INDEX_FILE: index });
  git(['rm', '-r', '--cached', '--force', '--quiet', '--ignore-unmatch', '--', ...DOCUMENTS], {
    GIT_INDEX_FILE: index,
  });
  return git(['write-tree'], { GIT_INDEX_FILE: index });
}

// Set when the agent is already continuing because of a Stop hook. Blocking only once means it
// can't loop forever on a failure it is unable to fix.
if (JSON.parse(readFileSync(0, 'utf8')).stop_hook_active) process.exit(0);

const gitDir = resolve(cwd, git(['rev-parse', '--git-dir']));
const lastCheckedFile = resolve(gitDir, 'check-on-stop-last');
const files = hashFiles(gitDir);
if (existsSync(lastCheckedFile) && readFileSync(lastCheckedFile, 'utf8') === files) process.exit(0);

const { status, stdout, stderr, error } = spawnSync('npm run check:quick', {
  cwd,
  shell: true, // npm is a .cmd file on Windows
  encoding: 'utf8',
  maxBuffer: Infinity,
  env: { ...process.env, NO_COLOR: '1' },
});
writeFileSync(lastCheckedFile, files);

if (status !== 0) {
  const output = `${stdout}\n${stderr}\n${error ?? ''}`.trim().slice(-MAX_OUTPUT);
  console.error(`npm run check:quick failed. Fix the cause, then finish.\n\n${output}`);
  process.exit(2);
}
