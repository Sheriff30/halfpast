import type { Database } from '@/types/database.types';

import { supabase } from './supabase';

type Tables = Database['halfpast']['Tables'];

export type Host = { slug: string; name: string; timezone: string };
/** A kind of meeting people can book. */
export type Kind = {
  id: string;
  title: string;
  about: string;
  minutes: number;
  gap: number;
  place: string;
  isOpen: boolean;
};
export type KindDraft = Omit<Kind, 'id'> & { id?: string };
/** A stretch of a weekday, "09:00" to "17:00". 0 is Sunday. */
export type Stretch = { weekday: number; starts: string; ends: string };
export type Booking = {
  id: string;
  title: string;
  place: string;
  startsAt: string;
  endsAt: string;
  guest: string;
  email: string;
  note: string;
  isCancelled: boolean;
};

/** Someone else has this link. */
export class TakenError extends Error {
  override name = 'TakenError';
}
/** Two stretches of a day run into each other. */
export class OverlapError extends Error {
  override name = 'OverlapError';
}

const toKind = ({ is_open: isOpen, id, title, about, minutes, gap, place }: Tables['kinds']['Row']): Kind => ({
  id,
  title,
  about,
  minutes,
  gap,
  place,
  isOpen,
});

export const hostApi = {
  /** The person's own place, made the first time they come. */
  async open(first: { name: string; timezone: string; kind: string }): Promise<Host> {
    const { data, error } = await (
      await supabase()
    ).rpc('open_host', { name: first.name, timezone: first.timezone, first_kind: first.kind });
    if (error) throw error;
    const { slug, name, timezone } = data;
    return { slug, name, timezone };
  },

  async save(me: string, host: Host): Promise<void> {
    const { error } = await (await supabase()).from('hosts').update(host).eq('id', me);
    if (error?.code === '23505') throw new TakenError();
    if (error) throw error;
  },

  async kinds(): Promise<Kind[]> {
    const { data, error } = await (await supabase()).from('kinds').select().order('created_at');
    if (error) throw error;
    return data.map(toKind);
  },

  async saveKind({ id, isOpen: is_open, ...kind }: KindDraft): Promise<void> {
    const kinds = (await supabase()).from('kinds');
    const { error } = await (id ? kinds.update({ ...kind, is_open }).eq('id', id) : kinds.insert({ ...kind, is_open }));
    if (error) throw error;
  },

  async removeKind(id: string): Promise<void> {
    const { error } = await (await supabase()).from('kinds').delete().eq('id', id);
    if (error) throw error;
  },

  async hours(): Promise<Stretch[]> {
    const { data, error } = await (await supabase()).from('hours').select('weekday, starts, ends').order('starts');
    if (error) throw error;
    return data.map(({ weekday, starts, ends }) => ({ weekday, starts: starts.slice(0, 5), ends: ends.slice(0, 5) }));
  },

  async saveHours(hours: Stretch[]): Promise<void> {
    const { error } = await (await supabase()).rpc('save_hours', { hours });
    if (error?.code === '23P01' || error?.code === '23505') throw new OverlapError();
    if (error) throw error;
  },

  async daysOff(): Promise<string[]> {
    const { data, error } = await (await supabase()).from('days_off').select('day').order('day');
    if (error) throw error;
    return data.map(({ day }) => day);
  },

  async addDayOff({ me, day }: { me: string; day: string }): Promise<void> {
    const { error } = await (await supabase()).from('days_off').insert({ host_id: me, day });
    // Already off is as good as added.
    if (error && error.code !== '23505') throw error;
  },

  async removeDayOff(day: string): Promise<void> {
    const { error } = await (await supabase()).from('days_off').delete().eq('day', day);
    if (error) throw error;
  },

  async bookings(): Promise<Booking[]> {
    const { data, error } = await (
      await supabase()
    )
      .from('bookings')
      .select('id, title, place, starts_at, ends_at, guest_name, guest_email, note, is_cancelled')
      .order('starts_at', { ascending: false })
      .limit(300);
    if (error) throw error;
    return data.map(
      ({
        starts_at: startsAt,
        ends_at: endsAt,
        guest_name: guest,
        guest_email: email,
        is_cancelled: isCancelled,
        ...rest
      }) => ({
        ...rest,
        startsAt,
        endsAt,
        guest,
        email,
        isCancelled,
      }),
    );
  },

  async cancel(id: string): Promise<void> {
    const { error } = await (await supabase()).from('bookings').update({ is_cancelled: true }).eq('id', id);
    if (error) throw error;
  },
};
