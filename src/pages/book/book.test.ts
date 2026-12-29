import { fireEvent, screen, waitFor } from '@testing-library/vue';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GoneError } from '@/api/visit';
import { addDays, dayOf } from '@/lib/calendar';
import { renderApp } from '@/testing/renderApp';

vi.mock('@/api/auth', () => ({ authApi: { watch: async (onChange: (user: null) => void) => onChange(null) } }));
const api = vi.hoisted(() => ({ host: vi.fn(), times: vi.fn(), book: vi.fn(), ticket: vi.fn() }));
vi.mock('@/api/visit', async (load) => ({ ...(await load<object>()), visitApi: api }));

const CALL = { id: 'k1', title: 'Quick hello', about: '', minutes: 30, place: 'Video call' };
const free = new Date(`${addDays(dayOf(new Date()), 1)}T10:30:00`).toISOString();

beforeEach(() => {
  api.host.mockResolvedValue({ name: 'Sam Keller', timezone: 'Asia/Tokyo', kinds: [CALL] });
  api.times.mockResolvedValue([free]);
});

const choose = async () => fireEvent.click(await screen.findByRole('button', { name: /10:30/ }));

describe('booking a time', () => {
  it('opens on the first free day, and books it', async () => {
    api.book.mockResolvedValue('t1');
    api.ticket.mockResolvedValue({
      ...CALL,
      host: 'Sam Keller',
      startsAt: free,
      endsAt: free,
      guest: 'Omar',
      isCancelled: false,
    });
    const { container, router } = await renderApp('/with/sam');
    await screen.findByRole('button', { name: /10:30/ });
    const { violations } = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
    await choose();
    await fireEvent.update(screen.getByLabelText(/^Your name/), 'Omar');
    await fireEvent.update(screen.getByLabelText(/^Email/), 'omar@example.com');
    await fireEvent.click(screen.getByRole('button', { name: 'Book it' }));
    await waitFor(() => expect(router.currentRoute.value.path).toBe('/booking/t1'));
    expect(api.book.mock.calls[0]?.[0]).toEqual({
      kind: 'k1',
      startsAt: free,
      name: 'Omar',
      email: 'omar@example.com',
      note: '',
    });
    expect(await screen.findByText('You are booked with Sam Keller')).toBeTruthy();
  });

  it('goes back to the times when someone was quicker', async () => {
    api.book.mockRejectedValue(new GoneError());
    await renderApp('/with/sam');
    await choose();
    await fireEvent.update(screen.getByLabelText(/^Your name/), 'Omar');
    await fireEvent.update(screen.getByLabelText(/^Email/), 'omar@example.com');
    await fireEvent.click(screen.getByRole('button', { name: 'Book it' }));
    expect(await screen.findByText('Someone just took that time. Choose another.')).toBeTruthy();
    expect(await screen.findByRole('button', { name: /10:30/ })).toBeTruthy();
  });

  it('says so when nobody has the link', async () => {
    api.host.mockResolvedValue(null);
    await renderApp('/with/nobody');
    expect(await screen.findByText('Nobody has this link')).toBeTruthy();
  });
});
