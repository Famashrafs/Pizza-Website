# Restro

A restaurant storefront and owner dashboard: menu, pizza configurator, cart, guest checkout, and live order tracking. React + Firebase on the client, with a trusted backend that reprices every order server-side.

**Live demo:** https://pizza-website-sv2j.vercel.app

<table>
<tr><td colspan="2"><a href="https://pizza-website-sv2j.vercel.app"><img src="docs/screenshots/home.png" alt="Restro home page"></a></td></tr>
<tr><td><img src="docs/screenshots/configurator.png" alt="Pizza configurator with size, crust and topping options"></td><td><img src="docs/screenshots/arabic-menu.png" alt="Menu in Arabic, right to left"></td></tr>
</table>

---

## What this is

Restro is one restaurant per deployment. A customer browses the menu, configures a pizza (size, crust, toppings), fills a cart, checks out as a guest or a signed-in customer, and tracks the order. A restaurant owner gets a dashboard at `/admin` for orders, menu, customers and settings.

Everything the browser shows about money is an estimate. The amount that matters is computed by the backend from the live catalog and the `restaurants/{id}` document, so a tampered client price is ignored rather than charged.

The same app ships three ways from one codebase:

| Surface | Where |
| --- | --- |
| Web storefront + admin | `src/` (Create React App) |
| Android app shell | `android/` (Capacitor, app id `com.famashraf.restro`) |
| Order API | `functions/` (Firebase callable), `server/` (Express), `worker/` (Cloudflare Worker) |

## What is actually built

**Customer**

* Menu with search, category filters, sort, and a configurator that prices size, crust and toppings live
* Cart drawer and cart page with promo codes, delivery fee, free-delivery threshold and tax
* Guest checkout (anonymous Firebase session) and signed-in checkout
* Order confirmation that survives a refresh, plus order tracking with live status updates
* Favorites, saved addresses, profile, order history
* English, Arabic and Italian with a real RTL layout (`src/rtl.css`), light and dark theme

**Owner dashboard (`/admin`)**

* Orders with a status-advance workflow, order detail
* Menu and category management, product create/edit
* Customers, settings (tax, delivery fee, free-delivery threshold, hours, contact)
* Stat cards, sales chart, recent orders, all driven by stored data (zeros and empty states when the store is empty, nothing faked)

**Backend**

* Server-authoritative pricing and validation (`functions/lib/orderCore.js`)
* Idempotent order creation keyed on a checkout id (`functions/lib/orderServiceCore.js`)
* Guest order lookup by a high-entropy tracking token, stored only as a SHA-256 hash
* Firestore rules that deny all client order writes, with emulator tests for the rules
* Image upload endpoints on the Worker (Supabase Storage), owner-scoped paths

## Tech stack

* React 18, React Router 6, i18next / react-i18next, Bootstrap 5, Recharts
* Firebase Auth, Firestore, Cloud Functions (Node 20)
* Cloudflare Worker (ES modules) and Express as alternate transports for the same order engine
* Capacitor 8 for the Android build
* Jest + React Testing Library, and Node's built-in test runner for the backend

## Project layout

```text
src/                     React app
  components/            UI, cart drawer, product modal, admin shell
  pages/                 routes (customer, account, admin, owner)
  services/              Firestore + auth + order gateway + image pipeline
  utils/                 cartPricing.js, checkoutLogic.js, delivery.js
  config/restaurant.js   deployment branding + pricing defaults
  i18n/                  en / ar / it dictionaries
functions/               Firebase callables + the shared order engine (lib/)
server/                  Express transport (Render free tier)
worker/                  Cloudflare Worker transport
rules-tests/             Firestore + Storage rules tests (emulator)
android/                 Capacitor Android project
docs/screenshots/        README images
```

---

## 🚀 Getting Started

### Prerequisites

