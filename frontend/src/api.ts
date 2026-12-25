/** The types, the calls to the backend and the query hooks. */
import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { moveDeal } from './board';
import { notify } from './components/Toast';
import { today } from './format';
import type { Stage } from './stages';

export type Status = 'Lead' | 'Qualified' | 'Customer';
export const STATUSES: Status[] = ['Lead', 'Qualified', 'Customer'];
export type ActivityType = 'Note' | 'Call' | 'Email' | 'Stage change';

export interface Organization {
  id: number;
  name: string;
  website: string;
  industry: string;
  notes: string;
  contact_count: number;
  deal_count: number;
  open_deal_count: number;
  open_value_cents: number;
}

export interface Contact {
  id: number;
  name: string;
  email: string;
  phone: string;
  job_title: string;
  organization_id: number | null;
  organization_name: string | null;
  status: Status;
  deal_count: number;
  activity_count: number;
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  stage: Stage;
  value_cents: number;
  probability: number;
  close_date: string | null;
  previous_close_date: string | null;
  position: number;
  activity_count: number;
}

export interface Activity {
  id: number;
  contact_id: number | null;
  deal_id: number | null;
  type: ActivityType;
  description: string;
  happened_at: string;
  follow_up_date: string | null;
  done: boolean;
  deal_name: string | null;
  contact_name: string | null;
  organization_name: string | null;
}

export type OrganizationDetail = Organization & { contacts: Contact[]; deals: Deal[] };
export type ContactDetail = Contact & { deals: Deal[]; timeline: Activity[] };
export type DealDetail = Deal & { timeline: Activity[] };

export interface Month {
  month: string;
  value_cents: number;
  count: number;
}

export interface FunnelStage {
  stage: Stage;
  value_cents: number;
  count: number;
}

export interface Dashboard {
  deal_count: number;
  won_this_month: Month;
  won_last_month: Month;
  open: { value_cents: number; count: number };
  expected_cents: number;
  follow_ups_due: { overdue: number; today: number };
  months: Month[];
  funnel: FunnelStage[];
  follow_ups: Activity[];
  recent: Activity[];
}

export type Kind = 'organizations' | 'contacts' | 'deals' | 'activities';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors: Record<string, string> = {},
  ) {
    super(message);
  }
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach Accountable. Check that it's still running.");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, data?.message ?? 'Something went wrong.', data?.errors);
  }
  return data as T;
}

export const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      // 'always': the backend is on this computer, so losing the internet must not pause anything.
      queries: {
        networkMode: 'always',
        retry: (failures, error) =>
          failures < 3 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
      mutations: { networkMode: 'always' },
    },
  });

function useGet<T>(key: (string | number)[]) {
  return useQuery({ queryKey: key, queryFn: () => request<T>('GET', key.join('/')) });
}

export const useOrganizations = () => useGet<Organization[]>(['organizations']);
export const useContacts = () => useGet<Contact[]>(['contacts']);
export const useDeals = () => useGet<Deal[]>(['deals']);
export const useOrganization = (id: number) => useGet<OrganizationDetail>(['organizations', id]);
export const useContact = (id: number) => useGet<ContactDetail>(['contacts', id]);
export const useDeal = (id: number) => useGet<DealDetail>(['deals', id]);
export const useDashboard = () => useGet<Dashboard>(['dashboard']);

/** Adds a record, or changes one when an id is given. Everything shown is then refreshed. */
export function useSave(kind: Kind) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: object }) =>
      id === undefined ? request('POST', kind, data) : request('PATCH', `${kind}/${id}`, data),
    onSuccess: () => client.invalidateQueries(),
  });
}

export function useRemove(kind: Kind) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => request('DELETE', `${kind}/${id}`),
    // Not the deleted record itself: its page may still be open for a moment.
    onSuccess: (_data, id) =>
      client.invalidateQueries({
        predicate: ({ queryKey }) => !(queryKey[0] === kind && queryKey[1] === id),
      }),
  });
}

interface Move {
  id: number;
  stage: Stage;
  afterId: number | null;
}

// The deals as last saved, while moves are waiting: what a failed move goes back to.
const savedDeals = new WeakMap<QueryClient, Deal[]>();

/** Moves a card at once, and puts it back with a message if the save fails (P5). */
export function useMoveDeal() {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationKey: ['move'],
    scope: { id: 'move' }, // one at a time, in the order the cards were dropped
    mutationFn: ({ id, stage, afterId }: Move) =>
      request('POST', `deals/${id}/move`, { stage, after_id: afterId }),
    onSuccess: (_data, { id, stage, afterId }) => {
      const saved = savedDeals.get(client);
      if (saved) savedDeals.set(client, moveDeal(saved, id, stage, afterId, today()));
    },
    onError: (error, move) => {
      client.setQueryData(['deals'], savedDeals.get(client));
      notify(`The deal couldn't be moved, so it's back where it was. ${error.message}`, () =>
        start(move),
      );
    },
    onSettled: () => {
      // While another move is waiting, the server's answer would undo it on screen.
      if (client.isMutating({ mutationKey: ['move'] }) === 1) return client.invalidateQueries();
    },
  });

  function start(move: Move) {
    void client.cancelQueries({ queryKey: ['deals'] });
    // With a move still waiting, what's on screen isn't saved yet.
    const current = client.getQueryData<Deal[]>(['deals']);
    if (current && !client.isMutating({ mutationKey: ['move'] })) savedDeals.set(client, current);
    client.setQueryData<Deal[]>(
      ['deals'],
      (deals) => deals && moveDeal(deals, move.id, move.stage, move.afterId, today()),
    );
    mutation.mutate(move);
  }
  return start;
}
