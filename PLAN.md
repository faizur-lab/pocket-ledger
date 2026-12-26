# Pocket Ledger — Personal Finance Micro Site
### Full plan + build brief for Claude Code

> **How to use this file:** put it in an empty repo folder as `PLAN.md`, open Claude Code there, and say:
> *"Read PLAN.md and build the app exactly as specified, phase by phase. Stop after each phase and tell me what to verify."*
> Do the **Pre-flight checklist (Section 2)** yourself while Claude Code writes the code. That's how this fits in ~20 minutes.

---

## 1. What we're building

A mobile-first PWA for one person (me) that tracks four things:

| Tracker | What it records |
|---|---|
| **Expenses** (daily) | Amount, category, payment method, note. Date fills itself in from the device's local date |
| **Income** | Amount, source, note, date |
| **Investments** | Name, type, amount invested, current value, start date, maturity date |
| **Loans** | Money **given** (receivable) and **taken** (payable), with partial repayments and status |

It also sends **3 push notifications a day** reminding me to log that day's expenses.

**Hosting:** GitHub Pages (static frontend)
**Database + auth:** Supabase (hosted Postgres + Google OAuth + Row Level Security)
**Scheduled push:** GitHub Actions cron job → Web Push

### Why Supabase rather than "plain" Postgres?
Supabase **is** Postgres. Each project is a full Postgres 15+ database: same SQL, same tables, and you can connect with psql or DBeaver, or dump it with `pg_dump` any time. The difference is what comes with it:

