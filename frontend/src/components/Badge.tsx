import type { Status } from '../api';
import { STAGE_COLOR, type Stage } from '../stages';

const STATUS_COLOR: Record<Status, string> = {
  Customer: 'bg-green text-midnight',
  Lead: 'bg-marigold text-midnight',
  Qualified: 'bg-coral text-midnight',
};

export const StageBadge = ({ stage }: { stage: Stage }) => (
  <span className={`badge ${STAGE_COLOR[stage]}`}>{stage}</span>
);
export const StatusBadge = ({ status }: { status: Status }) => (
  <span className={`badge ${STATUS_COLOR[status]}`}>{status}</span>
);
export const LateBadge = () => <span className="badge bg-raspberry-ink text-white">Late</span>;
export const OverdueBadge = () => (
  <span className="badge bg-raspberry-ink text-white">Overdue</span>
);
