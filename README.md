# Shubh Enterprises — Wholesale Food Packaging App

A modern, fully customizable website + admin panel for **Shubh Enterprises**, a wholesale supplier of food packaging material for online food delivery (Zomato / Swiggy) and restaurants.

Built as a **zero-dependency Node.js app** — no `npm install`, no frameworks, no build step. It runs on any Node version (tested to work even on older Node 14) with a single command.

---

## Features

- **Modern responsive website** — hero, product catalog, about, why-choose-us, testimonials, contact.
- **Product catalog** with live search and category filters.
- **WhatsApp enquiries** — every product and the contact form open WhatsApp with a pre-filled message.
- **Customer reviews** — visitors can click **"Write a Review"** to leave a star-rated review, which appears on the homepage instantly. You can hide or delete reviews from the admin panel.
- **Admin panel** (`/admin`) to manage everything without touching code:
  - Add / edit / delete products
  - Manage categories
  - Moderate customer reviews (hide / delete)
  - Edit business info (name, phone, WhatsApp, email, address, GST)
  - Edit homepage hero, stats, about text, "Why choose us" and testimonials
  - Change brand colors
  - Change the admin password
- **Data stored in simple JSON files** (`data/products.json`, `data/settings.json`) — easy to back up or edit by hand.

---

## Run the app

Open a terminal in this folder and run:

```bash
node server.js
```

Then open your browser:

- **Website:** http://localhost:3000/
- **Admin panel:** http://localhost:3000/admin

To stop the server, press `Ctrl + C`.

> Want a different port? Run `set PORT=8080 && node server.js` (Windows) or `PORT=8080 node server.js` (Mac/Linux).

---

## Admin login

- Default password: **`shubh123`**
- Change it anytime in **Admin → Business Info → Security**.

> The password is stored in `data/settings.json`. This is meant for a trusted, single-owner setup. If you host it publicly, use a strong password and consider putting it behind a proper login/HTTPS.

---

## How to add / edit products (no coding)

1. Go to http://localhost:3000/admin and sign in.
2. Open the **Products** tab.
3. Click **+ Add Product**, fill in the details, and **Save**.
   - **Image URL** is optional — paste a link to a product photo. If left blank, a category icon is shown automatically.
   - Toggle **Popular** to show a badge on the card.
4. Add new **Categories** in the Categories tab (e.g. "Straws", "Tissues"). Remember to click **Save Categories**.

Your changes appear on the website immediately (just refresh the page).

---

## Customize the look & content

Everything below is editable from the admin panel:

| What | Where |
|------|-------|
| Business name, phone, WhatsApp, email, address, GST | Business Info tab |
| Homepage headline & stats | Business Info → Homepage Hero |
| Brand colors | Business Info → Branding |
| About text, footer note | Content tab |
| "Why choose us" points | Content tab |
| Customer testimonials | Content tab |

---

## Project structure

```
packaging/
├─ server.js              # Zero-dependency Node.js server + JSON API
├─ data/
│  ├─ products.json       # Products + categories (source of truth)
│  ├─ settings.json       # Business info, content, admin password
│  └─ reviews.json        # Customer-submitted reviews
├─ public/
│  ├─ index.html          # Public website
│  ├─ admin.html          # Admin panel
│  ├─ css/styles.css      # Website styles
│  ├─ css/admin.css       # Admin styles
│  ├─ js/main.js          # Website logic
│  └─ js/admin.js         # Admin logic
└─ README.md
```

---

## Backups

To back up your data, just copy the `data/` folder. To restore, copy it back. That's it.

---

## Deploying online (optional)

Because it's a plain Node server, you can host it on any platform that runs Node (Render, Railway, a VPS, etc.). Start command: `node server.js`. Make sure the `data/` folder is writable so the admin panel can save changes.