* [Node.js](https://nodejs.org/) 20
* npm
* Git

### Installation

```bash
git clone https://github.com/Famashrafs/Pizza-Website.git
cd Pizza-Website
npm install
npm start
```

The app runs at `http://localhost:3000`.

## 🔐 Firebase configuration

To run Firebase functionality locally, create your own Firebase project, then copy `.env.example` to `.env.local` and fill it in:

```bash
cp .env.example .env.local
```

Required variables:

```text
REACT_APP_FIREBASE_API_KEY
REACT_APP_FIREBASE_AUTH_DOMAIN
REACT_APP_FIREBASE_PROJECT_ID
REACT_APP_FIREBASE_STORAGE_BUCKET
REACT_APP_FIREBASE_MESSAGING_SENDER_ID
REACT_APP_FIREBASE_APP_ID
```

Also enable **Email/Password** under Authentication → Sign-in method, and **Google** if you want "Continue with Google" on the login page.

> Do not commit private credentials, API keys, or sensitive configuration files.

### Auth features

* Email/password login with "remember me" (session vs local persistence)
* Google sign-in, password reset (`/forgot-password`)
* Central auth state (`AuthContext`) exposing user, loading and error
* Protected routes (`/account`, `/orders`, `/addresses`, `/favorites`) and a checkout gate that prompts unauthenticated users to log in instead of redirecting
* Customer profile with name, email, phone, profile image, default address

---

## 🏢 Roles & multi-tenancy

The role system is ready for multi-restaurant SaaS (`src/config/roles.js`):

| Role | Status | Access |
| --- | --- | --- |
| `customer` | Built | Customer store + `/account` |
| `restaurant_owner` | Built | `/admin` dashboard |
| `restaurant_admin` | Reserved | Future operational access |
| `staff` | Reserved | Future restricted access |
| `platform_admin` | Reserved | Future platform-wide access |

Every restaurant-owned resource (orders, products) is tagged with a `restaurantId`, and the owner → restaurant relationship lives on the user's profile, never a hardcoded constant. Admin queries filter strictly by that `restaurantId`, so two restaurants can never leak data into each other.

## 🍕 Restaurant owner dashboard (`/admin`)

* Admin auth entry points, deliberately outside the guarded route so they stay reachable when signed out:
  * `/admin/login` — admin login (rejects non-admin accounts)
  * `/admin/register` — admin sign up (creates the `Owner → Restaurant` relationship)
  * `/owner/register` — legacy alias of the sign-up page
  You can also log in through `/login`; admins are routed to `/admin`.
* `/admin` is protected by `RoleProtectedRoute`:
  * not logged in → `/login`, and returned to `/admin` after login
  * logged in as a customer → `/account`
  * `restaurant_owner` (or another admin role) → the dashboard
  * while the profile is still loading, a "Checking authentication…" state is shown so no route redirects early
* A logged-in admin gets a **Dashboard** entry in the navbar account area; customers never see it
* Sticky sidebar, header dropdown, stat cards, sales chart, recent orders, quick actions — all driven by real stored data
* Responsive: the sidebar becomes an off-canvas drawer on tablets, order rows become cards on mobile
* Built pages: `/admin/orders` (status-advance workflow), `/admin/menu` (products + categories), `/admin/customers`, `/admin/settings` (`/admin/coupons`, `/admin/reviews`, `/admin/analytics` stay reserved)

### Getting an owner account

Profiles live in Firestore (`users/{uid}`), and owner status is only ever restored from a `restaurants` document whose `ownerId == uid`. Two ways in:

1. **Register one (recommended):** go to `/owner/register`, create an account and a restaurant. This claims the deployment restaurant (`restaurant-pizza-demo`), writes the profile and identity, and seeds menu categories and products. That account is a `restaurant_owner` and lands on `/admin`.
2. **Restore an existing account:** if an account authenticated before the Firestore migration exists in the console, create the restaurant record it owns:

   ```text
   restaurants/restaurant-pizza-demo  →  { ownerId: "<that account's UID>" }
   ```

   On the next sign-in the app detects the missing/repairable profile, grants the verified identity and seeds the menu.

If a `restaurants/*` document already exists with a different owner, the storefront is taken: onboarding fails with `restaurant/already-owned` instead of creating a second identity the storefront never reads.

---

## 🔐 Deploying Firestore (rules + indexes)

The app reads and writes Firestore through `src/services/db.js`, guarded by `firestore.rules`. To go live you must deploy the rules and indexes to the project referenced by `.env.local`.

### 0. Create the database (once per project)

Firestore is not enabled by default. In the Firebase console open **Build → Firestore Database → Create database** (Native mode, any region), or authenticate the CLI first:

```bash
npx firebase login
```

Until a `(default)` database exists, every Firestore call fails with `NOT_FOUND: The database (default) does not exist`. Sign-in still succeeds, but `users/{uid}` can never be read, so the account silently resolves to `customer` and `/admin` redirects to `/account`. The console then prints:

```text
[app] Could not read users/<uid>: unavailable — the role below falls back to "customer" until Firestore is reachable.
```

### 1. Deploy rules and indexes

```bash
npx firebase deploy --only firestore
```

What gets deployed:

1. **`firestore.rules`** — multi-tenant isolation:
   * `products` reads are public so the menu works for anonymous visitors; writes require membership of the product's restaurant
   * `users/{uid}` are readable and writable only by their owner; a create may never claim a restaurant identity (`isSafeProfileCreate`), and identity is attached only through `isOwnershipGrant`, which re-verifies `restaurants/<id>.ownerId == auth.uid`
   * `orders` are created by their `customerId`, read by that customer or the restaurant's members, and only status fields may change afterwards
2. **`firestore.indexes.json`** — the composite index `products(restaurantId ASC, sortOrder ASC)`. The app falls back to a client-side sort when it is missing, but creating it removes the `FAILED_PRECONDITION` errors and keeps the realtime listeners clean.

### 2. Deploy Cloud Functions

Checkout depends on the callables in `functions/` — `createOrder` and `getGuestOrder`:

```bash
npx firebase deploy --only functions
```

This needs the **Blaze** plan. Until the functions are deployed, checkout and guest tracking return an `internal` / `not-found` callable error.

### 2b. Free-tier demo backend (Render, no Blaze required)

While the project is on the free Spark plan, the same order engine runs as a small HTTP API on Render's free tier. It is a transport swap, not a fork:

```text
                         functions/lib/orderCore.js      (pricing/validation)
                                     ▲
                                     │
        functions/lib/orderServiceCore.js   ◀── single source of truth
           ▲                       ▲
           │                       │
  functions/index.js         server/index.js
  (callable: createOrder,    (Express: POST /api/orders/create,
   getGuestOrder)             POST /api/orders/guest-lookup)
```

* `functions/lib/orderServiceCore.js` holds all order logic (idempotency, guest-token rotation, authoritative pricing). Both hosts inject a Firestore `db` and a `serverTimestamp()` factory into it.
* `server/` is the Express transport (CORS allowlist, Bearer-token verification, `/health`, `/api/diagnostics`). See `server/README.md`.
* `render.yaml` is a Render Blueprint for the free-tier web service.
* `worker/` is the same transport as a Cloudflare Worker (next section).
* The client picks the transport from `REACT_APP_API_BASE_URL`:
  * unset → Firebase callable (the production path once on Blaze)
  * set (the deployed Worker or Render URL) → the demo HTTP API

  A value that is set but is not a usable `http(s)` URL blocks checkout with a configuration error; the client never falls back to Firebase silently.

Security is unchanged: `firestore.rules` still denies all client order writes, the backend derives identity from the verified Firebase ID token (never the request body), guest access still requires the high-entropy tracking token, and the service-account credential lives only in the host environment. The demo API exposes no order-mutation endpoints; admin status changes stay on Firestore under the rules.

### 2c. Free-tier demo backend (Cloudflare Worker)

`worker/` implements the same HTTP contract on Cloudflare Workers. It bundles `functions/lib/orderServiceCore.js`, verifies Firebase ID tokens against Google's JWKS, and talks to Firestore over its REST API (the Admin SDK cannot run on Workers). Endpoints: `POST /api/orders/create`, `POST /api/orders/guest-lookup`, `POST /api/images/upload`, `POST /api/images/profile/signed-url`, `DELETE /api/images`, `GET /health`, `GET /api/diagnostics`.

The Worker is deployed at `https://pizza-demo-api.famashraf9.workers.dev`, and the Vercel project `restro` is configured with `REACT_APP_API_BASE_URL` pointing at it. Its exact CORS allowlist is:

```text
http://localhost:3000,http://127.0.0.1:3000,https://pizza-website-sv2j.vercel.app
```

No Vercel preview origin is supported. Add an exact preview host only when it is explicitly approved; never use a wildcard or a deployment-specific hostname in place of the stable production alias. See `worker/README.md` for the canonical deployment and environment reference.

> **Backend only — the storefront stays on Vercel.** The Worker has no static-assets binding: it ships `worker/src/**` only. Never run `wrangler deploy` from the repository root. Wrangler's *autoconfig* detects the Create-React-App project and generates `assets.directory = "build"`, which uploads the whole React build to Cloudflare. The deploy script below pins `--config worker/wrangler.toml` and passes `--no-autoconfig`, so the frontend can never be uploaded by accident.
>
> A 31 MiB unreferenced leftover used to sit in `public/images/` and made that mistake fail loudly with `Asset too large: build/images/Untitled-1.png (31.1 MiB; maximum 25 MiB)`. It has been removed, and the `--no-autoconfig` guard stays.

```bash
# 1. Install the Worker toolchain
npm --prefix worker install

# 2. Put every production secret in the Worker (never in the repo)
npx --prefix worker wrangler secret put FIREBASE_SERVICE_ACCOUNT_JSON
#    -> paste the service-account JSON as ONE line
#    (Firebase console > Project settings > Service accounts > Generate new key)
npx --prefix worker wrangler secret put SUPABASE_URL
npx --prefix worker wrangler secret put SUPABASE_SERVICE_ROLE_KEY

# 3. Verify the non-secret vars: FIREBASE_PROJECT_ID, FIREBASE_WEB_API_KEY,
#    DEMO_MODE and CORS_ALLOWED_ORIGINS are in worker/wrangler.toml [vars].
#    The exact CORS value is documented in worker/README.md.

# 4. Pre-flight (no upload, no auth): must list ONLY env-var bindings,
#    no static assets
npm run deploy:worker:dry-run

# 5. Deploy only after configuration approval
npm run deploy:worker
#    -> https://pizza-demo-api.famashraf9.workers.dev

# 6. Point the frontend at that URL and RESTART the dev server
#    (CRA inlines REACT_APP_* at build/start time)
#    .env.local:  REACT_APP_API_BASE_URL=https://pizza-demo-api.famashraf9.workers.dev
npm start
```

Local API smoke test (no deploy, no account needed):

```bash
npm --prefix worker run dev      # needs worker/.dev.vars (see .dev.vars.example)
curl http://127.0.0.1:8787/health
curl http://127.0.0.1:8787/api/diagnostics
curl -i -X OPTIONS http://127.0.0.1:8787/api/orders/create \
     -H "Origin: http://localhost:3000" \
     -H "Access-Control-Request-Method: POST"
```

The browser console prints the active transport at startup: `[orderGateway] transport=http apiHost=<host>` (or `transport=callable apiHost=(none)`). It never prints tokens or payloads.

### First-run bootstrap

The code never seeds the store from a read path. The catalog and the owner identity are created when an owner registers at `/owner/register`, which claims `restaurant-pizza-demo` and seeds categories and products. After deploying rules, register the owner once and the customer menu populates.

### Checklist after deploying

- [ ] A `(default)` Firestore database exists for the project (`npx firebase deploy --only firestore` fails with `NOT_FOUND` while it does not)
- [ ] `npx firebase deploy --only firestore` succeeds
- [ ] `npx firebase deploy --only functions` succeeds (Blaze), *or* the demo API is deployed and `REACT_APP_API_BASE_URL` points at it
- [ ] Register an owner at `/owner/register` → lands on `/admin`, menu seeds
- [ ] A signed-out visit to `/menu` shows the seeded products (public read works)
- [ ] The console prints no `[app] Could not read users/…` warning
- [ ] The deployment host has the `REACT_APP_FIREBASE_*` variables set in its environment settings

> Collections are `users`, `restaurants`, `products`, `orders`, with `restaurants/{id}/categories` as a subcollection. Do not weaken the rules (no `allow write: if true`, no broad signed-in grants) and never store passwords or raw card data.

---

## 🧾 Ordering flow (menu → cart → checkout → confirmation → tracking)

The journey is backend-authoritative: the browser never decides prices and never writes orders.

```text
Menu ──▶ Cart ──▶ Checkout ──▶ createOrder ──▶ Confirmation ──▶ Tracking
```

### Who can order

* **Registered customers** sign in normally and get their orders saved to their account (`/orders`, `/orders/:id`)
* **Guests** are signed in anonymously (`ensureGuestSession`) so they can check out in seconds. Guests are treated as signed-out for account pages: they can never open `/orders`, `/orders/:id`, `/account`, `/addresses` or `/favorites`

### Trusted order creation

* `firestore.rules` denies all client order writes. Orders are created only by the backend (`functions/index.js`, or the `server/` and `worker/` transports), reached through `src/services/orderGateway.js`
* The backend recomputes every price line, subtotal, tax and delivery fee from the live `products` catalog and the authoritative `restaurants/{id}` settings document
* Identity is derived from the caller's verifiable Firebase auth; `payload.customerId` is never trusted
* Repeated submits are idempotent through a `checkoutReceipts` transaction keyed on the checkout id, so a retry returns the original order instead of duplicating it

### Pricing stays in sync

* Checkout revalidates the cart against the live catalog before submitting. If a product became unavailable or its price changed, the customer is warned and the totals switch to current menu prices
* The cart drawer and cart page read the same `restaurants/{id}` settings (tax, delivery fee, free-delivery threshold) as checkout
* The client estimate (`src/utils/cartPricing.js`) and the server total (`functions/lib/orderCore.js`) are two implementations of the same rules, so `src/utils/priceParity.test.js` runs the same carts through both and fails if they ever disagree

### Payment

* **Cash on delivery / pickup only.** Every order is created with `paymentStatus: 'pending'`; the app never claims a card was charged online

### Order confirmation & tracking

* Confirmation is refresh-safe: the last order reference (`orderId`, plus the tracking token for guests) is kept in `last-order` in local storage
* **Registered** customers recover the order by ownership and get live status through a Firestore subscription
* **Guests** recover it through `getGuestOrder`, which requires the high-entropy `trackingToken` delivered once at checkout. Only its SHA-256 hash is stored, so an order id alone can never unlock an order
* If neither path authorizes the viewer, the page shows an honest "No order found" state instead of a fake success

> Order status lives in `src/config/orderStatus.js`: delivery `placed → confirmed → preparing → out_for_delivery → delivered`, pickup `placed → confirmed → preparing → ready → delivered`.

---

## 🧪 Testing

```bash
# Client: unit, service and app-level tests (Jest + React Testing Library)
npm test -- --watchAll=false

# Order core: pricing, validation, order engine — Node's built-in runner
npm run test:functions

# Express demo API, offline
npm run test:server

# Cloudflare Worker transport + deployment/CORS guards
npm run test:worker

# Static validation of firestore.rules, firestore.indexes.json, storage.rules
npm run test:rules
```

Notes:

* Service tests run the real server-side pricing core behind a mocked gateway, so money math is exercised against the same logic production runs
* `npm run test:functions` also covers the shared order engine with an in-memory Firestore double, so idempotency, identity and guest-token behaviour are verified without a network
* `src/utils/priceParity.test.js` is the guard against the duplicated pricing logic drifting: same carts, both implementations, identical totals
* The Firestore-backed e2e suite (`src/services/__e2e.test.js`) is skipped unless a live project is configured and `REACT_APP_E2E` is set
* The rules tests need the emulator: `npm run test:rules:emulator` and `npm run test:storage:emulator`
* `src/services/imageService.test.js` and `src/services/imagePipeline.test.js` still assert the old Firebase Storage API that the Worker image endpoints replaced, so they fail; the CI workflow skips them rather than deleting them, and they are the next test rewrite

### CI

`.github/workflows/ci.yml` runs on every push and pull request: client tests and a production build, the order core, the Express transport, the Worker transport, and the rules validation. The two stale image suites above are excluded by path, with the reason written in the workflow.

---

## 🧭 Known gaps / next steps

Honest list, roughly in the order I would do them:

* **TypeScript.** The whole app is plain JS with JSDoc-style comments. Types are the biggest missing signal.
* **Vite instead of `react-scripts`.** CRA is no longer maintained.
* **Code splitting.** `recharts` and the eleven admin pages currently ship in the customer bundle; `React.lazy` on the admin routes is the obvious win.
* **The duplicated pricing logic** is guarded by a parity test, not removed. Moving `cartPricing.js` onto the shared `orderCore` rules is the real fix.
* **No payments provider.** Cash on delivery only, deliberately.
* **Commit history.** Early commits are `add it` and `nnn`. New work is descriptive.

## 👨‍💻 Author

**Fam Ashraf** — frontend developer, React and JavaScript.

* Portfolio: https://portfolio-famashraf.vercel.app/
* GitHub: https://github.com/Famashrafs

## ⭐ Support

If you find this project interesting, consider giving the repository a ⭐.

> **From menu to order — a complete digital restaurant experience.** 🍽️
