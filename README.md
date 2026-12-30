# 2gether

**English** | [Türkçe](README.tr.md)

**2gether** is a privacy-focused, account-free, **end-to-end encrypted (E2EE)** messenger designed exclusively for **two people**. When both partners are online, messages travel over a **Zero-DB WebSocket Broadcast** channel without writing a single row to the database; offline messages are **permanently deleted** from Postgres once seen and the session is closed, locked, or cleared.

> **Self-Hosted Supabase Model:** Without relying on any central third-party server, you can spin up your own free Supabase project, configure your local `.env`, and run or build a private two-person app completely under your control.

---

## Highlights

- **End-to-End Encryption (E2EE):** All messages, replies, and images are encrypted client-side using the **Web Crypto API (`PBKDF2 / 310,000 iterations` + `roomSecret` salt + `AES-256-GCM`)**. The shared passphrase never leaves your device; only encrypted payloads (`ciphertext` + `iv`) ever cross the wire.
- **Online Zero-DB / Zero-HTTP Mode:**
  - When both partners are online, encrypted messages, seen receipts (`✓✓`), and burn/delete events are delivered directly over a secret-derived WebSocket Broadcast channel — **never written to Postgres** and generating zero HTTP `GET`/`POST`/`DELETE` requests.
  - If an `ACK` is not received within 1.8 seconds or your partner is offline, the encrypted message automatically falls back to the Supabase queue so nothing is lost.
- **Ephemeral & Instant Burn:**
  - Offline-queued messages are marked with `seen_at` when viewed and **permanently deleted (`DELETE`)** on app close (`Tauri onCloseRequested` / browser `beforeunload`), manual lock, `Ctrl+L`, AFK auto-lock, or clicking **Clear**.
  - **Single-message burn:** Delete any individual message instantly from both sides with one click.
  - Messages live in RAM only and are **never** cached to disk.
- **Encrypted Image Sharing:**
  - Attach via file picker, `Ctrl+V` clipboard paste, or drag-and-drop.
  - Images are automatically compressed client-side (max 1280px, ~180 KB WebP/JPEG) and encrypted inside the E2EE payload — staying Zero-DB when online, with a full-screen lightbox viewer.
- **Reply, Copy & Resilient UX:**
  - Reply/quote any message (click the quote to jump to the original), copy text, auto-growing multiline composer, automatic & manual reconnect status, send retry without losing drafts, and a privacy-safe background tab unread counter (`(1) 2gether` with zero content preview).
- **Account-Free Security & AFK Auto-Lock:**
  - No accounts, emails, or phone numbers — just your device role (`Partner A` / `Partner B`) and your **Shared E2EE Passphrase** (with a built-in 256-bit random passphrase generator and PBKDF2-hardened local verifier).
  - Configurable **AFK Auto-Lock** (*Off / 1 / 3 / 5 / 15 / 30 min*, default 5 min) and instant lock-and-purge (`Ctrl + L`).
- **5-Tab Theme Studio & Offline Emoji Picker:**
  - Role-based default themes + 6 presets + **Saved Custom Themes** (preserved across device resets), 11 color tokens with WCAG contrast warnings, solid/gradient backgrounds, 6 SVG patterns, fonts, bubble styles, density, JSON import/export, and an offline searchable emoji picker.

---

## Tech Stack

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Lucide Icons
- **Desktop (Optional):** Tauri v2 (Rust + `@tauri-apps/plugin-store`)
- **Backend:** Supabase (PostgreSQL + RLS + Realtime Broadcast & Presence)
- **Cryptography:** Web Crypto API (`AES-256-GCM`, `PBKDF2`, `SHA-256`)

---

## Step-by-Step Setup Guide

Follow these 6 steps to run your own private two-person instance.

### Prerequisites

