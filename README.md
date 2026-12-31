# Noshistan

A restaurant QR menu and ordering system built with Next.js, Prisma, PostgreSQL, and Supabase.

## Setup

1. Install dependencies with `npm install`.
2. Add the Supabase PostgreSQL pooled connection string to `DATABASE_URL` and the direct connection string to `DIRECT_URL` in `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.
4. Generate Prisma Client with `npm run db:generate`.
5. Create the database tables with `npm run db:push`.
6. Add the sample menu and tables with `npm run db:seed`.

The home page queries available menu items from PostgreSQL and displays them grouped by category.
