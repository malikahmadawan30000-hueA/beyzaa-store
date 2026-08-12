# Beyzaa — Setup & Deployment Guide

A modern, dark-themed online store with a customer storefront and a private owner
dashboard. Runs entirely as static files + Supabase (free database), hosted free
on Vercel. No monthly cost at normal small-store traffic.

## What's in this folder

| File | Purpose |
|---|---|
| `index.html` / `store.js` | Customer-facing storefront (browse, cart, checkout) |
| `admin.html` / `admin.js` | Owner desk (PIN-protected inventory + orders dashboard) |
| `style.css` | Shared dark/premium theme |
| `config.js` | Where you paste your Supabase keys and set your admin PIN |
| `schema.sql` | Creates your database tables and loads 28 starter products |

---

## Step 1 — Create your free database (Supabase)

1. Go to **supabase.com** → sign up (free) → **New project**.
2. Pick any project name and password, choose the region closest to your customers, and wait ~2 minutes for it to spin up.
3. In the left sidebar, open **SQL Editor** → **New query**.
4. Open `schema.sql` from this folder, copy all of it, paste it into the editor, and click **Run**.
   This creates the `products` and `orders` tables and loads your 28 starter items.
5. Go to **Project Settings → API**. You'll need two values from this page:
   - **Project URL**
   - **anon public** key

## Step 2 — Connect the store to your database

1. Open `config.js` in this folder.
2. Replace:
   ```js
   const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
   const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
   ```
   with the values you copied in Step 1.
3. Also change `ADMIN_PIN` to a 4-digit code only you know — this locks the `/admin.html` page.

> Note: the `anon` key is *meant* to be public-facing (it's the same key any Supabase web app ships with) — that's normal and expected. The real gate on your data is the PIN on the admin page. If you ever plan to handle serious order volume or sensitive data, upgrade the admin page to Supabase Auth later — happy to help with that when you're ready.

## Step 3 — Put it on GitHub

1. Go to **github.com** → **New repository** → name it e.g. `beyzaa-store` → Create.
2. Upload all the files in this folder to that repository (drag-and-drop on the GitHub website works fine, or use `git push` if you're comfortable with git).

## Step 4 — Deploy to Vercel (free)

1. Go to **vercel.com** → sign up with your GitHub account.
2. Click **Add New → Project**, select your `beyzaa-store` repository.
3. Framework preset: choose **Other** (this is a plain static site, no build step needed).
4. Click **Deploy**. In under a minute you'll get a live URL like `beyzaa-store.vercel.app`.
5. Your store is now live and can handle real customer traffic — Vercel's free tier serves static sites on a global CDN, so it comfortably handles spikes from ads, WhatsApp shares, Instagram, etc.

## Step 5 — Optional: your own domain

In Vercel, go to your project → **Settings → Domains** → add a domain like `beyzaa.pk` or `beyzaa.store` (bought separately from any registrar, ~Rs. 1,500–3,000/year — Vercel hosting itself stays free).

---

## Using it day to day

- **Storefront**: `yoursite.vercel.app` — customers browse, add to bag, checkout.
- **Owner desk**: `yoursite.vercel.app/admin.html` — enter your PIN to:
  - Edit price/stock/tag on any item, or delete it
  - Add new products (name, category, emoji icon, price, stock, description)
  - See every order placed, with customer name/phone/address and total revenue

Orders and inventory are stored in Supabase, so they stay in sync no matter which
device or browser a customer or the owner uses.

## Free tier limits (worth knowing)

- **Vercel free tier**: 100GB bandwidth/month — plenty for a new store; upgrade only if you get very high traffic.
- **Supabase free tier**: 500MB database + 5GB bandwidth/month, and free projects pause after 1 week of no activity (opening the site wakes it back up in a few seconds). This is more than enough for a store getting started.

## Next steps you might want later

- Real payment gateway (JazzCash / EasyPaisa / Stripe) instead of "cash on delivery"-style orders
- Email/WhatsApp order notifications
- Product photos instead of icons
- Customer accounts and order history

Just ask and I can build any of these in.
