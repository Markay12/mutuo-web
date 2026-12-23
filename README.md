# Mutuo web

The website version of Mutuo: same glass look, same themes and dark mode, and the **same
accounts** as the iPhone app (Supabase email + password). Friends on any device with a browser
can use it, including Android. It is live at <https://www.getmutuo.com>.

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
- Open <http://localhost:5173/tests.html> to run the tests. Every line should be green.

## What it does

- Sign up / sign in, edit your profile (photo with cropping, color, name, username, email, password)
- Friends: search by username, send and accept requests, or add a local friend by name
- Per-friend tracker with balance, expense history and **Settle Up**
- Groups with member balances, **Who pays whom**, edit and delete
- Expenses with description, location, notes, date, amount, currency, and four splits:
  equal, percent, exact, or full amount
- Expense categories, and an emoji and color for each group
- 6 themes or your own accent color, System / Light / Dark, default currency

## Where things are

| Folder | What lives there |
|---|---|
| `index.html`, `css/styles.css` | The page and the glass styling (themes work through CSS variables) |
| `icons/` | Browser tab icon and iPhone home screen icon |
| `js/app.js` | Entry point, tab bar, page switching |
| `js/pages/` | One file per screen |
| `js/components/` | Shared pieces and the modal forms (expense, settle up, group, add friend) |
| `js/state/` | Sign-in (`auth.js`), data (`store.js`), preferences (`settings.js`) |
| `js/api/` | `remote.js` talks to Supabase, `demo.js` is the pretend backend with the same shape |
| `js/lib/` | Pure logic: split math, balances, debts, money, themes, photos, Supabase connection |
| `tests.html`, `js/tests/` | Tests for the money math, passwords, photo cropping and colors |
| `CNAME` | Tells GitHub Pages to use www.getmutuo.com |
| `vendor/` | Preact + htm and the Supabase library, saved locally (see `vendor/README.txt`) |

## Put it online (GitHub Pages)

This folder is its own git repo. GitHub Pages publishes the `main` branch, so an update is:

```bash
git add -A
git commit -m "Describe the change"
git push
```

It is live a minute or two later. Browsers can hold on to old files, so refresh if you don't see it.

- `CNAME` holds the custom domain. Keep it, or the site drops off getmutuo.com.
- The empty `.nojekyll` file tells GitHub to serve the files exactly as they are.
- If the address ever changes, update it in Supabase too, under **Authentication > URL
  Configuration** (**Site URL** and **Redirect URLs**). Email confirmation links use it.
  Keep `http://localhost:5173` under Redirect URLs for local testing.

## Current limits

- The website reloads data when you save, come back to the tab, and every 30 seconds. There are
  no instant live updates.
- Local (name-only) friends can only be deleted in the iPhone app.
- You can't leave a group yet. Its creator can remove you.
- There is no password reset or account deletion yet.