| Need | Plain Postgres (Neon, Railway, VPS) | Supabase |
|---|---|---|
| Browser can read/write data | ❌ Needs your own API server (GitHub Pages can't run one) | ✅ Auto-generated REST API |
| Google login | ❌ Build OAuth flow + sessions yourself | ✅ Toggle on, paste Google keys |
| "Only I can see my data" | ❌ Write it in your API | ✅ Row Level Security in SQL |
| Cost for one person | Free tier + a host for the API | Free tier covers it |

Bottom line: plain Postgres means building a backend, which doesn't fit in 20 minutes. Supabase gives you Postgres without the backend work, and the data is portable if you ever move.

**Design reference:** soft lavender/white background, a purple primary colour (`#6D28D9` → `#8B5CF6` gradient), large rounded cards (radius 20–24px), soft shadows, bold amounts, and a bottom tab bar with icons. It should feel like a clean fintech app.

---

## 2. Pre-flight checklist (do this yourself, in parallel, ~10 min)

These steps need accounts and keys, so Claude Code can't do them.

1. **Supabase**
   - Create a project at supabase.com. Pick the Singapore region (closest to Dhaka).
   - Go to *Project Settings → API* and copy the **Project URL**, the **anon public key** and the **service_role key**.
   - Go to *Authentication → URL Configuration* and set the **Site URL** to `https://<github-username>.github.io/<repo-name>/`. Add the same URL, plus `http://localhost:5173`, to **Redirect URLs**.
   - Leave Email (magic link) enabled as a backup login.
2. **Google OAuth (Gmail login), ~5 min**
   - Open Google Cloud Console (console.cloud.google.com) and create a project, e.g. "Pocket Ledger".
   - Go to *APIs & Services → OAuth consent screen*. Choose **External**, set the app name, and add your Gmail as a **test user**. You can leave it in "Testing" mode because only you use it.
   - Go to *Credentials → Create credentials → OAuth client ID* and pick type **Web application**.
     - **Authorized JavaScript origins:** `https://<github-username>.github.io` and `http://localhost:5173`
     - **Authorized redirect URI:** `https://<your-project-ref>.supabase.co/auth/v1/callback`. Copy this exact URL from Supabase's Google provider page.
   - Copy the **Client ID** and **Client Secret**.
   - In Supabase, go to *Authentication → Providers → Google*, enable it, and paste both values.
3. **Lock it down:** after you've logged in with Google once, go to Supabase *Authentication → Settings* and turn **"Allow new users to sign up" OFF**, so no other Gmail account can create an account.
4. **GitHub repo**
   - Create a **public** repo, e.g. `pocket-ledger`. GitHub Pages on a private repo needs a paid plan. A public repo is safe here because RLS protects the data and only the anon key goes in the frontend.
   - Go to *Settings → Pages* and set Source to **GitHub Actions**.
5. **VAPID keys (for push)**: run `npx web-push generate-vapid-keys` and keep both keys.
6. **GitHub repo secrets** (*Settings → Secrets and variables → Actions*):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_VAPID_PUBLIC_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (used only by the cron job, **never in frontend code**)
   - `VAPID_PRIVATE_KEY`
   - `VAPID_SUBJECT` (e.g. `mailto:you@example.com`)
7. **Local `.env`** for development, with the three `VITE_` values. It must be in `.gitignore`.

---

## 3. Tech stack (fixed, so Claude Code doesn't deliberate)

- **Vite + React + TypeScript**
- **Tailwind CSS** for styling
- **React Router with `HashRouter`**, because GitHub Pages has no SPA fallback
- **@supabase/supabase-js v2**
- **Chart.js + react-chartjs-2** for the donut and bar charts
- **lucide-react** for icons
- A **hand-written service worker** (`public/sw.js`) and `public/manifest.webmanifest`. No PWA plugin, which keeps it simple and makes the push handler explicit.
- **web-push** (Node) in the GitHub Actions reminder script
- No state library. Use React state plus small hooks.

Vite `base` must be `'/<repo-name>/'`. Every asset, manifest, and service worker path must use `import.meta.env.BASE_URL`.

---

## 4. "Automatic date from location": how it works

Phones set their timezone automatically from location, so the device timezone is the right source. It needs no permission prompt and works offline.

```ts
// src/lib/date.ts
export const getTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka';

// 'en-CA' formats as YYYY-MM-DD, which maps directly to a Postgres `date`
export const todayISO = (tz = getTimeZone()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date());
```

- Every add form opens with the date **pre-filled to today in the local timezone**. It stays editable so I can backfill yesterday.
- The timezone is saved on each expense row (`tz` column) and on the push subscription, so reminders fire at the right local time.
- **Optional extra (only if time allows):** a "Use precise location" button that calls `navigator.geolocation` and resolves the timezone with the `tz-lookup` npm package. It isn't required, because device timezone already covers travel.

---

## 5. Database schema (run in Supabase SQL Editor)

Claude Code should save this as `supabase/schema.sql`. I'll paste it into the SQL editor.

```sql
-- ============ CATEGORIES (shared by all 4 trackers, user-editable) ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tracker text not null check (tracker in ('expense','income','investment','loan')),
  name text not null,
  icon text not null default 'circle',      -- lucide icon name
  color text not null default '#7C3AED',
  sort_order int not null default 0,
  archived boolean not null default false,  -- hide without breaking old entries
  created_at timestamptz not null default now(),
  unique (user_id, tracker, name)
);

-- ============ PEOPLE (friends/family you lend to or borrow from) ============
create table public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

-- ============ TRACKERS ============
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  category_id uuid not null references public.categories(id),
  payment_method text not null default 'Cash',
  note text,
  spent_on date not null,
  tz text not null default 'Asia/Dhaka',
  created_at timestamptz not null default now()
);

create table public.incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  category_id uuid not null references public.categories(id),
  note text,
  received_on date not null,
  created_at timestamptz not null default now()
);

create table public.investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,                       -- e.g. "5-yr Paribar Sanchayapatra", "BRAC Bank FDR"
  category_id uuid not null references public.categories(id),
  institution text,                         -- bank / broker / post office
  expected_rate numeric(5,2),               -- % p.a., optional
  amount_invested numeric(12,2) not null check (amount_invested >= 0),
  current_value numeric(12,2),
  invested_on date not null,
  maturity_on date,
  note text,
  created_at timestamptz not null default now()
);

create table public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  direction text not null check (direction in ('given','taken')),
  person_id uuid not null references public.people(id),
  category_id uuid references public.categories(id),   -- purpose: Personal, Emergency, Business…
  principal numeric(12,2) not null check (principal > 0),
  issued_on date not null,
  due_on date,
  status text not null default 'open' check (status in ('open','closed')),
  note text,
  created_at timestamptz not null default now()
);

create table public.loan_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  loan_id uuid not null references public.loans(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  paid_on date not null,
  note text,
  created_at timestamptz not null default now()
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  tz text not null default 'Asia/Dhaka',
  created_at timestamptz not null default now()
);

-- ============ INDEXES ============
create index on public.expenses (user_id, spent_on desc);
create index on public.incomes (user_id, received_on desc);
create index on public.loan_payments (loan_id);

create index on public.categories (user_id, tracker, sort_order);

-- ============ VIEW: loan balances (with friendly label) ============
create view public.loan_balances with (security_invoker = true) as
select l.*,
       pe.name                                   as person_name,
       case l.direction when 'given' then 'Loan given to ' || pe.name
                        else 'Loan taken from ' || pe.name end as label,
       coalesce(sum(p.amount), 0)                as repaid,
       l.principal - coalesce(sum(p.amount), 0)  as outstanding
from public.loans l
join public.people pe on pe.id = l.person_id
left join public.loan_payments p on p.loan_id = l.id
group by l.id, pe.name;

-- ============ ROW LEVEL SECURITY ============
do $$
declare t text;
begin
  foreach t in array array['categories','people','expenses','incomes','investments','loans','loan_payments','push_subscriptions']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy "own rows" on public.%I
                     for all using (user_id = auth.uid()) with check (user_id = auth.uid())$p$, t);
  end loop;
end $$;

-- ============ DEFAULT CATEGORIES (auto-seeded on first login) ============
create or replace function public.seed_default_categories(uid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.categories (user_id, tracker, name, icon, color, sort_order)
  select uid, t.tracker, t.name, t.icon, t.color, t.ord
  from (values
    -- EXPENSE
    ('expense','Food & Dining','utensils','#F97316',1),
    ('expense','Groceries & Bazar','shopping-basket','#84CC16',2),
    ('expense','Commute (Rickshaw/CNG/Bus)','bus','#0EA5E9',3),
    ('expense','Ride-share (Uber/Pathao)','car','#06B6D4',4),
    ('expense','Fuel','fuel','#64748B',5),
    ('expense','Rent','home','#8B5CF6',6),
    ('expense','Utilities (Electricity/Gas/Water)','zap','#EAB308',7),
    ('expense','Internet & Mobile Recharge','wifi','#3B82F6',8),
    ('expense','Shopping','shopping-bag','#EC4899',9),
    ('expense','Health & Medicine','heart-pulse','#EF4444',10),
    ('expense','Education','graduation-cap','#6366F1',11),
    ('expense','Family Support','users','#14B8A6',12),
    ('expense','Entertainment & Eating Out','popcorn','#F43F5E',13),
    ('expense','Subscriptions','repeat','#A855F7',14),
    ('expense','Charity & Gifts','gift','#10B981',15),
    ('expense','bKash / Bank Fees','landmark','#78716C',16),
    ('expense','Travel','plane','#0284C7',17),
    ('expense','Personal Care','sparkles','#D946EF',18),
    ('expense','Other','circle','#94A3B8',99),
    -- INCOME
    ('income','Salary','briefcase','#16A34A',1),
    ('income','Festival Bonus','party-popper','#22C55E',2),
    ('income','Freelance','laptop','#0EA5E9',3),
    ('income','Side Business','store','#F59E0B',4),
    ('income','Investment Profit / Interest','trending-up','#8B5CF6',5),
    ('income','Rental Income','building','#6366F1',6),
    ('income','Gift','gift','#EC4899',7),
    ('income','Refund / Cashback','rotate-ccw','#14B8A6',8),
    ('income','Other','circle','#94A3B8',99),
    -- INVESTMENT
    ('investment','Sanchayapatra','scroll-text','#7C3AED',1),
    ('investment','FDR / Fixed Deposit','landmark','#2563EB',2),
    ('investment','DPS','piggy-bank','#EC4899',3),
    ('investment','Stocks (DSE/CSE)','candlestick-chart','#16A34A',4),
    ('investment','Mutual Fund','pie-chart','#0EA5E9',5),
    ('investment','Gold','gem','#EAB308',6),
    ('investment','Provident Fund','shield','#64748B',7),
    ('investment','Land / Real Estate','map','#A16207',8),
    ('investment','Crypto','bitcoin','#F97316',9),
    ('investment','Business Stake','handshake','#14B8A6',10),
    ('investment','Other','circle','#94A3B8',99),
    -- LOAN (purpose)
    ('loan','Personal','user','#7C3AED',1),
    ('loan','Emergency','siren','#EF4444',2),
    ('loan','Family','users','#14B8A6',3),
    ('loan','Business','briefcase','#F59E0B',4),
    ('loan','Medical','heart-pulse','#E11D48',5),
    ('loan','Education','graduation-cap','#6366F1',6),
    ('loan','Other','circle','#94A3B8',99)
  ) as t(tracker, name, icon, color, ord)
  on conflict (user_id, tracker, name) do nothing;
end $$;

-- Seed automatically when a user is created (first Google login)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.seed_default_categories(new.id);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

> If you already logged in before running this SQL, seed manually: `select public.seed_default_categories('<your-user-id>');` (find the ID under *Authentication → Users*).

---

## 6. App structure and screens

```
src/
  main.tsx, App.tsx            # HashRouter, auth gate, bottom nav
  lib/supabase.ts              # client from VITE_ env vars
  lib/date.ts                  # timezone + today helpers (Section 4)
  lib/money.ts                 # formatBDT()
  lib/push.ts                  # register SW, subscribe, save subscription
  lib/constants.ts             # payment methods only (categories live in the DB)
  hooks/useTable.ts            # generic fetch/insert/update/delete per table
  hooks/useCategories.ts       # categories for a tracker, cached in context
  hooks/usePeople.ts           # people list for loans
  components/                  # Card, AmountInput, Sheet (bottom sheet), FAB, BottomNav, EmptyState,
                               # CategoryChips, CategoryIcon (renders lucide icon by name), PersonPicker
  pages/
    Login.tsx  Home.tsx  Expenses.tsx  Income.tsx  Investments.tsx  Loans.tsx
    Settings.tsx  ManageCategories.tsx  People.tsx
public/
  sw.js  manifest.webmanifest  icons/icon-192.png  icons/icon-512.png
scripts/send-reminders.mjs
supabase/schema.sql
.github/workflows/deploy.yml
.github/workflows/reminders.yml
```

### Bottom nav (5 tabs)
**Home · Expenses · Income · Invest · Loans.** Settings sits behind the avatar/gear icon on Home.

### Screens

**Login**
- Big **"Continue with Google"** button (white, Google "G" logo) calling:
  ```ts
  supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + import.meta.env.BASE_URL }
  })
  ```
- A small "Use email link instead" fallback that reveals the magic-link field
- Configure the Supabase client with `flowType: 'pkce'` and `detectSessionInUrl: true` so the OAuth return works with `HashRouter`. Make sure the router doesn't swallow the `?code=` parameter on return; handle the session in `App.tsx` before routing.
- Session persists, so the app stays logged in on the phone (Supabase default)

**Home (dashboard)**
- Greeting plus today's date, formatted in the local timezone
- Hero card (purple gradient): **Spent today**, plus the month's spend vs income
- 2×2 stat grid: Month income · Month expenses · Net savings (with savings %) · Total invested (current value)
- Loans strip: **To receive** (sum of outstanding given) and **To pay** (sum of outstanding taken)
- Donut chart of this month's spend by category
- Bar chart of the last 7 days of spending
- Last 5 transactions (expense and income mixed, colour-coded)
- A floating **"+" FAB** that opens the quick-add expense sheet. It must appear on every screen and be one tap away.

**Expenses**
- Date strip at the top (today highlighted, swipe for previous days) and the day's total
- The selected day's list, grouped and showing category icons
- Tap a row to edit; swipe or use a long-press menu to delete
- Month filter with the month total

**Quick-add expense sheet** (the most-used screen, so optimise it)
- Large numeric amount input, auto-focused, `inputmode="decimal"`
- Category chips loaded from the `categories` table (tracker = 'expense'), each with its icon and colour. Show the **6 most-used first** (by count of my entries in the last 30 days), plus a "More" chip that expands to all of them, and a "+ New" chip that creates a category inline.
- Payment chips: Cash · bKash · Nagad · Card · Bank
- Optional note
- Date pre-filled to today (editable)
- "Save" plus a "Save & add another" option
- **Target: logging an expense takes 3 taps plus typing the amount**

**Income**: list by month with a total and a breakdown by category. The add sheet has amount, category chips from the DB (Salary, Festival Bonus, Freelance…), note and date.

**Investments**
- Total invested vs total current value, with gain/loss in amount and %
- Allocation donut by category (Sanchayapatra vs FDR vs DPS vs Stocks…)
- Cards per investment showing category badge, name, institution, invested, current value, expected rate and a maturity countdown ("Matures in 3 mo")
- Add sheet: category chips from the DB, name, institution, amount, rate, start date and maturity date
- A quick "Update value" action on each card

**Loans**
- Segmented control: **Given | Taken**
- Summary: total outstanding for the selected side
- **"By person" view:** one row per friend with the net position, e.g. *Rafi: owes you ৳12,000* or *You owe Tanvir ৳5,000*. Tap a row to see all loans with that person.
- Cards titled with the auto label from the view, e.g. **"Loan given to Rafi"** or **"Loan taken from Abbu"**, showing a purpose badge (Personal / Emergency / Business…), principal, repaid, an outstanding progress bar, due date, and an overdue badge (red) if past due and still open
- Add sheet: Given/Taken toggle → **PersonPicker** (search existing people or type a new name, which creates the person inline) → amount → purpose chips → issued date and optional due date
- Card actions: **Add repayment** (inserts a `loan_payments` row) and **Mark closed**
- Auto-close when outstanding reaches 0 or less
- Reads from the `loan_balances` view

**Settings**
- **Enable daily reminders** button: requests notification permission, subscribes, and saves to `push_subscriptions`
- A "Send test notification" button that triggers a local `registration.showNotification`, to verify the setup
- Shows the detected timezone
- **Manage categories**: tabs for Expense · Income · Investment · Loan. For each one you can add, rename, change the icon (a small grid of about 30 lucide icons) and colour (8 swatches), drag to reorder, or archive. Archive instead of delete when a category already has entries, so history stays intact.
- **People**: list, add, rename and delete friends/family used in loans. A person can't be deleted while they have open loans.
- Export all data as CSV (one file per table, with category and person names joined in)
- Signed-in Google account shown with avatar; sign out

### UI rules
- Mobile-first, designed at 375px wide; on desktop, centre it in a max-w-md column
- Background `#F5F3FF`, cards white, primary `#7C3AED`, expense amounts in red `#DC2626`, income amounts in green `#16A34A`
- Tap targets at least 44px; amounts big and bold; Inter or the system font
- Currency formatting: `new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'BDT', maximumFractionDigits: 0 })`, which gives ৳1,25,000 lakh-style grouping
- Every list has an empty state with a one-line prompt and an add button
- Optimistic UI on insert; toast on success or error
- Respect `env(safe-area-inset-bottom)` for the bottom nav on iPhone

