/** Stages and their usual probabilities, in board order. The backend decides; this previews. */
export const PROBABILITY = {
  New: 5,
  Qualified: 15,
  Proposal: 30,
  Negotiation: 50,
  Won: 100,
  Lost: 0,
} as const;

export type Stage = keyof typeof PROBABILITY;
export const STAGES = Object.keys(PROBABILITY) as Stage[];
export const isOpen = (stage: Stage) => stage !== 'Won' && stage !== 'Lost';

export const STAGE_COLOR: Record<Stage, string> = {
  New: 'bg-green text-midnight',
  Qualified: 'bg-marigold text-midnight',
  Proposal: 'bg-coral text-midnight',
  Negotiation: 'bg-cerulean-ink text-white',
  Won: 'bg-won text-on-won',
  Lost: 'bg-lost text-on-lost',
};

interface Dated {
  stage: Stage;
  probability: number;
  close_date: string | null;
  previous_close_date: string | null;
}

/** What a deal's probability and date become at another stage (D5 to D8). */
export function atStage(deal: Dated | null, stage: Stage, today: string) {
  if (deal && deal.stage === stage) {
    const { probability, close_date, previous_close_date } = deal;
    return { probability, close_date, previous_close_date };
  }
  const probability: number = PROBABILITY[stage];
  const wasOpen = !deal || isOpen(deal.stage);
  if (!isOpen(stage)) {
    const previous_close_date = wasOpen ? (deal?.close_date ?? null) : deal!.previous_close_date;
    return { probability, close_date: today as string | null, previous_close_date };
  }
  const close_date = wasOpen ? (deal?.close_date ?? null) : deal!.previous_close_date;
  return { probability, close_date, previous_close_date: null };
}
