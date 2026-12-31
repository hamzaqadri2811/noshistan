# Noshistan

A restaurant QR menu and ordering system built with Next.js, Prisma, PostgreSQL, and Supabase.

## Setup

1. Install dependencies with `npm install`.
2. Add the Supabase PostgreSQL pooled connection string to `DATABASE_URL` and the direct connection string to `DIRECT_URL` in `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.
4. Generate Prisma Client with `npm run db:generate`.
5. Create the database tables with `npm run db:push`.
6. Add the sample menu and tables with `npm run db:seed`.

The home page queries available menu items from PostgreSQL and displays them grouped by category. Customer menus are available at `/menu/[tableNumber]`; guests can filter and search items, maintain a table-specific cart, and place orders. Order totals are calculated from current database prices on the server. Order confirmations are available at `/order/[orderId]` and refresh their status every five seconds.

The admin screen is available at `/admin` for managing menu items, categories, and tables; its daily summary uses the Asia/Karachi calendar day. The kitchen board is available at `/kitchen`, the waiter screen at `/waiter`, and the cashier screen at `/cashier`. These staff screens listen for Supabase Realtime changes on `public."Order"` and poll every 15 seconds. Configure `NEXT_PUBLIC_SUPABASE_URL` with the Supabase project HTTP(S) URL and set `NEXT_PUBLIC_SUPABASE_ANON_KEY` to a public anon/publishable key; never use a secret or service-role key. The browser gets this configuration from a server route that rejects secret-key formats. Orders record `readyAt` when the kitchen marks them ready. Cashier payments record `paymentMethod` and `paidAt`; daily totals use the Asia/Karachi calendar day.
