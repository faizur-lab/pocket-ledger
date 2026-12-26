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
| Linked money | Accounts, DPS, FD returns, loan installments, credit card | Design approved. Phase A done, see below |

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

## Linked money feature (approved 26 December 2026)

Each real money movement is one database row. Balances, totals, counts and due dates are calculated from it by views, so there are no linked copies to keep in sync. Each phase gets the owner's OK before it starts.

| Phase | Build | Migration | Status |
|---|---|---|---|
| A | CSV export, duplicate-save fix, signups off | None | Code done. The owner still has to turn signups off |
| B | Accounts, balances, Move money, daily credit card reminder | `002_accounts.sql` | Next |
| C | Schedules, DPS from salary, Due list, card installments | `003_schedules.sql` | |
| D | FD returns | `004_fd_returns.sql` | |
| E | Loan installments | `005_loan_installments.sql` | |
| F | Full Home dashboard (plan Phase 5) | | |
| G | Push reminders (plan Phases 6 and 7) | | |

Data design:

- New tables: `accounts`, `transfers`, `schedules`, `schedule_skips`. New views: `account_balances`, `investment_balances`, `due_events`.
- `account_id` (optional) is added to `expenses`, `incomes`, `loans`, `loan_payments` and `investments`. Existing entries keep it empty and do not affect balances.
- A confirmed month is an entry with `schedule_id` and `period` (YYYY-MM), unique together. A trigger rejects entries in the wrong table or for a skipped month. Deleting the entry makes the month pending again.
- DPS contribution = a `transfers` row. FD return = an `incomes` row. Loan installment = a `loan_payments` row.
- `categories.system_key` marks Salary, Interest, DPS and FD, so renaming is safe.
- RPC is used only to save a DPS, FD or loan together with its schedule. A trigger on `loan_payments` takes over closing and reopening loans.

Owner's decisions:

- Five accounts: two savings accounts, bKash, Cash and one credit card (one card is assumed). Account chips replace the payment chips. Nagad is dropped from new entries.
- Salary preselects the staff account. Each DPS has at most one FD.
- Events appear on the due date, not earlier. A late payment settles its original month and counts in totals on the actual payment date.
- The DPS end date is fixed. A missed month stays overdue until paid. Skip means it will never be paid.
- Confirming an FD return never completes the DPS transfer. FD returns are recorded after tax.
- Credit card: no interest or fees. A purchase is spending on that day, and paying the card is a transfer. The unpaid amount is reminded daily until paid. A purchase can have installment dates instead, and is then reminded only on those dates.
- Loan installments include interest, stored in a separate column. Principal is debt repaid, and interest is spending. How the lender calculates interest is still to be confirmed before Phase E.
- Returning money from a matured DPS or FD to the bank comes later.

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
- `src/lib/csv.ts` and `src/lib/zip.ts`: Settings → Export all data. One CSV per table that has rows, in a single zip. It stops with an error if any table fails to load.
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

## Change log

- **26 December 2026, Phase A:** added CSV export. Retry now sends the same entry ID, so a save whose reply was lost can't be stored twice. Tested in a browser on a fake database: 2,500 expenses exported, failed table, lost reply, retry, delete and undo. No database change.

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
