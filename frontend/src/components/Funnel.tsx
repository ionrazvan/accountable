/** Value reaching each stage, as a funnel that narrows smoothly from New to Won. */
import { useEffect, useRef, useState } from 'react';
import type { FunnelStage } from '../api';
import { plural, wholeMoney } from '../format';

/** Wide enough for the longest stage name, so no section is narrower than its name needs. */
export const MIN_WIDTH = 130;
const FILL: Record<string, string> = {
  New: 'var(--color-green)',
  Qualified: 'var(--color-marigold)',
  Proposal: 'var(--color-coral)',
  Negotiation: 'var(--color-cerulean-ink)',
  Won: 'var(--color-won)',
};

const LABEL: Record<string, string> = { Negotiation: 'fill-white', Won: 'fill-on-won' };

/** The width at the top of each stage: its share of the first stage's value, but never below the minimum. */
export function funnelWidths(values: number[], full: number, minimum = MIN_WIDTH): number[] {
  const most = values[0] || 1;
  return values.map((value) => Math.max(minimum, (value / most) * full));
}

/** The outline of each section, joined by one smooth curve down each side. */
function sections(widths: number[], full: number, row: number): string[] {
  const middle = full / 2;
  const half = (i: number) => widths[Math.min(Math.max(i, 0), widths.length - 1)] / 2;
  const bend = (i: number) => (half(i + 1) - half(i - 1)) / 6;
  return widths.map((_, i) => {
    const y = i * row;
    const [a, b] = [half(i), half(i + 1)];
    const [a2, b2] = [a + bend(i), b - bend(i + 1)];
    const [y1, y2, end] = [y + row / 3, y + (row * 2) / 3, y + row];
    return `M${middle - a},${y}H${middle + a}C${middle + a2},${y1} ${middle + b2},${y2} ${middle + b},${end}H${middle - b}C${middle - b2},${y2} ${middle - a2},${y1} ${middle - a},${y}Z`;
  });
}

export function Funnel({ stages }: { stages: FunnelStage[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 260, height: 300 });
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setSize({ width, height });
    });
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const row = size.height / stages.length;
  const paths = sections(
    funnelWidths(
      stages.map((s) => s.value_cents),
      size.width,
    ),
    size.width,
    row,
  );

  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_96px] gap-3">
      <div ref={box} className="relative min-h-0">
        <svg
          width={size.width}
          height={size.height}
          className="absolute inset-0 rounded-xl"
          aria-hidden
        >
          {stages.map((s, i) => (
            <path key={s.stage} d={paths[i]} fill={FILL[s.stage]}>
              <title>{`${s.stage}: ${wholeMoney(s.value_cents)}, ${plural(s.count, 'deal')}`}</title>
            </path>
          ))}
          {stages.slice(1).map((s, i) => (
            <rect
              key={s.stage}
              y={(i + 1) * row - 1.5}
              width={size.width}
              height={3}
              fill="var(--color-panel)"
            />
          ))}
          {stages.map((s, i) => (
            <text
              key={s.stage}
              x={size.width / 2}
              y={(i + 0.5) * row}
              textAnchor="middle"
              dominantBaseline="central"
              className={`pointer-events-none text-base font-bold ${LABEL[s.stage] ?? 'fill-midnight'}`}
            >
              {s.stage}
            </text>
          ))}
        </svg>
      </div>
      <ul
        className="grid grid-rows-5 items-center text-right"
        aria-label="Value reaching each stage"
      >
        {stages.map((s) => (
          <li key={s.stage}>
            <span className="sr-only">{s.stage}: </span>
            <b className="block font-mono text-[17px] leading-tight tracking-tighter">
              {wholeMoney(s.value_cents)}
            </b>
            <span className="text-muted text-sm">{plural(s.count, 'deal')}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
