import { describe, expect, it } from 'vitest';
import { formatDate, formatTime, isLate, isOverdue, money, toCents, wholeMoney } from './format';

describe('money', () => {
  it('shows cents only when there are some', () => {
    expect(money(1_250_000)).toBe('$12,500');
    expect(money(1_250_050)).toBe('$12,500.50');
    expect(money(0)).toBe('$0');
  });
  it('rounds totals to whole dollars', () => {
    expect(wholeMoney(1_250_050)).toBe('$12,501');
    expect(wholeMoney(1_250_049)).toBe('$12,500');
  });
  it('reads what was typed', () => {
    expect([toCents('$12,500.5'), toCents(''), toCents('-3'), toCents('.5')]).toEqual([
      1_250_050, 0, -300, 50,
    ]);
    expect([toCents('abc'), toCents('1.234'), toCents('1e5'), toCents('.'), toCents('-')]).toEqual([
      null,
      null,
      null,
      null,
      null,
    ]);
  });
});

describe('dates', () => {
  it('reads like 14 Mar 2026', () => {
    expect(formatDate('2026-03-14')).toBe('14 Mar 2026');
    expect(formatDate(null)).toBe('');
  });
  it('names today and yesterday', () => {
    const now = new Date(2026, 0, 1, 12);
    expect(formatTime(new Date(2026, 0, 1, 9, 5).toISOString(), now)).toBe('Today, 09:05');
    expect(formatTime(new Date(2025, 11, 31, 23, 0).toISOString(), now)).toBe('Yesterday, 23:00');
    expect(formatTime(new Date(2025, 11, 30, 8, 0).toISOString(), now)).toBe('30 Dec 2025, 08:00');
  });
});

describe('late and overdue', () => {
  const date = '2026-06-15';
  it.each([
    ['2026-06-14', false], // the day before the date
    ['2026-06-15', false], // the day itself
    ['2026-06-16', true], // the day after
  ])('seen on %s', (today, expected) => {
    expect(isLate({ stage: 'Proposal', close_date: date }, today)).toBe(expected);
    expect(isOverdue({ follow_up_date: date, done: false }, today)).toBe(expected);
  });
  it('never applies to closed deals or done follow-ups', () => {
    expect(isLate({ stage: 'Won', close_date: date }, '2026-07-01')).toBe(false);
    expect(isOverdue({ follow_up_date: date, done: true }, '2026-07-01')).toBe(false);
  });
});