---

## 7. Push notifications: full design

### Reality check
- **Android (Chrome):** works in the browser, and better once installed.
- **iPhone (iOS 16.4+):** works **only after "Add to Home Screen"**, and the permission prompt has to come from a button tap inside the installed app. The Settings screen should show an iOS hint: *"Tap Share → Add to Home Screen, then open from the icon and enable reminders."*
- GitHub Pages can't run scheduled code, so a **GitHub Actions cron job** sends the pushes.

### Schedule (Asia/Dhaka, UTC+6)
| Local time | UTC cron | Message logic |
|---|---|---|
| 2:00 PM | `0 8 * * *` | "Lunch logged? Add today's expenses so far." |
| 7:00 PM | `0 13 * * *` | "Evening check-in: anything spent since lunch?" |
| 10:30 PM | `30 16 * * *` | Smart: if **no expenses today**, send "You haven't logged anything today — 30 seconds to close the day." Otherwise send "Today: ৳X logged. Anything missing?" |

Put these times in one config object at the top of the script so they're easy to change. GitHub cron can run 5–15 minutes late, which is fine for reminders.

### Frontend: `src/lib/push.ts`
1. Register `${BASE_URL}sw.js` with scope `BASE_URL`
2. `Notification.requestPermission()` (only from a click handler)
3. `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VITE_VAPID_PUBLIC_KEY) })`
4. Upsert `{ endpoint, p256dh, auth, tz: getTimeZone() }` into `push_subscriptions` (on conflict: endpoint)

