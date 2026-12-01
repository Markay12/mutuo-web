# FairShare web

The website version of FairShare: same glass look, same themes and dark mode, and the **same
accounts** as the iPhone app (Supabase email + password). Friends on any device with a browser
can use it, including Android.

There is **no build step and nothing to install**. It is plain HTML, CSS and JavaScript
(ES modules) with two small libraries saved in `vendor/`, so you edit a file and refresh.

## Run it

```bash
cd web
python3 serve.py
```

Open <http://localhost:5173>.

- Add `?demo=1` to the address (<http://localhost:5173/?demo=1>) to try it with sample
  data and no account. Changes in demo mode are not saved.
- Open <http://localhost:5173/tests.html> to run the money-math tests. Every line should be green.

## What it does

- Sign up / sign in, edit your profile (name, username, email, password)
- Friends: search by username, send and accept requests, or add a local friend by name
- Per-friend tracker with balance, expense history and **Settle Up**
- Groups with member balances, **Who pays whom**, edit and delete
- Expenses with description, location, notes, date, amount, currency, and four splits:
  equal, percent, exact, or full amount
- 6 themes, System / Light / Dark, default currency

## Where things are

| Folder | What lives there |
|---|---|
| `index.html`, `css/styles.css` | The page and the glass styling (themes work through CSS variables) |
| `js/app.js` | Entry point, tab bar, page switching |
| `js/pages/` | One file per screen |
| `js/components/` | Shared pieces and the modal forms (expense, settle up, group, add friend) |
| `js/state/` | Sign-in (`auth.js`), data (`store.js`), preferences (`settings.js`) |
| `js/api/` | `remote.js` talks to Supabase, `demo.js` is the pretend backend with the same shape |
| `js/lib/` | Pure logic: split math, balances, debts, money, themes, Supabase connection |
| `vendor/` | Preact + htm and the Supabase library, saved locally (see `vendor/README.txt`) |

## Put it online (GitHub Pages)

This folder is its own git repo, ready to publish.

1. Create an empty **public** repo on GitHub (free accounts need public for Pages), e.g. `fairshare-web`.
2. In this folder, commit and push:

   ```bash
   git add -A
   git commit -m "FairShare web"
   git remote add origin https://github.com/YOUR-NAME/fairshare-web.git
   git push -u origin main
   ```

3. On GitHub open **Settings > Pages**. Under Source choose **Deploy from a branch**,
   branch `main`, folder `/ (root)`, then Save.
4. After a minute or two the site is live at `https://YOUR-NAME.github.io/fairshare-web/`.

The empty `.nojekyll` file tells GitHub to serve the files exactly as they are.
Later updates are just `git add -A`, `git commit`, `git push`.

Then tell Supabase the address: **Authentication > URL Configuration**. Set **Site URL** to
your Pages address and add it under **Redirect URLs** (keep `http://localhost:5173` there too
for local testing). Email confirmation links use this.

Any other static host (Netlify, Vercel, Cloudflare Pages) also works with no settings.

## Current limits

- The iPhone app still keeps expenses and groups **on the phone only**. The website saves them
  to the shared database. Until the iPhone app syncs too, expenses added on one do not appear
  on the other. Accounts and friend requests are already shared.
- The website reloads data when you save, come back to the tab, and every 30 seconds
  (instant live updates can be added later).
- No profile photos on the web yet (iPhone photos are saved on the phone only).
- Local (name-only) friends cannot be deleted yet.
