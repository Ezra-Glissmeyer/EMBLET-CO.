# Phase 8 test script: keeping the database live and up to date

Two pieces:
- **GitHub Actions** pushes SQL changes to Supabase.
- **A nightly job inside Supabase** adds one simulated business day, so the data never goes stale.

## A. One-time setup (about 5 minutes)
1. **Supabase → Database → Extensions:** search **pg_cron** and turn it on.
2. **Supabase → Connect** (top bar) → **Session pooler**. Copy the URI (`postgresql://postgres.<ref>:[YOUR-PASSWORD]@aws-…pooler.supabase.com:5432/postgres`) and replace `[YOUR-PASSWORD]` with your database password. If you don't know the password, reset it under *Project Settings → Database*.
3. **GitHub → the repo → Settings → Secrets and variables → Actions → New repository secret.** Name: `SUPABASE_DB_URL`. Value: the string from step 2. Don't paste it anywhere else.

## B. First full reset (brings the stale live database up to date)
1. **GitHub → Actions → Database → Run workflow.** Set mode **reset**, type `RESET` in the confirm box, then click **Run workflow**.
2. **Expect:** a green check after about 1–2 minutes. The run summary says "Database rebuilt and demo data re-seeded", "GL out of balance: 0.00" and "Nightly job scheduled: true".
3. In Supabase SQL Editor:
   ```sql
   select jobname, schedule, command, active from cron.job;
   -- emblet-nightly-day | 20 * * * * | select seed.run_daily() | true
   select d, mode, note from seed.sim_log order by d desc limit 3;
   -- today | seed | History built by 04_seed.sql
   select return_window_days, auto_simulate from settings;   -- 30 | true
   ```
4. In the app (manager), open **Settings**. **Expect:** the **Live business simulation** card shows "Last day processed: (today) (seed …)" and a green **Nightly job scheduled** badge. Saving Settings works again.

## C. Automatic deploy on push (keeps data)
1. Make any harmless change to `sql/02_functions.sql`, such as editing a comment, and push it to `main`.
2. **Expect:** *Actions → Database* starts by itself and runs only **"Apply functions and security (keeps data)"**.
3. Check that no data was lost: `select count(*) from sales;` returns the same number before and after.
4. If you change `01_schema.sql` or `04_seed.sql`, the run shows a yellow warning telling you to run **reset** manually. It never wipes data on its own.

## D. The nightly simulated day
1. **The day after the reset**, any time after about 12:20 a.m. Utah time:
   ```sql
   select d, mode, ran_at, note from seed.sim_log order by d desc limit 3;
   -- yesterday | live | …00:20… | 103 receipts, 1 POs received, 2 production runs
   select count(*) from sales where (sale_at at time zone 'America/Denver')::date = current_date - 1;
   ```
   **Expect:** yesterday has new storefront receipts (none on Sunday, when the store is closed), and the Dashboard's 30-day chart has a new bar.
2. **Orders made in the app join in.** Create a pickup order dated tomorrow. The night after that date it gets fulfilled automatically (status **Closed**, with an INV- receipt). A PO you create is received around its expected date, sometimes late or short, depending on the supplier's personality.
3. **No double counting:** in Settings click **Catch up now** twice. **Expect:** "0 day(s) simulated; up to date through (yesterday)" each time.
4. **GL still balances:** `select sum(debit) - sum(credit) from gl_entries;` → `0.00`, and `select count(*) from v_ledger_reconciliation where difference <> 0;` → `0`.

## E. Freezing the data for a demo
1. Settings → untick **Simulate business days automatically** → **Save settings**.
2. Next morning: `select d, mode from seed.sim_log order by d desc limit 1;` → `yesterday | paused`. No new sales were added.
3. Paused days are **skipped, not caught up** when you turn it back on.
4. **Recommended before the demo:** run **reset** the night before, then turn the switch **off** so the scripted story stays exactly as described in the README.