### Service worker: `public/sw.js`
- `push` event: parse the JSON `{ title, body, url }` and call `self.registration.showNotification(title, { body, icon, badge, tag: 'expense-reminder', renotify: true, data: { url } })`
- `notificationclick`: focus an open client or open `url`, which should deep-link to the quick-add sheet (`#/expenses?add=1`)
- Minimal app-shell caching so the installed app opens instantly. Use network-first for everything else, and never cache Supabase API calls.

### Sender: `scripts/send-reminders.mjs`
- Uses `@supabase/supabase-js` with the **service role key** (bypasses RLS; the key lives only in GitHub Secrets)
- Reads all `push_subscriptions`
- For the 10:30 PM slot, sums today's expenses per user, with "today" computed in the subscription's `tz`
- Sends with `web-push` using the VAPID keys
- **Deletes subscriptions that return 404 or 410** (expired)
- Takes a `--slot=afternoon|evening|night` argument to choose the message

### Workflow: `.github/workflows/reminders.yml`
```yaml
name: Expense reminders
on:
  schedule:
    - cron: '0 8 * * *'    # 2:00 PM Dhaka
    - cron: '0 13 * * *'   # 7:00 PM Dhaka
    - cron: '30 16 * * *'  # 10:30 PM Dhaka
  workflow_dispatch:
    inputs:
      slot: { description: 'afternoon | evening | night', default: 'evening' }
jobs:
  send:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: node scripts/send-reminders.mjs --slot="${{ inputs.slot || '' }}" --cron="${{ github.event.schedule }}"
        env:
          SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
          SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}
          VAPID_PUBLIC_KEY: ${{ secrets.VITE_VAPID_PUBLIC_KEY }}
          VAPID_PRIVATE_KEY: ${{ secrets.VAPID_PRIVATE_KEY }}
          VAPID_SUBJECT: ${{ secrets.VAPID_SUBJECT }}
```
The script maps the `--cron` string to a slot when it's triggered by the schedule.

