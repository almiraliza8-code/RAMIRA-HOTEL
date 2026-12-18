# Hotel Booking App

## Requirements

- Node.js and npm
- MySQL 8 or compatible MariaDB

## Local setup

1. Copy `.env.example` to `.env.local` and set the MySQL credentials.
2. Create the database tables and starter room catalog:

   ```bash
   mysql -u root -p < database/schema.sql
   mysql -u root -p < database/seed.sql
   ```

   `schema.sql` creates the `hotel_booking` database if it does not exist.
   The seed script only inserts missing room types, room numbers, and confirmed
   hotel-wide facilities; it does not delete or overwrite existing records. No
   default staff account is created.
3. Install dependencies and start the app:

   ```bash
   npm install
   npm run dev
   ```

Panda CSS is generated before the development server and production build. Use
`npm run lint` and `npm run typecheck` to check the source.

## Database

The schema and seed data are in `database/`. The schema includes users, guests, room types, rooms, facilities, room-facility
assignments, hotel-wide facilities, bookings, and payments, with foreign-key
relationships for bookings and payments. The starter catalog contains
Standard, Deluxe, and Suite rooms. Room-specific facility claims are entered
by an administrator rather than seeded as assumptions.

Prisma uses the existing MySQL schema. Its CLI reads the `DB_*` settings from
`.env.local`; `npm run db:pull` introspects the database without changing its
data, and `npm run db:generate` regenerates the ignored client output. The
development and production build scripts generate the client automatically.
Existing databases must apply `database/migrations/008_hotel_facilities.sql` to
create the hotel-wide facilities table and insert the initial facility list:
`npx prisma db execute --file database/migrations/008_hotel_facilities.sql`.
For Vercel, configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and
`DB_NAME` as project environment variables for runtime database access.
Generating the Prisma client during the build does not require database
credentials.

`GET /api/test-db` checks the database connection. `GET /api/rooms` returns the
room catalog shown on the visitor pages at `/` and `/rooms`.
`/rooms/[roomId]` shows a room's database details and includes a booking form
that submits through `POST /api/bookings`.
`GET /api/rooms/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&guests=2`
searches rooms by date range and guest capacity. `POST /api/bookings` accepts
guest details and creates a pending booking in a transaction. A valid customer
session links the booking to that account; guest checkout remains available.
The booking and availability APIs reject check-in dates before the hotel's
local date (Asia/Jakarta). The booking transaction locks the selected room
before checking for overlapping bookings.

`GET /api/bookings?page=1&limit=10` returns the authenticated customer's
booking history, newest first. The endpoint requires a valid customer session;
`page` may be between 1 and 1000 and `limit` between 1 and 50.
`GET /api/bookings/{bookingCode}` returns one of that customer's bookings,
including room, guest, and payment details. When the booking payment is
verified, the response, payment page, and `/bookings` history include the
database-backed printable receipt and hotel card with the assigned room number.
The history page is available to signed-in customers. The payment page checks
pending proof status periodically so the guest sees the receipt and card after
staff verification without submitting another approval.
The payment page is available at `/payment/{bookingCode}`. The guest verifies
the booking with its code and email through `POST /api/payments/lookup`, then
can upload a transfer receipt through `POST /api/payments` as multipart form
data. Accepted receipt formats are JPG, PNG, WebP, or PDF up to 5 MB. Configure
`PAYMENT_BANK_NAME`, `PAYMENT_ACCOUNT_NAME`, and `PAYMENT_ACCOUNT_NUMBER` in
`.env.local`; the example configuration uses Bank BCA. Manual bank transfers
remain pending after proof upload. An Admin or Manager verifies the proof in
`/admin/payments`; that single verification action atomically marks the payment
successful and the booking `paid`, after which the customer can print or save
the receipt from the payment page. Receipt and hotel-card snapshots are created
in the same database transaction. Existing databases must also apply
`database/migrations/007_booking_documents.sql`; it creates those tables and
backfills documents for bookings that are already paid.

`POST /api/auth/register` creates a customer account and stores its password as
an Argon2id hash. `POST /api/auth/login` accepts `identifier` (username or
email) and `password`, then sets the customer session cookie. Set
`SESSION_SECRET` in `.env.local` to a random value of at least 32 bytes before
using login. Generate one with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

`GET /api/auth/me` checks the current customer session, and
`POST /api/auth/logout` clears its cookie. Session cookies are HTTP-only and
expire after seven days.

Staff login is available at `/admin/login`; the protected staff landing page
is `/admin`. Create staff accounts from the project terminal with
`npm run admin:create`, `npm run manager:create`, or `npm run petugas:create`.
Run these commands in an interactive VS Code terminal. Each command generates
the Prisma Client, prompts for account details, and reads the password without
echoing it; no default account or password is created. All new passwords use
Argon2id. If an imported account still has a 32-character MD5 password hash,
a successful login verifies it once and immediately replaces it with Argon2id;
MD5 is never stored for new passwords.

Staff sessions use a separate HTTP-only cookie and recheck the user's active
role in MySQL. Admin has full operational access. Manager can use the dashboard,
bookings, room/facility management, and payment verification. Petugas can view
bookings, check current room occupancy, and process check-in/check-out; booking
amounts, room management, and payment verification are restricted. Customer
accounts remain separate. The Manager dashboard includes booking-status counts,
verified revenue, pending proofs, and current room availability. The Petugas
dashboard lists room numbers and types with available, occupied, maintenance, or
unspecified status. A room with an active checked-in stay is shown as occupied.
The `/admin/payments` page lets Admin and Manager inspect transfer proofs and
verify or reject pending payments. Verifying a valid proof updates the payment
and booking to paid in one database transaction; there is no second approval
step. Proof files are stored outside the public directory and only downloadable
by authorized staff. Legacy payment columns in the existing database are left
untouched but are not used by the manual-transfer flow. The
admin landing page shows total bookings, total rooms, verified-payment revenue,
pending proof count, and the five newest bookings. The protected booking
management page supports searching and filtering reservations and provides
safe status transitions. Booking confirmation and check-in require verified
payment; cancelling a paid booking is blocked until a refund workflow exists.
The protected room-management page supports room CRUD for existing room
categories and facility assignment. Administrators can create, edit, and remove
facility records; facilities currently assigned to rooms cannot be deleted.
Public room catalog and detail pages show only facilities assigned to each
room. Room numbers and categories cannot be changed after bookings exist, and
rooms with booking history cannot be deleted.

For an existing database created from the earlier schema, apply these
migrations in order when they have not already been applied, then generate the
Prisma client:

```bash
npx prisma db execute --file database/migrations/001_guest_booking.sql
npx prisma db execute --file database/migrations/002_customer_role.sql
npx prisma db execute --file database/migrations/003_payment_proof.sql
npx prisma db execute --file database/migrations/004_room_facilities.sql
# Run this only if the database still has the legacy gateway fields:
npx prisma db execute --file database/migrations/006_remove_midtrans.sql
npx prisma db execute --file database/migrations/007_booking_documents.sql
npm run db:generate
```

Skip these migrations on a fresh database created from `database/schema.sql`.
Do not use `db push` against an existing database without reviewing its
proposed schema changes.
