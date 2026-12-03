# Fast Tech Blog

A modern, Bengali-first personal blog & tips website with a full admin
dashboard — built with **Vite + React + TypeScript** and backed by
**Firebase Firestore + Firebase Authentication**.

Visitors read everything without logging in. The admin manages the whole
site from a hidden route. No sign-up flow, no login button on the public
site.

## Features

### Visitor site (no login required)

- Compact corporate hero with blog name, instant search and live stats
  (posts / categories / suggestions)
- Featured / pinned posts, then one separate section per category with
  its posts in order (pinned first, then newest)
- Compact **Popular Topics** list and a separate compact
  **Community Request Board** (topic suggestions with upvotes)
- Category filter pills, instant search, Load More pagination
- Article reader with reading progress bar, estimated reading time,
  auto table of contents, working font-size controls (15–24px, saved),
  one-click copy on code blocks, related posts, next/previous navigation
- Bookmarks saved in `localStorage`, with a Saved Posts view
- Social share and quick reactions (👍 Useful, 💡 Helpful, 🔥 Awesome)
- Comments with admin approval; suggestion board with upvotes
- Honeypot field + 30-second submission cooldown on comment/suggestion
  forms (spam protection)
- Firestore pagination & caching to save free-plan reads
- Dark / light theme, glassmorphism accents, smooth animations,
  fully responsive (mobile, tablet, desktop)

### Admin dashboard (hidden route `#/admin`)

- Firebase Authentication email/password login (no sample account, no
  public sign-up)
- Left sidebar navigation + top header bar (Site Customise, View Site,
  Logout)
- Analytics cards: total posts, total views, pending comments, new
  suggestions, top performing posts — plus a notification badge
- Markdown post editor: auto-generated slug, category, excerpt, SEO
  meta description, tags, thumbnail URL, Pin to Top, draft autosave,
  Publish / Draft / Scheduled status
- Post list with search, filter and bulk actions (publish, draft, pin,
  delete); category CRUD
- Comment moderation (approve / reject / delete) and suggestion
  management
- Site settings (blog name, tagline, about, social links)
- One-click JSON backup download of the whole dataset

## Tech stack

| Layer    | Choice                                   |
| -------- | ---------------------------------------- |
| Frontend | Vite 6, React 18, TypeScript (strict)    |
| Backend  | Firebase Firestore + Firebase Auth (SDK) |
| Markdown | `marked` (rendered, sanitized)           |
| Fonts    | Noto Serif Bengali (headings), Noto Sans Bengali (body) |
| Hosting  | Firebase Hosting (`firebase.json` ready) |

## Project structure

```
src/
  config/firebase.ts   # Firebase web config (public client keys) + .env overrides
  lib/
    firebase.ts        # Firebase app / auth / db singletons
    firestore.ts       # all Firestore data access (visitor + admin)
    markdown.ts        # Markdown -> sanitized HTML, TOC + reading time
    utils.ts           # slugify, dates, cooldown + honeypot helpers
  hooks/
    useAuth.ts         # Firebase Auth session
    useTheme.ts        # dark / light theme
    useFontSize.ts     # reader font size, persisted in localStorage
  components/          # Header, Hero, PostCard, CategorySection, ...
  pages/               # Home, Article, Saved, Suggestions, Admin*
  types/index.ts       # shared TypeScript types
firestore.rules        # security rules (public read, admin write)
firestore.indexes.json # composite indexes
```

## Setup

### 1. Install

```bash
git clone https://github.com/hireistiak/fast-tech-blog.git
cd fast-tech-blog
npm install
```

### 2. Firebase console steps (one time)

1. Create a Firebase project (or use the existing `optical-cargo-p07pf`).
2. **Firestore Database → Create database** → Production mode.
3. **Authentication → Users → Add user** — create the admin account
   (email + password). This is the only admin login; there is no
   sign-up in the app.
4. **Firestore Database → Rules** — paste the contents of
   `firestore.rules` and Publish. (Also deploy `firestore.indexes.json`
   with `firebase deploy --only firestore`.)
5. Optional: copy `.env.example` to `.env` and set the
   `VITE_FIREBASE_*` values to point at a different project. If unset,
   the built-in config in `src/config/firebase.ts` is used.

### 3. Run / build

```bash
npm run dev      # local development
npm run build    # production build (outputs to dist/)
npm run preview  # preview the production build
```

### 4. Deploy (Firebase Hosting)

```bash
npm run build
firebase deploy --only hosting,firestore
```

## Admin login

There is **no login button anywhere on the public site**. Open the admin
area by adding `#/admin` to the site address, e.g.
`https://your-site.web.app/#/admin`, and sign in with the admin account
created in the Firebase console.

## Security

See [SECURITY.md](SECURITY.md). In short: the Firebase web config is a
public client key by design; **never** commit a Firebase service-account
key, password or private key.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Md Istiak Islam.
