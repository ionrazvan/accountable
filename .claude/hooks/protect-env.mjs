// PreToolUse hook: blocks edits to .env, which holds the user's own keys.
import { readFileSync } from 'node:fs';

const { tool_input: input } = JSON.parse(readFileSync(0, 'utf8'));
const target = input.file_path ?? input.notebook_path ?? input.command ?? '';

// A shell command can write a file in too many ways to tell apart, so any that names .env is
// blocked. Names such as .env.example and process.env are allowed.
if (/(?<!\w)\.env(?!\.?[\w-])/i.test(target)) {
  console.error(
    'Blocked: .env is off limits to the agent. Ask the user to make the change. ' +
      'If the command only mentions .env in text for another file, write that file with the Edit or Write tool.',
  );
  process.exit(2);
}
