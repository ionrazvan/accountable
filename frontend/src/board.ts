/** The pipeline's columns and totals, including how they look right after a card moves. */
import type { Deal } from './api';
import { addDays } from './format';
import { atStage, isOpen, STAGES, type Stage } from './stages';

/** Won and Lost show the deals closed in this many days. */
export const RECENT_DAYS = 90;

export const boardOrder = (a: Deal, b: Deal) => a.position - b.position || b.id - a.id;

/** Expected revenue is value times probability, added up first and rounded once. */
export function totals(deals: Deal[]) {
  let value = 0;
  let weighted = 0;
  for (const deal of deals) {
    value += deal.value_cents;
    weighted += deal.value_cents * deal.probability;
  }
  return { count: deals.length, value, expected: Math.round(weighted / 100) };
}

export function columns(deals: Deal[], today: string): Record<Stage, Deal[]> {
  const since = addDays(today, -RECENT_DAYS);
  const result = Object.fromEntries(STAGES.map((stage) => [stage, [] as Deal[]])) as Record<
    Stage,
    Deal[]
  >;
  for (const deal of deals) {
    if (isOpen(deal.stage) || (deal.close_date ?? '') >= since) result[deal.stage].push(deal);
  }
  for (const stage of STAGES) result[stage].sort(boardOrder);
  return result;
}

/** All deals as they will be once a card is dropped below `afterId` (or at the top). */
export function moveDeal(
  deals: Deal[],
  id: number,
  stage: Stage,
  afterId: number | null,
  today: string,
): Deal[] {
  const moving = deals.find((deal) => deal.id === id);
  if (!moving) return deals;
  const column = deals.filter((deal) => deal.stage === stage && deal.id !== id).sort(boardOrder);
  const index = afterId === null ? 0 : column.findIndex((deal) => deal.id === afterId) + 1;
  column.splice(index, 0, { ...moving, ...atStage(moving, stage, today), stage });
  const changed = new Map(column.map((deal, position) => [deal.id, { ...deal, position }]));
  return deals.map((deal) => changed.get(deal.id) ?? deal);
}
