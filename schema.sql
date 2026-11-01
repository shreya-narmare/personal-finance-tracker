-- ============================================
-- Personal Finance Tracker - Database Schema
-- For use with Supabase (Postgres)
-- ============================================

-- Categories (default set + user-created)
create table categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  color text default '#6366f1',
  icon text default 'tag',
  is_default boolean default false,
  created_at timestamptz default now()
);

-- Accounts (checking, credit card, cash, etc.)
create table accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  type text check (type in ('checking', 'savings', 'credit_card', 'cash', 'other')) default 'checking',
  starting_balance numeric(12,2) default 0,
  created_at timestamptz default now()
);

-- Transactions
create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  account_id uuid references accounts(id) on delete cascade not null,
  category_id uuid references categories(id) on delete set null,
  amount numeric(12,2) not null,          -- negative = expense, positive = income
  merchant text,
  description text,
  date date not null default current_date,
  created_at timestamptz default now()
);

-- Budgets (per category, per month)
create table budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  category_id uuid references categories(id) on delete cascade not null,
  month date not null,  -- store as first day of month, e.g. 2026-08-01
  limit_amount numeric(12,2) not null,
  created_at timestamptz default now(),
  unique (user_id, category_id, month)
);

-- ============================================
-- Row Level Security (each user only sees their own data)
-- ============================================
alter table categories enable row level security;
alter table accounts enable row level security;
alter table transactions enable row level security;
alter table budgets enable row level security;

create policy "Users manage own categories" on categories
  for all using (auth.uid() = user_id or is_default = true)
  with check (auth.uid() = user_id);

create policy "Users manage own accounts" on accounts
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own transactions" on transactions
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own budgets" on budgets
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================
-- Seed default categories (shared across all users)
-- ============================================
insert into categories (name, color, icon, is_default) values
  ('Groceries', '#22c55e', 'shopping-cart', true),
  ('Rent/Mortgage', '#ef4444', 'home', true),
  ('Utilities', '#f59e0b', 'zap', true),
  ('Transportation', '#3b82f6', 'car', true),
  ('Food & Drink', '#ec4899', 'coffee', true),
  ('Entertainment', '#a855f7', 'film', true),
  ('Health', '#14b8a6', 'heart', true),
  ('Shopping', '#f97316', 'shopping-bag', true),
  ('Subscriptions', '#8b5cf6', 'repeat', true),
  ('Income', '#10b981', 'trending-up', true),
  ('Other', '#6b7280', 'more-horizontal', true);
