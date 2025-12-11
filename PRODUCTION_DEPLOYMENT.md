# SwapIt — Production Deployment Guide (Netlify + Supabase)

## Overview
This guide walks you through deploying SwapIt to Netlify (static hosting) + Supabase (backend) for production.

**Architecture:**
- **Frontend:** Netlify (static HTML/CSS/JS files)
- **Backend:** Supabase (PostgreSQL database)
- **Auth:** JWT tokens + Supabase
- **Payments:** Razorpay (direct integration from Netlify)

---

## Step 1: Set Up Supabase Database

### 1.1 Create Supabase Tables

1. Log in to your Supabase project at https://app.supabase.com
2. Go to **SQL Editor** → **New Query**
3. Copy the entire contents of `supabase-migration.sql` from this repo
4. Paste into the SQL editor and click **Run**
5. Wait for success confirmation

**Tables created:**
- `users` — for login/signup
- `products` — for admin-added products
- `orders` — for payment orders

### 1.2 Get Supabase Credentials

1. Go to **Project Settings** → **API**
2. Copy:
   - `Project URL` → `SUPABASE_URL`
   - `anon public` key → `SUPABASE_ANON`
   - (optional) `service_role` key → for server-side operations

---

## Step 2: Deploy Static Files to Netlify

### 2.1 Connect GitHub Repository

1. Push your project to GitHub (if not already):
```bash
git add .
git commit -m "Production ready"
git push
```

2. Go to https://app.netlify.com
3. Click **Add new site** → **Import an existing project**
4. Select **GitHub** and authorize
5. Choose your repo
6. **Build settings:**
   - Build command: (leave empty or `echo 'Static site'`)
   - Publish directory: `.` (root of project)
7. Click **Deploy site**

### 2.2 Add Environment Variables

1. In Netlify, go to **Site settings** → **Build & deploy** → **Environment**
2. Click **Add environment variable** and add:
   - `SUPABASE_URL` = your project URL
   - `SUPABASE_ANON` = your anon key
3. Trigger a redeploy: **Deploys** → **Trigger deploy**

### 2.3 Verify Deployment

- Open your Netlify site URL (e.g., `https://yoursite.netlify.app`)
- Test pages: `/index.html`, `/shop.html`, `/admin.html`
- Try login with admin credentials: `saxenabhavya15@gmail.com` / `BHAVYA`

---

## Step 3: Configure Admin Account in Production

1. Go to Supabase **SQL Editor** and run:
```sql
INSERT INTO users (email, name, password) 
VALUES ('saxenabhavya15@gmail.com', 'Bhavya', 'HASHED_PASSWORD');
```
(For now, this is a placeholder — the client will hash passwords on signup)

2. Open your Netlify site and go to `/admin.html`
3. Sign up with a new email or use the default admin credentials if available
4. After login, add products from the admin panel

---

## Step 4: Test the Full Flow

### 4.1 User Flow
1. Open `/shop.html` → see products (fetched from Supabase)
2. Add items to cart → stored in localStorage
3. Go to `/cart.html` → see items
4. Click "Checkout" → Razorpay payment dialog opens
5. Complete payment → order saved in Supabase `orders` table

### 4.2 Admin Flow
1. Open `/admin.html`
2. Login with admin email/password
3. Add a new product → saved to Supabase `products` table
4. Refresh `/shop.html` → new product appears

---

## Step 5: Set Up Razorpay for Production

### 5.1 Get Production Keys

1. Log in to Razorpay dashboard: https://dashboard.razorpay.com
2. Go to **Settings** → **API Keys**
3. Copy:
   - **Key ID** (public)
   - **Key Secret** (private) — KEEP THIS SECRET

### 5.2 Add Keys to Client-Side Code

Since Netlify is static, client-side code can access the Key ID (it's public). The Key Secret stays server-side (not exposed).

Update `cart.html` or a config file with your Razorpay Key ID when deploying:
```javascript
// In cart.html, the handler function uses:
key: data.key_id,  // comes from server, or hardcode production key here
```

For production, if you're not running a backend server:
- Store Razorpay Key ID in Netlify env vars
- Build a simple Netlify Function to handle order creation (optional, can be handled client-side for demo)

### 5.3 Test Payments

1. Use Razorpay test mode credentials first
2. Complete a test payment in `/cart.html`
3. Check Supabase `orders` table → should see new order with `status: 'paid'`

---

## Step 6: Optional — Add Netlify Functions for Backend Logic

If you want server-side endpoints for order creation / payment verification:

### 6.1 Create Netlify Functions

Create `netlify/functions/create-order.js`:
```javascript
const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
  const { cart } = JSON.parse(event.body);
  
  // compute amount from products
  // create Razorpay order
  // save to Supabase
  
  return { statusCode: 200, body: JSON.stringify({ orderId, amount }) };
};
```

### 6.2 Deploy Functions

Netlify auto-deploys functions from `netlify/functions/` directory when you push to GitHub.

---

## Troubleshooting

### Issue: "Supabase connection failed"
- Verify `SUPABASE_URL` and `SUPABASE_ANON` in Netlify env vars
- Check Supabase project is active and not paused
- Check RLS policies if enabled (allow anon access for testing)

### Issue: "Admin login doesn't work"
- Ensure user exists in Supabase `users` table
- Password hashing: use bcrypt to hash before storing
- Clear browser localStorage and retry

### Issue: "Payments not saving to database"
- Check `orders` table exists in Supabase
- Verify Razorpay Key ID / Secret are correct
- Check browser console for JS errors

### Issue: "Products not showing"
- Ensure products exist in Supabase `products` table
- Check `/api/products.json` as fallback (for demo mode)
- Verify CORS if calling from different domain

---

## Security Checklist for Production

- [ ] Change `JWT_SECRET` to a strong random value
- [ ] Use Razorpay production keys (not test keys)
- [ ] Enable Supabase RLS (Row Level Security) for sensitive tables
- [ ] Use HTTPS only (Netlify provides free SSL)
- [ ] Never commit `.env` or secrets to GitHub
- [ ] Rotate API keys periodically
- [ ] Set up monitoring/alerts for failed payments
- [ ] Test payment webhook signature verification

---

## Monitoring & Maintenance

### View Logs
- **Netlify:** Deploys → Deploy logs
- **Supabase:** Database logs, real-time monitoring

### Backup Data
- Use Supabase automated backups (available in paid plans)
- Manual export: SQL Editor → **Export data as CSV**

### Update Products
- Admin users can add/edit via `/admin.html`
- Or directly via Supabase SQL editor

---

## Quick Rollback

If something goes wrong post-deployment:
1. Go to Netlify **Deploys** → select a previous deployment → **Publish deploy**
2. Or revert GitHub commit and push

---

## Support & Next Steps

- For Supabase help: https://supabase.io/docs
- For Netlify help: https://docs.netlify.com
- For Razorpay help: https://razorpay.com/docs

Good luck with your production launch! 🚀
