# Restro

A restaurant site and owner dashboard I built with React and Firebase. Customers browse the menu, build a pizza, fill a cart, check out as a guest and follow the order. The owner runs orders, menu and settings from `/admin`.

Live demo: https://pizza-website-sv2j.vercel.app

<table>
<tr><td colspan="2"><a href="https://pizza-website-sv2j.vercel.app"><img src="docs/screenshots/home.png" alt="Restro home page"></a></td></tr>
<tr><td><img src="docs/screenshots/configurator.png" alt="Pizza configurator with size, crust and topping options"></td><td><img src="docs/screenshots/arabic-menu.png" alt="Menu in Arabic, right to left"></td></tr>
</table>

## What is in it

Customer side:

- Menu with search, category filters and sorting, plus a configurator that prices size, crust and toppings as you pick
- Cart with promo codes, delivery fee, free delivery threshold and tax
- Guest checkout on an anonymous session, or normal checkout when signed in
- Order confirmation that survives a refresh, and order tracking with live status
- Favorites, saved addresses, profile, order history
- English, Arabic and Italian with a real RTL layout, light and dark theme

Owner dashboard (`/admin`):

- Orders with a status workflow, and order details
- Menu, categories and product editing
- Customers, and settings for tax, delivery fee, free delivery threshold, hours and contact
- Stat cards and a sales chart, all from stored data

## Stack

- React 18, React Router 6, Bootstrap 5, Recharts
- i18next for the three languages
- Firebase Auth, Firestore, Cloud Functions on Node 20
- A Cloudflare Worker and an Express server as alternate transports for the same order code
- Capacitor for the Android build
- Jest and React Testing Library for the client, Node's test runner for the backend

## Running it locally

You need Node 20 and npm.

```bash
git clone https://github.com/Famashrafs/Pizza-Website.git
cd Pizza-Website
npm install
npm start
```

It runs on `http://localhost:3000`.

For anything that touches Firebase, make your own Firebase project, copy `.env.example` to `.env.local` and fill in the `REACT_APP_FIREBASE_*` values. Enable Email/Password under Authentication, and Google too if you want the Google button on the login page.

## How the money part works

The browser never decides a price, and it never writes an order.

- `firestore.rules` denies all client order writes. Orders only come from the backend: `functions/` for callable, `server/` for Express, `worker/` for the Worker.
- The backend reprices every line, subtotal, tax and delivery fee from the live products catalog and the `restaurants/{id}` settings document. A price sent by the client is ignored.
- Identity comes from the verified Firebase token, never from `customerId` in the payload.
- Order creation is idempotent. It runs in a `checkoutReceipts` transaction keyed on the checkout id, so a double submit returns the original order instead of making a second one.
- Guest orders are looked up with a high entropy tracking token. Only its SHA-256 hash is stored, so an order id alone opens nothing.
- The rules have emulator tests, and a parity test runs the same carts through the client estimate and the server total and fails if they disagree.
- Payment is cash on delivery only. Every order starts at `paymentStatus: 'pending'`; nothing pretends a card was charged.

## Tests

```bash
npm test -- --watchAll=false   # client
npm run test:functions         # order core
npm run test:server            # Express API
npm run test:worker            # Cloudflare Worker
npm run test:rules             # firestore.rules and storage.rules
```

CI runs all of them on every push and pull request, see `.github/workflows/ci.yml`. Two older image service test files still assert the Firebase Storage API that the Worker image endpoints replaced, so CI skips them by path until I rewrite them.

## Known gaps

- Plain JavaScript, no TypeScript yet
- Still on `react-scripts`, should be Vite
- No code splitting, so Recharts and the admin pages load for every customer
- The pricing rules exist twice, client and server. The parity test keeps them in line, but they should share one implementation
- No online payments, on purpose
- Early commit messages are useless (`add it`, `nnn`). Newer ones say what changed.

## Me

Fam Ashraf, frontend developer.

- Portfolio: https://portfolio-famashraf.vercel.app/
- GitHub: https://github.com/Famashrafs
