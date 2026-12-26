import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = import.meta.dirname;
const css = readFileSync(join(SRC, 'index.css'), 'utf8');

/** The `--color-*` values in the block that starts with `opening`. */
function tokens(opening: string): Record<string, string> {
  const start = css.indexOf(opening);
  const block = css.slice(start, css.indexOf('}', start));
  const found = block.matchAll(/--color-([\w-]+):\s*([^;]+);/g);
  return Object.fromEntries([...found].map(([, name, value]) => [name, value]));
}

const light = { white: '#fff', ...tokens('@theme static') };
const dark = { ...light, ...tokens(":root[data-theme='dark']") };

function luminance(hex: string): number {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  if (!/^#[0-9a-f]{6}$/i.test(full)) throw new Error(`Not a hex color: ${hex}`);
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(full.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** Each text color, and every background it's used on. */
const PAIRS: [text: string, surfaces: string[]][] = [
  ['ink', ['page', 'panel', 'soft', 'raised', 'column', 'hover', 'column-hover', 'disabled']],
  ['muted', ['page', 'panel', 'soft', 'raised']],
  ['raspberry-text', ['panel', 'raised', 'hover']],
  ['on-won', ['won']],
  ['on-lost', ['lost']],
  ['midnight', ['green', 'green-hover', 'marigold', 'coral']],
  ['white', ['cerulean-ink', 'raspberry-ink', 'danger-hover']],
];
/** The chart tooltips' values and the placeholders, which light mode leaves as they were. */
const DARK_ONLY: typeof PAIRS = [
  ['tooltip-revenue', ['raised']],
  ['coral', ['raised']],
  ['placeholder', ['panel']],
];
/** Each fill, and what it has to stand out from. Panels are left out: in dark mode they match the page. */
const FILLS: typeof PAIRS = [
  ['soft', ['panel']],
  ['raised', ['page']],
  ['column', ['page', 'panel']],
  ['hover', ['page', 'panel', 'soft', 'raised']],
  ['column-hover', ['column']],
  ['disabled', ['panel', 'raised']],
  ['page', ['raised']],
];

describe.each([
  ['light', light as Record<string, string>, PAIRS],
  ['dark', dark as Record<string, string>, [...PAIRS, ...DARK_ONLY]],
])('%s mode', (_, color, pairs) => {
  it.each(pairs.flatMap(([text, surfaces]) => surfaces.map((surface) => [text, surface])))(
    '%s on %s has a contrast of at least 4.5:1',
    (text, surface) => {
      expect(contrast(color[text], color[surface])).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(FILLS.flatMap(([fill, surfaces]) => surfaces.map((surface) => [fill, surface])))(
    '%s stands out from %s',
    (fill, surface) => {
      expect(contrast(color[fill], color[surface])).toBeGreaterThan(1.05);
    },
  );
});

it('has no hardcoded color outside index.css', () => {
  const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter(
    (file) => /\.tsx?$/.test(file) && !file.includes('.test.'),
  );
  const hardcoded = files.filter((file) =>
    /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch)\(/i.test(readFileSync(join(SRC, file), 'utf8')),
  );
  expect(files.length).toBeGreaterThan(30);
  expect(hardcoded).toEqual([]);
});