> ⚠️ **Known gotcha:** GitHub disables scheduled workflows in public repos after **60 days with no commits**. Fixes: push any small commit every month or so, or re-enable the workflow from the Actions tab if it ever stops. A more permanent alternative is moving the sender to a Supabase Edge Function triggered by `pg_cron` (v2 idea, not needed now).

---

## 8. Deployment: `.github/workflows/deploy.yml`
- Trigger: push to `main` plus `workflow_dispatch`
- Steps: checkout → Node 20 → `npm ci` → `npm run build` with the three `VITE_` secrets as env → `actions/upload-pages-artifact` (path `dist`) → `actions/deploy-pages`
- Permissions: `pages: write`, `id-token: write`
- Copy `dist/index.html` to `dist/404.html` as a safety net

---

## 9. Build phases for Claude Code (≈20 min)

Stop after each phase and print what to verify.

| # | Phase | Time | Done when |
|---|---|---|---|
| 1 | Scaffold Vite React TS + Tailwind + router + base path + supabase client + `.env.example` + `schema.sql` | 3 min | `npm run dev` shows the login screen |
| 2 | Google OAuth + magic-link fallback + layout + bottom nav + FAB + date/money helpers | 3 min | "Continue with Google" logs in and returns to the app; tabs switch; default categories exist in the DB |
| 3 | `useCategories` + CategoryChips + Expenses page + quick-add sheet + generic `useTable` hook | 4 min | Add, edit, and delete an expense with a category; it shows under today |
| 4 | Income, Investments, Loans (people + PersonPicker + repayments + `loan_balances` view) + Manage Categories + People screens | 5 min | All CRUD works; "Loan given to Rafi" label shows; outstanding updates; a new category appears in chips |
| 5 | Home dashboard + charts | 2 min | Totals match the data |
| 6 | PWA: manifest, icons (simple purple ৳ logo, generated as PNG), `sw.js`, push subscribe in Settings, test notification | 2 min | Installable; test notification appears |
| 7 | `send-reminders.mjs` + `reminders.yml` + `deploy.yml` + README with setup steps | 2 min | Pushed to GitHub; Pages live; manual "Run workflow" delivers a push to the phone |

