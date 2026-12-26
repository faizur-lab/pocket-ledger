# Pocket Ledger: progress and handover

Last updated: 26 December 2026. `PLAN.md` is the full spec. This file records what is done, what differs from the plan, and what comes next.

**To resume:** read this file, then `PLAN.md`. Check `git status` and the "Next steps" section before changing anything.

This repo is public. Never write keys, email addresses or financial data in this file.

## Status

| Phase | What | Status |
|---|---|---|
| 0 | Computer check, GitHub CLI installed and logged in | Done |
| 1 | Scaffold, Supabase client, `supabase/schema.sql` | Done |
| 2 | Google login, email-link fallback, layout, bottom nav, + button | Done |
| 3 | Expenses and quick-add sheet | Done |
| 4 | Income, Investments, Loans, People, Manage Categories | Done |
| 5 | Home dashboard and charts | **Not started.** Home shows a temporary "You are logged in" card |
| 6 | PWA: manifest, icons, `sw.js`, reminder and test buttons in Settings | **Not started** |
| 7 | `send-reminders.mjs`, `reminders.yml`, README | **Not started.** Only `deploy.yml` is done |
| Extra | UI/UX changes requested by the owner | Not started, details to be discussed |

Also missing from Settings: CSV export (plan section 6).

## Live setup

- Site: https://faizur-lab.github.io/pocket-ledger/
- Repo: https://github.com/faizur-lab/pocket-ledger (public). Every push to `main` deploys, in about 30 seconds.
- Supabase project ref: `qanxpxurexrkylnzlkgi`. The schema has been run: 8 tables and the `loan_balances` view. **Do not run `schema.sql` again.**
- Google OAuth is in Testing mode, with the owner as test user. Localhost and the live address are both set up in Google and Supabase.
- GitHub secrets set: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- GitHub secrets still needed for reminders: `VITE_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `SUPABASE_SERVICE_ROLE_KEY`.
- Local `.env` has the Supabase URL and publishable key. The VAPID public key is still empty.
- Commits in this repo use GitHub's noreply email address.

## Next steps

1. **Owner:** log in on the live site and confirm it works.
2. **Owner:** in Supabase, go to Authentication → Sign In / Providers, turn off "Allow new users to sign up" and save. It was still **on** when this file was written. Keep the Google and Email providers on.
3. **Decide the order:** push notifications (Phases 6–7), Home dashboard (Phase 5), or UI/UX changes.
4. After Phase 7: add the four secrets, install the app on the phone, enable reminders, and run the reminder workflow manually.
5. Go through the acceptance checklist in `PLAN.md` section 10.

## Differences from the plan

- **Table permissions:** `schema.sql` has extra grants at the end, because new Supabase projects may not expose tables to the API automatically. It also blocks API calls to the two internal functions.
- **API key:** `VITE_SUPABASE_ANON_KEY` holds the newer publishable key (`sb_publishable_...`), because Supabase is retiring the anon key. For reminders, use a secret key (`sb_secret_...`) as `SUPABASE_SERVICE_ROLE_KEY`.
- **Node 22 in workflows**, not 20, because `@supabase/supabase-js` requires it. `reminders.yml` needs Node 22 too.
- **Newer GitHub Action versions** than the plan shows. See `deploy.yml`.

## How the code works

- `src/hooks/useTable.ts`: all reads and writes. Changes show on screen first and are undone if the database refuses. Every mounted list stays in step.
- `src/hooks/useCrud.ts`: the same writes, with toasts, Retry and Undo.
- `src/hooks/useCategories.tsx`: loads categories once for the whole app.
- `src/hooks/useLoans.ts`: loan balances, net per person, and the automatic close and reopen rule.
- `src/lib/auth.tsx`: waits for the login result before the router starts, so the router can't swallow the `?code=` in the address.
- `src/components/Layout.tsx`: `?add=1` on any page opens the quick-add sheet. Reminders should open `#/expenses?add=1`.
- `src/components/Donut.tsx`: reusable donut chart. Phase 5 can use it for spending by category.

Behaviour worth knowing:

- Deleting a category that has entries archives it instead.
- Deleting a loan asks first, because its repayments go too and can't be restored.
- A person can't be deleted while any loan, open or closed, points to them.
- Amounts are stored with 2 decimals but shown without them.

## What was tested

- **Automated, on a fake database at 375px wide:** 59 checks on Phases 3 and 4, all passing. They cover adding, editing, deleting, undo, retry after a failed save, loan balances, automatic closing, archiving, drag to reorder, and horizontal overflow.
- **Real database, logged out:** writes to all 8 tables were refused by Row Level Security.
- **By the owner, on localhost:** confirmed Google login and Phases 3 and 4 as working.
- **Live site:** the page loads, is connected to Supabase, sends login to Google, and contains no secret keys.

Not tested yet: login on the live site, use on a real phone, a second account seeing no data, and anything in Phases 5–7.

The test scripts are not in this repo. They were temporary files and may be gone, so rewrite them if needed.

## Problems already solved

- **"does not provide an export named default" in development:** Vite cached a file while it was empty. Save the file again.
- **Effects that call `scrollIntoView`:** wrap the call in braces. Newer browsers return a promise from it, which crashes React.
- **Dragging:** don't move the dragged element in the page. `ManageCategories.tsx` changes only the visual order.
- **Vite says another dev process is running:** one is already open, probably in the owner's own terminal. Use http://localhost:5173/pocket-ledger/ instead of starting another.

## Working agreement with the owner

- The owner is new to Supabase, Google OAuth and GitHub Pages. Give one step at a time: exact links, numbered clicks, what success looks like, and common mistakes.
- Stop after each phase and wait for "done".
- Use Git Bash commands, not PowerShell or CMD.
- Never ask for the Supabase secret key, VAPID private key or Google client secret in chat. The owner enters them with `gh secret set NAME` in a separate window.
- Ask before installing tools, creating anything on GitHub, or publishing something new.
- Before every push, check that `.env` is ignored and that no secret keys are in the code or `dist/`.

## Commands

```bash
cd "/d/Personal Finance App"
npm run dev        # http://localhost:5173/pocket-ledger/
npm run build      # type check and production build
gh run list        # deploy status
```
