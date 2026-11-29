# Boriif

**Boriif** (*Waltajjii Barnoota, Yaada fi Beekumsaa*) is an Afaan Oromoo (Qubee) community learning and publishing platform where young Oromo people read, write, and discuss articles across **Saayinsii**, **Seenaa**, **Falaasama**, **Teeknooloojii**, **Barnoota fi Jireenya**, and **Yaada**.

- **Live Demo:** _[Add live deployment URL here]_
- **Screenshots:** _[Add desktop and mobile screenshots here]_

---

## Features

- **Afaan Oromoo Default UI & i18n Layer:** `<html lang="om">` with all UI copy centralized in `src/i18n/om.ts` and an English dictionary scaffold in `src/i18n/en.ts`.
- **Authentication:** Google OAuth and email/password sign-in, email verification (`/auth/callback`, `/auth/confirm`), sign-out, protected routes via `src/proxy.ts`, and automatic `profiles` creation on signup.
- **Role-Based Access Control:** `reader`, `writer`, `editor`, and `admin` roles stored in `profiles` and enforced by Supabase Row Level Security (RLS), database triggers, and server-side guards.
- **Rich-Text Editor:** Tiptap editor (headings, bold, italic, bullet/ordered lists, blockquotes, links, images) with cover image upload to Supabase Storage (2MB max, PNG/JPEG/WebP + magic-byte verification) and debounced draft autosave.
- **Editorial Publishing Workflow:** Writers must accept the Community Rules (`/rules`) before writing. New writers' submissions go to `pending` for editor/admin review; writers with 3 or more approved posts unlock direct publishing. Rejected posts return to the writer with an editor reason.
- **Public Reading Experience:** Home feed (featured, latest, and 6 category cards), category pages (`/category/[slug]`), article reading view (`/posts/[slug]`) with reading time, sources (`Maddi`), author card, related articles, share buttons (Telegram, WhatsApp, Facebook, Copy Link), and writer profiles (`/writer/[username]`).
- **Community Engagement & Moderation:** Post likes, one-level threaded comments, post/comment reporting (`reports`), and an `/admin` moderation dashboard for pending posts, open reports, hiding/deleting content, role changes, and user suspensions.
- **Spam & Abuse Protection:** Cloudflare Turnstile on signup and publishing, PostgreSQL-backed sliding-window rate limits, Zod schema max-length validation, and `sanitize-html` server-side HTML sanitization.
- **SEO & Accessibility:** Dynamic metadata, `next/og` Open Graph images (`/og` and `/posts/[slug]/opengraph-image`), `/sitemap.xml`, `/robots.txt`, `/rss.xml`, JSON-LD (`WebSite` and `Article`), dark/light mode toggle, skip-to-content link, and loading/error boundaries.

---

## Architecture Overview

```text
src/
├── app/                   # Next.js App Router pages, routes, metadata, OG, RSS, sitemap
├── components/            # UI primitives, Tiptap editor, auth, posts, admin, navigation
├── i18n/                  # Centralized translation dictionaries (om.ts, en.ts)
├── lib/
│   ├── actions/           # Server Actions (auth, posts, interactions, reports, rules, admin)
│   ├── admin/             # Moderator queries
│   ├── auth/              # Session DAL, Zod schemas, pure permissions, server guards
│   ├── posts/             # Editor/public queries, Zod schemas, publishing state machine
│   ├── security/          # HTML sanitization, Turnstile verification, rate limiting
│   └── supabase/          # Browser, SSR server, stateless public, and service-role clients
├── __tests__/             # Vitest suites (validation, permissions, workflow)
└── proxy.ts               # Next.js 16 session refresh and protected-route gate
supabase/
├── migrations/            # Ordered SQL schema, RLS, triggers, and RPC migrations
├── checks/                # Documented SQL RLS verification queries
└── seed.ts                # Idempotent seed script for categories, sample users, and posts
```

---

## Database Schema Summary

All tables enable Row Level Security (`supabase/migrations/0001`–`0008`):

- **`profiles`**: User profiles (`id` FK to `auth.users`, `username`, `full_name`, `bio`, `avatar_url`, `role`, `approved_posts_count`, `accepted_rules_at`, `is_suspended`). Anti-escalation trigger prevents non-admins from changing `role` or `is_suspended`.
- **`categories`**: Fixed 6 Afaan Oromoo categories (`saayinsii`, `seenaa`, `falaasama`, `teeknooloojii`, `barnoota-fi-jireenya`, `yaada`).
- **`posts`**: Articles (`author_id`, `category_slug`, `title`, `slug`, `excerpt`, `content_html`, `cover_image_url`, `tags`, `sources`, `status`, `is_featured`, `is_hidden`, `rejection_reason`, `was_ever_approved`, `reading_time_minutes`, `published_at`). Workflow trigger prevents unapproved writers from directly setting `published`.
- **`post_likes`**: Composite `(post_id, user_id)` likes table.
- **`comments`**: One-level threaded comments (`parent_id` trigger rejects nesting deeper than 1 level).
- **`reports`**: User reports targeting either a post or a comment (`spam`, `harassment`, `misinformation`, `hate_speech`, `other`).
- **`rate_limit_events`**: Sliding-window action log consumed via `consume_rate_limit(...)` RPC.
- **Storage (`post-covers`)**: Public bucket with 2MB limit and `image/png`, `image/jpeg`, `image/webp` restrictions.

---

## How Roles Work

| Role | Capabilities |
| :--- | :--- |
| **`reader`** | Default role on signup. Can read, like, comment, and report content. Upgrades to `writer` upon accepting `/rules`. |
| **`writer`** | Can create/edit drafts and submit articles. First 3 submissions go to `pending` for review; after 3 approved posts, direct publishing is unlocked. |
| **`editor`** | All writer abilities plus `/admin` access to approve/reject pending posts, resolve/dismiss reports, and hide/delete content. |
| **`admin`** | Full moderation access plus ability to change user roles and suspend/unsuspend users. |

---

## Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

Required variables:

- `NEXT_PUBLIC_SITE_URL` (`http://localhost:3000` locally)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(server-only; never expose to the browser)*
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET_KEY`

### 3. Apply Supabase Migrations

Run the SQL files in `supabase/migrations/` in numerical order (`0001_profiles_auth.sql` through `0008_rate_limits.sql`) in the Supabase SQL Editor or via Supabase CLI (`supabase db push`).

### 4. Seed Sample Data (Optional)

```bash
npm run db:seed
```

This creates the 6 categories, 3 clearly marked placeholder accounts, and 6 placeholder Afaan Oromoo articles.

### 5. Run Development Server & Checks

```bash
npm run dev
npm test
npm run lint
npm run build
```

---

## Vercel Deployment Steps

1. Push this repository to GitHub.
2. Import the repository in **Vercel** (`Framework Preset: Next.js`).
3. Add all environment variables from `.env.example` in **Vercel Project Settings -> Environment Variables** (set `NEXT_PUBLIC_SITE_URL` to your production domain, e.g. `https://boriif.vercel.app`).
4. In **Supabase -> Authentication -> URL Configuration**, set **Site URL** to your Vercel production URL and add `https://<your-domain>/auth/callback` and `https://<your-domain>/auth/confirm` to **Redirect URLs**.
5. Deploy from the `main` branch.
