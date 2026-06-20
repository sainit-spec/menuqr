# MenuQR — Restaurant QR Menu & Ordering System

A QR-code menu and ordering system for restaurants. Owners register, manage a menu,
print a table QR code, and watch orders come in on a live kitchen board — guests
scan, browse, and order from their phone with no app or login.

## Tech stack

- React 18 + TypeScript + Vite
- Tailwind CSS (emerald/teal theme)
- react-router-dom, react-qr-code, lucide-react
- Express API backed by a simple JSON file store (no external database or native
  dependencies required — works the moment you run `npm install`)

## Getting started

```bash
npm install
npm run dev
```

This starts two processes:

- the Vite dev server at **http://localhost:5173** (the UI)
- the Express API at **http://localhost:4000** (proxied from `/api` in dev)

Open http://localhost:5173 in your browser.

### Production build

```bash
npm run build
npm start
```

`npm start` serves the built frontend **and** the API from a single Express
process on port 4000 (override with `PORT=xxxx npm start`).

## How it works

1. **Register** a restaurant on the home page (name, URL slug, owner name, phone).
   You're redirected to `/dashboard/:slug`.
2. **Dashboard** (`/dashboard/:slug`) — add/edit/delete menu items, organize them
   into categories, set prices and image URLs, toggle availability.
3. **QR page** (`/qr/:slug`) — a printable page with a QR code linking to the
   customer menu. Click *Print* and place it on tables.
4. **Customer menu** (`/menu/:slug`) — what guests see when they scan the code.
   Browse by category, build a cart, enter a table number, and place an order.
   After ordering they see a live status tracker.
5. **Kitchen view** (`/kitchen/:slug`) — a Kanban-style board (Pending →
   Preparing → Ready → Completed) that polls for new orders every few seconds.
   Staff click a button to advance an order to the next stage.

## Data model

Stored in `server/data.json` (auto-created on first run):

- `restaurants` — id, name, slug, owner_name, phone, created_at
- `menu_items` — id, restaurant_id, name, description, price, category, image_url, available, created_at
- `orders` — id, restaurant_id, table_number, status, created_at
- `order_items` — id, order_id, menu_item_id, name, price, quantity

No authentication is required anywhere — anyone with a restaurant's slug can
view its dashboard, QR page, menu, or kitchen board, matching the brief's
"public, no-auth" requirement. If you deploy this for real use, put it behind
your own auth/reverse proxy first.

## Notes on swapping in a different database

This ships with a tiny JSON-file store (`server/db.js`) instead of a hosted
database so the project runs anywhere with zero setup. The API surface in
`server/index.js` is deliberately a thin REST layer over four tables — if you
want to swap in Postgres, Supabase, SQLite, or any other store, you only need
to reimplement `server/db.js`'s `read`/`write` functions; no route logic has
to change.
