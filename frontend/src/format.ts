import { isOpen, type Stage } from './stages';

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** An amount, with cents only when there are some. */
export const money = (cents: number) => (cents % 100 ? exact : dollars).format(cents / 100);
/** A total or a chart figure, rounded to whole dollars. */
export const wholeMoney = (cents: number) => dollars.format(Math.round(cents / 100));

/** What was typed as an amount, in cents, or null if it isn't one. Empty is zero. */
export function toCents(text: string): number | null {
  const plain = text.replace(/[$,\s]/g, '');
  if (!/^(-?(\d+(\.\d{0,2})?|\.\d{1,2}))?$/.test(plain)) return null;
  return Math.round(Number(plain || 0) * 100) || 0;
}

const pad = (number: number) => String(number).padStart(2, '0');
/** A Date as the plain date it is on this computer: YYYY-MM-DD. */
export const isoDay = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const today = () => isoDay(new Date());
export function addDays(day: string, count: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return isoDay(new Date(year, month - 1, date + count));
}

/** `2026-03-14` as `14 Mar 2026`. */
export function formatDate(day: string | null): string {
  if (!day) return '';
  const [year, month, date] = day.split('-').map(Number);
  return `${date} ${MONTHS[month - 1]} ${year}`;
}

/** `2026-03` as `Mar`. */
export const monthName = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1];

/** A moment, in this computer's time. */
export function formatTime(moment: string, now = new Date()): string {
  const date = new Date(moment);
  const day = isoDay(date);
  const clock = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  if (day === isoDay(now)) return `Today, ${clock}`;
  if (day === addDays(isoDay(now), -1)) return `Yesterday, ${clock}`;
  return `${formatDate(day)}, ${clock}`;
}

/** A moment as a `datetime-local` input wants it. */
export const toLocalInput = (date: Date) =>
  `${isoDay(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const isLate = (deal: { stage: Stage; close_date: string | null }, day = today()) =>
  isOpen(deal.stage) && !!deal.close_date && deal.close_date < day;

export const isOverdue = (item: { follow_up_date: string | null; done: boolean }, day = today()) =>
  !item.done && !!item.follow_up_date && item.follow_up_date < day;

export const plural = (count: number, word: string, many = `${word}s`) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? word : many}`;
