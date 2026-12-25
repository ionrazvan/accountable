/** Starts the backend on a new database, and fails any test that logs a console error. */
import { test as base, expect, type Page } from '@playwright/test';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PYTHON = join(
  '.venv',
  ...(process.platform === 'win32' ? ['Scripts', 'python.exe'] : ['bin', 'python']),
);
const API = 'http://127.0.0.1:8001';

class Backend {
  private process?: ChildProcess;
  private env: NodeJS.ProcessEnv;

  constructor(database: string) {
    this.env = { ...process.env, ACCOUNTABLE_DB: database };
  }

  async start() {
    if (await this.answers()) throw new Error('Port 8001 is already in use');
    this.process = spawn(
      PYTHON,
      ['-m', 'uvicorn', '--app-dir', 'backend', 'app.main:app', '--port', '8001'],
      { env: this.env, stdio: 'ignore' },
    );
    await expect.poll(() => this.answers(), { timeout: 30_000 }).toBe(true);
  }

  async stop() {
    this.process?.kill();
    await expect.poll(() => this.answers()).toBe(false);
  }

  /** `npm run seed` or `npm run clear-data`, on the tests' database. */
  command(name: 'seed' | 'clear-data') {
    execFileSync(join('..', PYTHON), ['-m', 'app.manage', name, '--yes'], {
      cwd: 'backend',
      env: this.env,
    });
  }

  private answers() {
    return fetch(`${API}/api/deals`).then(
      () => true,
      () => false,
    );
  }
}

export const test = base.extend<
  { allowedErrors: RegExp[]; consoleCheck: void },
  { database: string; backend: Backend }
>({
  database: [join(tmpdir(), 'accountable-e2e.db'), { option: true, scope: 'worker' }],
  backend: [
    async ({ database }, use) => {
      rmSync(database, { force: true });
      const backend = new Backend(database);
      await backend.start();
      await use(backend);
      await backend.stop();
    },
    { scope: 'worker', auto: true },
  ],
  allowedErrors: [[], { option: true }],
  consoleCheck: [
    async ({ page, allowedErrors }, use) => {
      const errors: string[] = [];
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
      page.on('pageerror', (error) => errors.push(error.message));
      await use();
      expect(errors.filter((text) => !allowedErrors.some((pattern) => pattern.test(text)))).toEqual(
        [],
      );
    },
    { auto: true },
  ],
});

export { expect };

/** Adds a record through the API, to set a test up quickly. */
export async function create(page: Page, kind: string, data: object) {
  const response = await page.request.post(`/api/${kind}`, { data });
  expect(response.ok(), await response.text()).toBe(true);
  return response.json();
}

export const section = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('link', { name });
export const dialog = (page: Page) => page.getByRole('dialog');
export const row = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text });

export async function pick(page: Page, field: string, name: string) {
  await dialog(page).getByLabel(field, { exact: true }).click();
  await page.getByPlaceholder('Type to search').fill(name);
  await page.getByRole('option', { name }).first().click();
}

export async function save(page: Page) {
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(dialog(page)).toHaveCount(0);
}
