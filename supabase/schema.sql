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

-- ============ API ACCESS (addition to the plan) ============
-- New Supabase projects no longer expose public tables to the API automatically,
-- so access has to be granted here. Row Level Security above still limits each user to their own rows.
-- Nothing is granted to "anon" (not logged in). If the project grants it access by default, Row Level Security still returns no rows.
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on
  public.categories, public.people, public.expenses, public.incomes, public.investments,
  public.loans, public.loan_payments, public.push_subscriptions
to authenticated, service_role;

grant select on public.loan_balances to authenticated, service_role;

-- These run with elevated rights, so they must not be callable through the API.
revoke execute on function public.seed_default_categories(uuid) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