- **Node.js** (v20 or later) and **npm**
- A free [Supabase](https://supabase.com/) account
- *(Optional — only needed for desktop `.exe` / `.msi` / `.dmg` builds)* **Rust** ([rustup.rs](https://rustup.rs/)) and **Visual Studio C++ Build Tools** on Windows *(Not required for browser mode with `npm run dev`.)*

---

### Step 1: Create Your Own Supabase Project

1. Create a new project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Configure the 3 security toggles during creation:
   - **Enable Data API:** ✅ On
   - **Grant API access to new tables automatically:** ❌ Off *(Least-privilege principle)*
   - **Enable RLS on new tables automatically:** ✅ On *(Deny-by-default)*

---

### Step 2: Set Up the Database Schema & Room Secret

1. Generate a random **Room Secret** (`ROOM_SECRET`) of at least **32 characters** (e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
2. Copy the contents of `supabase/schema.sql` into Supabase Dashboard → **SQL Editor**.
3. Replace `'REPLACE_WITH_YOUR_ROOM_SECRET'` with your generated secret and click **Run**.

> **Important:** Never commit your real room secret to `supabase/schema.sql` or Git.

---

### Step 3: Clone & Install Dependencies

```bash
git clone https://github.com/atgaciran/2gether.git
cd 2gether
npm install
```

---

### Step 4: Create Your Local `.env` File

1. Copy `.env.example` to `.env`:
   ```bash
   # macOS / Linux / Git Bash
   cp .env.example .env

   # Windows PowerShell
   Copy-Item .env.example .env
   ```
2. From Supabase Dashboard → **Project Settings → API**, copy your **Project URL** and **`anon` (public)** key into `.env`:
   ```env
   VITE_SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR-SUPABASE-ANON-PUBLIC-KEY
   VITE_ROOM_SECRET=THE-64-CHAR-SECRET-FROM-STEP-2
   ```

> **Why `anon` instead of `service_role`?**
> - `service_role` bypasses all RLS policies and is blocked (`401 Forbidden`) by Supabase in browser/WebView contexts.
> - Security in 2gether is 3-layered: `anon` (outer gate) + `VITE_ROOM_SECRET` (`is_valid_room()` RLS lock) + **Shared E2EE Passphrase** (never stored in `.env`, decrypts messages strictly in RAM).

- `.env` is listed in `.gitignore` and is never committed to Git.

---

### Step 5: Run in Browser or Build Desktop App

**Browser development mode:**
```bash
npm run dev
```
Open `http://localhost:1420`. To test locally, open two windows (e.g. normal + incognito), pick `Partner A` in one and `Partner B` in the other, and enter the **same Shared E2EE Passphrase**.

**Tauri desktop development mode (requires Rust):**
```bash
npm run tauri dev
```

**Build desktop installer (`.exe` / `.msi` / `.dmg`):**
```bash
npm run tauri build
```
Find the generated installer under `src-tauri/target/release/bundle/`.

> **Security Note:** Always build personal `.env`-embedded installers **locally** on your own machine — never publish `.env`-embedded artifacts in public GitHub Actions releases.

---

### Step 6 (Optional): Supabase Keep-Alive Automation

Supabase free-tier projects pause after 7 days of inactivity. To prevent this, `.github/workflows/supabase-keepalive.yml` is included.

To enable it on your repository, go to **Settings → Secrets and variables → Actions**:

1. Under **Secrets**, add:
   - `SUPABASE_URL` → Your Supabase Project URL
   - `SUPABASE_ANON_KEY` → Your Supabase `anon` public key
2. Under **Variables**, add:
   - `ENABLE_KEEPALIVE` → `true` *(Prevents public forks without secrets from failing)*
3. Test via **Actions → Supabase Keep-Alive → Run workflow** (expects `HTTP Status: 200`). It will then run daily at **13:00 UTC (16:00 TRT)**.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Enter` | Send message |
| `Shift + Enter` | New line |
| `Ctrl + V` / `Cmd + V` | Paste image from clipboard |
| `Ctrl + L` / `Cmd + L` | Purge seen messages, clear RAM, and lock immediately |
| `Esc` | Close emoji picker or image lightbox |
