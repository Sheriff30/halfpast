import { supabase } from './supabase';

/** What anyone with the link sees of a host. */
export type PublicHost = {
  name: string;
  timezone: string;
  kinds: { id: string; title: string; about: string; minutes: number; place: string }[];
};
export type NewBooking = { kind: string; startsAt: string; name: string; email: string; note: string };
export type Ticket = {
  host: string;
  title: string;
  place: string;
  startsAt: string;
  endsAt: string;
  guest: string;
  isCancelled: boolean;
};

/** Someone was quicker. */
export class GoneError extends Error {
  override name = 'GoneError';
}

export const visitApi = {
  async host(slug: string): Promise<PublicHost | null> {
    const { data, error } = await (await supabase()).rpc('get_host', { slug });
    if (error) throw error;
    return data as PublicHost | null;
  },

  /** The free times on some days from the first, "2026-01-31", by the host's calendar. */
  async times({ kind, first, days }: { kind: string; first: string; days: number }): Promise<string[]> {
    const { data, error } = await (await supabase()).rpc('get_times', { kind, first, days });
    if (error) throw error;
    return data;
  },

  /** The guest's own link to the booking. */
  async book({ kind, startsAt: starts_at, name, email, note }: NewBooking): Promise<string> {
    const { data, error } = await (await supabase()).rpc('book', { kind, starts_at, name, email, note });
    if (error?.code === '23P01') throw new GoneError();
    if (error) throw error;
    return data;
  },

  async ticket(token: string): Promise<Ticket | null> {
    const { data, error } = await (await supabase()).rpc('get_booking', { token });
    // Not even shaped like one.
    if (error?.code === '22P02') return null;
    if (error) throw error;
    return data as Ticket | null;
  },

  async cancel(token: string): Promise<void> {
    const { error } = await (await supabase()).rpc('cancel_booking', { token });
    if (error) throw error;
  },
};
