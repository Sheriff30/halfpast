# Halfpast

A scheduling link. You set the hours when you are free; people open your link, see the free times on their own clock, and book one.

**Live:** https://halfpast-seven.vercel.app

## What it does

- A public booking page with a calendar, for as many kinds of meeting as you like
- Weekly hours with more than one stretch a day, days off, and free time around meetings
- Every time shown in the reader's own timezone, through clock changes
- Two people can't take the same time: the database refuses the second
- Each guest gets a private link to add the booking to a calendar or cancel it
- A demo to try without an account

## How it is built

- Vue 3.5, Vue Router, TypeScript, Vite, Tailwind CSS 4 and Reka UI
- Supabase for accounts and data. The key in `.env.production` is the project's public one, made to be seen: Row Level Security is what protects the data.
- TanStack Query for what the server knows, Pinia for who is signed in
- English and Arabic, light and dark
- Free times are worked out in Postgres, and an exclusion constraint keeps bookings from overlapping

## Run it

```bash
pnpm install
cp .env.example .env   # your Supabase project's URL and publishable key
pnpm dev
```

Run `supabase/migrations` on the project, add the `halfpast` schema under **Settings → Data API → Exposed schemas**, and turn on **Authentication → Sign In / Up → Allow anonymous sign-ins** for the demo.

`pnpm check` runs the formatting, lint, type and test checks.

Typefaces: Onest and Alexandria.
