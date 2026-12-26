/** The dashboard's open follow-ups (B4) and latest activity (B5). */
import { useState } from 'react';
import { Link } from 'react-router';
import type { Activity } from '../api';
import { formatDate, formatTime, today } from '../format';
import { OverdueBadge } from './Badge';
import { ActivityIcon, useSetDone } from './Timeline';

export const FIRST_FOLLOW_UPS = 8;
const LIST = 'mt-3 min-h-0 flex-1 overflow-y-auto pr-2 [scrollbar-width:thin]';
const linkTo = (item: Activity) =>
  item.deal_id ? `/deals/${item.deal_id}` : `/contacts/${item.contact_id}`;

/** "Bramble & Co, Payroll setup" for a deal; "Priya Nair, Kestrel Engineering" for a contact. */
const about = (item: Activity) =>
  (item.deal_id
    ? [item.organization_name, item.deal_name]
    : [item.contact_name, item.organization_name]
  )
    .filter(Boolean)
    .join(', ');

export function FollowUps({ items }: { items: Activity[] }) {
  const [all, setAll] = useState(false);
  const setDone = useSetDone();
  const day = today();

  if (items.length === 0) {
    return (
      <p className="text-muted mt-3 text-sm">
        No open follow-ups. Add a follow-up date when you log activity on a{' '}
        <Link to="/contacts" className="link">
          contact
        </Link>{' '}
        or{' '}
        <Link to="/deals" className="link">
          deal
        </Link>
        .
      </p>
    );
  }
  return (
    <div className={LIST}>
      <ul>
        {(all ? items : items.slice(0, FIRST_FOLLOW_UPS)).map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-1.5">
            <input
              type="checkbox"
              className="size-[18px] shrink-0"
              checked={false}
              aria-label={`Done: ${item.description}`}
              onChange={() => setDone(item.id, true)}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] leading-snug font-medium break-words">{item.description}</p>
              <Link to={linkTo(item)} className="text-muted text-[13px] hover:underline">
                {about(item)}
              </Link>
            </div>
            <div className="flex shrink-0 flex-col items-end justify-end gap-1 self-stretch">
              {item.follow_up_date! < day && <OverdueBadge />}
              {item.follow_up_date === day && <b className="text-[13px]">Today</b>}
              <time className="text-muted font-mono text-xs">
                {formatDate(item.follow_up_date)}
              </time>
            </div>
          </li>
        ))}
      </ul>
      {items.length > FIRST_FOLLOW_UPS && (
        <button
          type="button"
          className="link sticky bottom-0 w-full bg-panel py-1.5 text-left"
          onClick={() => setAll(!all)}
        >
          {all ? 'Show fewer' : `Show all ${items.length}`}
        </button>
      )}
    </div>
  );
}

export function RecentActivity({ items }: { items: Activity[] }) {
  if (items.length === 0) {
    return (
      <p className="text-muted mt-3 text-sm">
        No activity yet. Log a call, email or note on a{' '}
        <Link to="/contacts" className="link">
          contact
        </Link>{' '}
        or{' '}
        <Link to="/deals" className="link">
          deal
        </Link>
        .
      </p>
    );
  }
  return (
    <ul className={LIST}>
      {items.map((item) => (
        <li key={item.id}>
          <Link to={linkTo(item)} className="hover:bg-soft flex gap-3 rounded-xl py-1.5">
            <ActivityIcon type={item.type} />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-[15px] leading-snug break-words">
                {item.description}
              </span>
              <span className="text-muted flex justify-between gap-2 text-xs">
                <span className="truncate">{item.deal_name ?? item.contact_name}</span>
                <time className="shrink-0 font-mono">{formatTime(item.happened_at)}</time>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
