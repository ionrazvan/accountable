// Stop hook: runs the quick checks when the agent finishes a turn and sends a failure back to it.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const MAX_OUTPUT = 8000;

// Set when the agent is already continuing because of a Stop hook. Blocking only once means it
// can't loop forever on a failure it is unable to fix.
if (JSON.parse(readFileSync(0, 'utf8')).stop_hook_active) process.exit(0);

const { status, stdout, stderr, error } = spawnSync('npm run check:quick', {
  cwd: process.env.CLAUDE_PROJECT_DIR,
  shell: true, // npm is a .cmd file on Windows
  encoding: 'utf8',
  maxBuffer: Infinity,
  env: { ...process.env, NO_COLOR: '1' },
});

if (status !== 0) {
  const output = `${stdout}\n${stderr}\n${error ?? ''}`.trim().slice(-MAX_OUTPUT);
  console.error(`npm run check:quick failed. Fix the cause, then finish.\n\n${output}`);
  process.exit(2);
}