---

## 10. Acceptance checklist

- [ ] Works and looks right on a 375px phone screen; no horizontal scroll
- [ ] "Continue with Google" works on desktop and on the installed phone app
- [ ] A second Gmail account can't sign up (signups off)
- [ ] All 4 trackers use categories from the DB; defaults seeded on first login
- [ ] Categories can be added, renamed, re-iconed, reordered and archived; archived ones vanish from chips but old entries keep their label
- [ ] Loans show as "Loan given to {Name}" / "Loan taken from {Name}"; per-person net balance is correct
- [ ] New expense defaults to today's local date with no manual input
- [ ] Logging an expense: FAB → amount → category → Save
- [ ] All 4 trackers support create, edit, delete
- [ ] Loans: partial repayments reduce outstanding; overdue badge shows; auto-closes at zero
- [ ] Dashboard totals are correct for the current month
- [ ] Data visible only when logged in; a second account sees nothing (RLS)
- [ ] Service role key appears **nowhere** in `src/` or the built `dist/`
- [ ] App installs to the home screen (Android + iOS)
- [ ] Manual workflow run delivers a notification; tapping it opens quick-add
- [ ] Scheduled runs fire 3× a day
- [ ] CSV export downloads every table

---

## 11. Rules for Claude Code

1. Follow this stack and schema exactly. Don't introduce other libraries or a backend server.
2. Never put `SUPABASE_SERVICE_ROLE_KEY` or `VAPID_PRIVATE_KEY` in frontend code or commit them.
3. All paths must respect the Vite `base` (GitHub Pages subpath). Test `npm run build && npm run preview`.
4. Keep components small and readable. Prioritise working features over polish, then polish.
5. When a step needs something from me (keys, SQL run, Supabase setting, Google Cloud setting), stop and tell me exactly what to do.
6. Finish with a `README.md` covering setup, env vars, how to run locally, how to deploy, and how to change reminder times.
7. Never hardcode category lists in the frontend. Always read them from the `categories` table.

---

## 12. Later ideas (not for v1)
- Monthly budget per category, with a warning when near the limit
- Recurring expenses (rent, internet) auto-added on a set day
- Loan due-date reminders through the same push pipeline
- Move the reminder sender to Supabase Edge Function + `pg_cron`, which avoids the 60-day GitHub limit
- Bangla language toggle
