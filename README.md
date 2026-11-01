# Personal Finance Tracker

A finance tracker that logs transactions, auto-suggests spending categories, and visualizes where your money goes.

## Stack
- **Next.js** — frontend + API routes
- **Supabase** — Postgres database + authentication
- **Recharts** — spending charts
- **PapaParse** — CSV import (to be wired up)

## Setup

1. **Create a Supabase project** at https://supabase.com

2. **Run the schema**: In the Supabase dashboard, go to SQL Editor, paste the contents of `schema.sql`, and run it. This creates all tables, row-level security policies, and seeds default categories.

3. **Set up environment variables**:
   ```
   cp .env.local.example .env.local
   ```
   Fill in your Supabase URL and anon key (found in Project Settings > API).

4. **Install dependencies**:
   ```
   npm install
   ```

5. **Run locally**:
   ```
   npm run dev
   ```
   Visit http://localhost:3000/dashboard and http://localhost:3000/add-transaction

## Project structure

```
finance-tracker/
├── lib/
│   ├── supabaseClient.js   # Supabase connection
│   └── categorize.js       # keyword-based + optional AI categorization
├── pages/
│   ├── dashboard.js        # spending chart + transaction list
│   ├── add-transaction.js  # form to log a new transaction
│   └── api/
│       └── categorize-ai.js  # optional: Claude API categorization
├── schema.sql              # database schema (run this in Supabase)
└── .env.local.example
```

## What's built so far (MVP core)
- Database schema with accounts, transactions, categories, budgets
- Row-level security so each user only sees their own data
- Add transaction form with keyword-based auto-categorization
- Dashboard with pie chart of spending by category + transaction table

## Next steps to build
1. **Auth pages** (sign up / login) — use Supabase Auth UI or build custom forms
2. **CSV import** — use PapaParse to bulk-upload bank statement exports
3. **Budgets page** — set monthly limits per category, show progress bars
4. **Account management** — add/edit accounts (checking, credit card, etc.)
5. **Wire up the AI categorization route** — currently stubbed in `api/categorize-ai.js`, needs an `ANTHROPIC_API_KEY`

## Deployment
Push to GitHub, then import the repo on [Vercel](https://vercel.com) — it auto-detects Next.js. Add your environment variables in the Vercel project settings before deploying.
