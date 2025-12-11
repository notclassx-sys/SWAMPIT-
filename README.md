# SwapIt — Local Demo

This workspace contains a static, client-side demo of the SwapIt shop and cart. It is intentionally self-contained and uses `localStorage` and a local `api/products.json` file to simulate a backend API.

What I changed/added:
- `api/products.json` — product data used by `shop.html`.
- `shop.html` — now fetches product data from `api/products.json` (with fallback) and updates the bottom navigation links.
- `cart.html` — added a simulated async checkout flow that clears the cart on success.

How the demo works:
- Open `shop.html` in your browser (double-click the file or serve the folder over a simple local server). The page will attempt to fetch `api/products.json`. If the browser blocks `fetch` due to file:// restrictions, the page will automatically fall back to an embedded product list.
- Adding items updates `localStorage` key `swapit_cart` and the cart badge.
- Open `cart.html` to view or change quantities and use the demo checkout button.

Making this production-ready (where API keys are involved):
- Do not store API keys in client-side files. Use a server-side component to keep secrets secure.
- Typical flow:
  1. Server stores your payment gateway/API keys in environment variables.
  2. Client calls a server endpoint (e.g., `POST /api/create-checkout-session`) to create a payment session.
  3. Server uses the secret key to call the payment provider, returns a short-lived session ID to the client.
  4. Client redirects to the payment provider using the session ID.

Where to add keys (recommended):
- Create a small server (Node/Express, Python/Flask, etc.). Keep keys in environment variables (e.g., `PAYMENT_SECRET`, `API_KEY`).
- The server exposes endpoints like `/api/products` (reads from DB) and `/api/checkout` (creates payment session). The server performs signed requests using your keys.

Quick local server for development:
 - If you have Python installed, from the project root run:

```powershell
# Windows PowerShell
python -m http.server 8000; 
# then open http://localhost:8000/shop.html
```

Notes & next steps:
- If you want, I can add a tiny Node Express server skeleton that serves `/api/products` and a `/api/checkout` demo endpoint (this is useful for integrating a real payment provider). I can also show where to add environment variables.

If you want me to wire an actual payment SDK (Stripe, Razorpay, etc.) in a demo server, tell me which provider and I'll scaffold the server with placeholders for API keys.

Supabase (production)
---------------------
If you want to use Supabase as the production backend instead of the local JSON files, the server can be configured to use Supabase for users, products and orders.

1) Environment variables to set before starting the server:

```powershell
$env:SUPABASE_URL='https://your-project.supabase.co'
$env:SUPABASE_KEY='SERVICE_ROLE_OR_API_KEY'
$env:JWT_SECRET='some_strong_jwt_secret'
$env:ADMIN_EMAIL='saxenabhavya15@gmail.com'    # optional
$env:ADMIN_PASSWORD='BHAVYA'                   # optional - used to create admin user if missing
npm install
npm start
```

Use a Supabase service-role key or a server-side key for the `SUPABASE_KEY` value — this server runs on the backend and needs permission to read/write tables.

2) Database schema (recommended simple tables):
- `users` table: at least columns `id (pk)`, `name`, `email`, `password`.
- `products` table: `id`, `name`, `price`, `image`, `description`.
- `orders` table: `id`, `razorpay_order_id`, `amount`, `currency`, `status`, `customer`, `cart`, `created_at`, `paid_at`, `razorpay_payment_id`.

3) What the server does when Supabase is configured:
- Signup/login: user records are read from / written to the `users` table instead of `users.json`.
- Products: the admin `POST /api/admin/add-product` inserts into `products` table.
- Orders: created orders are written to `orders` table and updated on payment verification/webhook.

4) Admin UI: `admin.html` lets the admin log in and add products from the browser (no terminal required). The admin account created on server startup is `saxenabhavya15@gmail.com` with password `BHAVYA` by default (override via `ADMIN_EMAIL` / `ADMIN_PASSWORD`).

5) After enabling Supabase:
- Run `npm install` (added `@supabase/supabase-js` dependency).
- Start the server with the environment variables above.

If you want, I can also add a migration script to create the recommended tables automatically in your Supabase project (requires the service-role key). Tell me if you want that and I'll add it.

Authentication server (signup/login)
-------------------------------
I added a minimal Node/Express auth server to this repo to make `login` and `signup` "real" for the demo.

Files added:
- `server.js` — Express server exposing `/api/signup`, `/api/login`, and `/api/me`.
- `package.json` — dependencies and start script.
- `users.json` — local flat-file store for demo users (not for production).

Endpoints:
- `POST /api/signup`  — accepts `{ name, email, password }`, returns `{ user, token }`.
- `POST /api/login`   — accepts `{ email, password }`, returns `{ user, token }`.
- `GET /api/me`       — requires `Authorization: Bearer <token>` and returns the user.

Run locally (recommended):

```powershell
# install dependencies
npm install
# start the server (defaults to port 3000)
npm start
 # open the site using the same server so API and pages share origin:
 # open http://localhost:3000/shop.html (or /login.html /signup.html)
```

Note: Serving the static files from the same server (http://localhost:3000) avoids cross-origin issues that can cause login state not to persist between pages. If you open files directly with `file://`, the pages will still work using the local fallback, but server-backed auth requires the server to be running and pages to be served from the same origin.

Remember-me / persistent login
- The login and signup forms now include a "Remember me" checkbox. If checked, the server issues a long-lived JWT (1 year). If unchecked, tokens expire after 7 days.
- To stay signed in across browser restarts, check "Remember me" when signing up or logging in.
- For real applications, implement refresh tokens and secure, HTTP-only cookies. Do not keep very long-lived JWTs in client-side storage for production.
```

Security notes:
- This server is for local demo and testing only. It stores users in a flat file and uses a default JWT secret when `JWT_SECRET` is not set.
- For production do not use a flat file store. Use a database, set `JWT_SECRET` in the environment, enable HTTPS, and follow best practices for authentication and session management.
