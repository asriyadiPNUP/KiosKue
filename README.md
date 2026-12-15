# Makassar Bakery — E-commerce Demo

A modern, lightweight, fully responsive B2C e-commerce demo site for **Makassar Bakery** — a fictional bakery in Makassar, Indonesia where every item costs **Rp 25.000** (flat pricing).

Built with **Vanilla JavaScript (ES6+), HTML5 and CSS3 only** — no frameworks, no build step, no npm. Three.js is loaded from a CDN with a single dynamically-injected script tag.

## Features

**Public site (`index.html`, copy in Bahasa Indonesia)**
- Hero with a Three.js 3D scene: **WebGPU renderer where supported, automatic WebGL fallback**, and a static SVG illustration if both are unavailable
- Scroll-responsive motion from hero to footer (reveal animations, scroll progress bar, hero scene rotation/fade, marquee) — all disabled under `prefers-reduced-motion`
- About section, 3-column feature grid, product showcase with category filter + search, demo testimonials (clearly labeled as demonstration content), microblog with article reader modal
- Shopping cart drawer (quantity steppers, subtotal) with **WhatsApp checkout** deep link
- Loading skeletons, empty states, and error states for catalog, blog and cart
- Semantic HTML, accessible color contrast, mobile-first responsive layout

**Admin dashboard (`admin.html`)**
- Demo login (`admin` / `bakery25`) — stored in `sessionStorage`
- Product CRUD: create, read, update, delete with search, category filter, validation, and confirm dialogs
- Microblog CRUD: create, edit, delete posts with tags, date and excerpt
- Dashboard with live stats, activity log, JSON export/import, and reset-to-seed
- Every change is written to **browser `localStorage`** and appears on the public site after reload — no database or backend needed

## Project structure

```
makassar-bakery/
├── index.html          # Public landing page
├── admin.html          # Admin dashboard (demo login + CRUD)
├── 404.html            # Not-found page (used by GitHub Pages / Netlify / Vercel)
├── css/
│   ├── style.css       # Public site styles
│   └── admin.css       # Admin dashboard styles
├── js/
│   ├── data.js         # Shared data layer (localStorage + seed data)
│   ├── ui.js           # Reusable components (toast, modal, confirm)
│   ├── main.js         # Public page logic (catalog, cart, blog, motion)
│   ├── hero3d.js       # Three.js hero: WebGPU → WebGL fallback
│   └── admin.js        # Admin logic (session, router, CRUD)
├── assets/img/         # Lightweight SVG illustrations (products, logo)
├── vercel.json         # Vercel static config (cleanUrls)
├── netlify.toml        # Netlify config (publish root + security headers)
└── .nojekyll           # Disable Jekyll processing on GitHub Pages
```

## Run locally

Option 1 — just open it:

```
double-click index.html
```

Option 2 — any static server (recommended so localStorage works consistently):

```
python3 -m http.server 8080
# or
npx serve .
```

Then open `http://localhost:8080`. Admin dashboard: `http://localhost:8080/admin.html`.

**Demo credentials:** username `admin`, password `bakery25`.

> ⚠️ **Security notice:** The admin login is **for demonstration only**. It stores a plain flag in `sessionStorage` and offers no real security. Do not use this pattern, or real data, in production. A real deployment needs server-side authentication.

## Data storage

All demo data (products, posts, cart) lives in the visitor's browser under these `localStorage` keys: `mb_products_v1`, `mb_posts_v1`, `mb_cart_v1`, `mb_meta_v1`. Clearing site data or pressing **Data Demo → Reset** restores the original seed content. Seeded products/posts are also the fallback when storage is empty.

## Deployment (no changes needed)

### 1. Vercel

- Push the folder to GitHub, then in [vercel.com](https://vercel.com) → **Add New → Project** → import the repo. Vercel auto-detects a static project (no build command).
- `vercel.json` enables `cleanUrls` (so `/admin` serves `admin.html`).
- Or via CLI: `npm i -g vercel && vercel` inside the folder.

### 2. Netlify

- In [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project** (or drag & drop the folder onto the Netlify dashboard).
- `netlify.toml` sets the publish directory to the project root and adds security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`). No build step.

### 3. GitHub Pages

1. Push all files (including `.nojekyll`) to a GitHub repository.
2. Repository **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Choose branch `main`, folder `/ (root)`, then **Save**.
5. The site goes live at `https://<username>.github.io/<repo>/` in a few minutes.

`.nojekyll` makes GitHub serve files as-is, and every asset path in the project is **relative**, so it works on a project site under `/repo/` as well as on a user site.

## Notes & limitations

- All products, testimonials, blog posts and contact details are **sample demonstration content**, not verified reviews or real data.
- The 3D hero needs network access (CDN) and falls back gracefully: WebGPU → WebGL → static SVG illustration.
- Product images are inline SVG illustrations to keep the project dependency-free and fast; admin can also point a product at a custom image URL.
