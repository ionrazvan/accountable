import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { useLayoutEffect, type ReactElement } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { vi } from 'vitest';
import { makeQueryClient, type Activity, type Deal } from './api';

let address = '';
function Address() {
  const { pathname, search } = useLocation();
  useLayoutEffect(() => {
    address = pathname + search;
  });
  return null;
}
export const currentAddress = () => address;

export function renderApp(element: ReactElement, at = '/') {
  return render(
    <QueryClientProvider client={makeQueryClient()}>
      <MemoryRouter initialEntries={[at]}>
        {element}
        <Address />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** Stands in for the backend. `reply` gives [status, body] for a request; the calls are recorded. */
export function fakeBackend(reply: (method: string, path: string) => [number, unknown]) {
  const calls: { method: string; path: string; body: Record<string, unknown> | undefined }[] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const method = init.method!;
    const path = url.replace('/api/', '');
    calls.push({ method, path, body: init.body ? JSON.parse(init.body as string) : undefined });
    const [status, body] = reply(method, path);
    return new Response(JSON.stringify(body), { status });
  });
  return { calls, saves: () => calls.filter((call) => call.method !== 'GET') };
}

export const deal = (id: number, values: Partial<Deal> = {}): Deal => ({
  id,
  name: `Deal ${id}`,
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage: 'New',
  value_cents: 1000,
  probability: 5,
  close_date: null,
  previous_close_date: null,
  position: id,
  activity_count: 0,
  ...values,
});

export const activity = (id: number, values: Partial<Activity> = {}): Activity => ({
  id,
  contact_id: 1,
  deal_id: null,
  type: 'Note',
  description: `Activity ${id}`,
  happened_at: '2026-01-01T10:00:00+00:00',
  follow_up_date: null,
  done: false,
  deal_name: null,
  contact_name: 'Priya',
  organization_name: null,
  ...values,
});
