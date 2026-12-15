# Supabase

The database schema, security rules, default categories and demo data for MDR.

## Set up a project

1. Create a project on [supabase.com](https://supabase.com/dashboard). Keep
   **Enable Data API** on. The migrations grant table access themselves, so
   automatic grants can stay off.
2. Copy `.env.example` to `.env.local` and fill in the project URL and the
   publishable key (`sb_publishable_...`). Never use the secret or
   `service_role` key.
3. Apply the schema with one of the two options below. Use the same option for
   later changes.

### Option A: Supabase CLI

Run these from the project folder, with version 3 of the CLI. The project ref
is the first part of the project URL. `login` opens the browser, and `link` and
`db push` may ask for the database password.

Database commands target a local stack unless they end in `--remote`. Before
changing the hosted project, `db push` asks for confirmation; answer `y`.

```powershell
npx supabase login
```

```powershell
npx supabase link --project-ref <project-ref>
```

```powershell
npx supabase db push --include-seed --remote
```

`supabase/config.jsonc` is committed, so `supabase init` isn't needed. Later
migrations need only `db push`.

### Option B: SQL editor

In the dashboard's **SQL Editor**, run each file in `supabase/migrations/` once,
in number order, then run `supabase/seed.sql`. The CLI does not know about
migrations applied this way, so a later `db push` would try to run them again.

## Check the result

Run this in the SQL editor. It should return 16 rows (15 names, with "Other"
once per type).

```sql
select type, name, color from public.categories order by type, sort_order;
```

## Sign-in settings

All of these are in the project's dashboard.

1. **Authentication → Sign In / Providers → Email:** keep **Confirm email** on
   and set the minimum password length to 8. Leaked password protection needs a
   paid plan.
2. **Authentication → URL Configuration:** set **Site URL** to the deployed
   address, and add these **Redirect URLs**:
   - `http://localhost:5173/**`
   - `https://<your-vercel-domain>/**`
3. Supabase's built-in email sender is for testing: it allows only a few emails
   an hour and only to members of your organization. Set up your own SMTP server
   under **Authentication → Emails** before other people sign up.

### Google

1. In the [Google Cloud Console](https://console.cloud.google.com/), create a
   project, then set up the **OAuth consent screen** (External, with the
   `email`, `profile` and `openid` scopes). Publish it, or add yourself as a
   test user.
2. Under **Credentials**, create an **OAuth client ID** of type **Web
   application**. Add `http://localhost:5173` and the deployed address as
   **Authorized JavaScript origins**. As the **Authorized redirect URI**, paste
   the callback URL shown in Supabase under **Authentication → Sign In /
   Providers → Google**.
3. Paste the client ID and client secret into that same Supabase page and turn
   Google on. The secret goes nowhere else.

An account created with email and later used with Google on the same address
becomes one account: Supabase links them once the email is confirmed.

## Demo account

"Try the demo" signs everyone into one shared account that can't change
anything (migration `0010`).

1. Apply the migrations, including `0010`.
2. Under **Authentication → Users → Add user**, create `demo@mdr.example` with
   a new password used nowhere else, and select **Auto Confirm User**.
3. Run `supabase/demo.sql` in the **SQL Editor**. It marks the account as the
   demo and adds sample transactions and bills. Run it again whenever the dates
   look old. For another address, change `demo_email` at the top.
4. Set `VITE_DEMO_EMAIL` and `VITE_DEMO_PASSWORD` in `.env.local` and in
   Vercel. Anyone can read these in the built app, which is why the account is
   read-only.

Keep two sign-in features off, because the database rules can't cover them:
**manual identity linking** (under **Authentication → Sign In / Providers**) and
**TOTP enrollment** (under **Authentication → Multi-Factor**). The app uses
neither, and a visitor could use them to add their own sign-in to the demo.

The database also refuses changes to the demo's password, email and metadata.
To change them yourself, remove the mark, make the change, then run `demo.sql`
again:

```sql
update auth.users
set raw_app_meta_data = raw_app_meta_data - 'demo'
where email = 'demo@mdr.example';
```

## Deploy

In Vercel, under **Settings → Environment Variables**, add `VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY` (the publishable key), `VITE_DEMO_EMAIL` and
`VITE_DEMO_PASSWORD`, then redeploy.

## Mock mode

To try the app without a database:

```powershell
npm run dev:mock
```

It starts a fake backend (`scripts/mock-supabase.mjs`) and the app together.
`.env.mock` points the app at it, over whatever `.env.local` says, and holds
only made-up values. `npm run dev` still uses your real project.

Sign in with any email and password; `wrong-password` fails, and "Try the demo"
behaves as the read-only demo. It sends no email, has no Google sign-in, forgets
changes when it stops, and doesn't run the database's rules. Extend it when the
app starts using something new, such as bills.

## Database types

`src/types/database.ts` is hand-written to match the migrations. After linking
the project (Option A), replace it with generated types:

```powershell
npm run db:types
```

## Change the schema

Add a new numbered file in `supabase/migrations/`. Don't edit a file that has
already been applied.

## Keep-alive

Free projects pause when the database sees too little activity over a week.
`.github/workflows/keepalive.yml` queries it daily. Add two repository secrets
under **Settings → Secrets and variables → Actions**:

| Secret              | Value               |
| ------------------- | ------------------- |
| `SUPABASE_URL`      | The project URL     |
| `SUPABASE_ANON_KEY` | The publishable key |

The schedule runs only from the default branch. To test it, open **Actions →
Keep Supabase awake → Run workflow**. GitHub turns scheduled workflows off in a
public repository after 60 days without repository activity.

## Backups

The Free plan has no point-in-time recovery. Once a month, save a dump outside
the repository (the command needs Docker):

```powershell
npx supabase db dump -f ..\mdr-backup.sql --remote
```

This saves the schema. Add `--data-only` and a second file name for the rows.
