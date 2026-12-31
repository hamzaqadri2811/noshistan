# Noshistan

A restaurant QR menu and ordering system built with Next.js, Prisma, PostgreSQL, and Supabase.

## Setup

1. Install dependencies with `npm install`.
2. Add the Supabase PostgreSQL pooled connection string to `DATABASE_URL` and the direct connection string to `DIRECT_URL` in `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.
4. Optionally set `NEXT_PUBLIC_APP_URL` to the public site origin used in table QR codes. If omitted, the current site origin is used.
5. Generate Prisma Client with `npm run db:generate`.
6. Create the database tables with `npm run db:push`.
7. Add the sample menu and tables with `npm run db:seed`.

The home page queries available menu items from PostgreSQL and displays them grouped by category. Customer menus are available at `/menu/[tableNumber]`; guests can filter and search items, maintain a table-specific cart, and place orders. Order totals are calculated from current database prices on the server. Order confirmations are available at `/order/[orderId]` and refresh their status every five seconds.

The admin screen is available at `/admin` for managing menu items, categories, and tables; its daily summary uses the Asia/Karachi calendar day. The kitchen board is available at `/kitchen`, the waiter screen at `/waiter`, and the cashier screen at `/cashier`. These staff screens listen for Supabase Realtime changes on `public."Order"` and poll every 15 seconds. Configure `NEXT_PUBLIC_SUPABASE_URL` with the Supabase project HTTP(S) URL and set `NEXT_PUBLIC_SUPABASE_ANON_KEY` to a public anon/publishable key; never use a secret or service-role key. The browser gets this configuration from a server route that rejects secret-key formats. Orders record `readyAt` when the kitchen marks them ready. Cashier payments record `paymentMethod` and `paidAt`; daily totals use the Asia/Karachi calendar day.

The admin Tables section displays and downloads a PNG QR code for each table. `/admin/qr-print` prints the QR codes for active tables on an A4 page.

Staff screens require a Supabase Auth account and a matching `Staff` row. Run `npm run db:push` after adding the `StaffRole` and `Staff` models. Create the Auth user in the Supabase Dashboard, then seed its ADMIN row by setting `ADMIN_EMAIL` for the seed process and running `npm run db:seed`. Staff sign in at `/login`; ADMIN can access all staff screens, while KITCHEN, WAITER, and CASHIER are limited to their respective screens. Staff pages, refresh APIs, and data-changing server actions all validate the current Supabase user and database role.

To create the first staff account in Supabase, open **Authentication → Providers → Email** and enable Email sign-in. Then open **Authentication → Users → Add user**, create the account using the email that will be seeded as ADMIN, and confirm the user if email confirmation is enabled. Set `ADMIN_EMAIL` to that same email when running `npm run db:seed`; the seed creates or updates its ADMIN row. The staff member can then sign in at `/login` with the password set in the Dashboard.
