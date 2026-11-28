# MindMate Deployment Checklist

AI calls run in Supabase Edge Functions. No AI key belongs in the frontend or in
any `VITE_` variable: anything with a `VITE_` prefix is published in the browser bundle.

## 1. Database (Supabase SQL Editor, in order)

1. `SUPABASE_SETUP.sql` (first setup only)
2. `FULL_FIX.sql` (the test-account role lines are commented out; keep them that way on production)
3. `supabase/migrations/20261128000000_deployment_readiness.sql`
4. `supabase/migrations/20261128010000_fix_anon_rpc_access.sql`
5. `supabase/migrations/20261128020000_privacy_hardening.sql`

Every migration is safe to run more than once.

## 2. Edge Functions and secrets

Link the project once with `npx supabase link --project-ref <your-project-ref>`, then run
`deploy_ai_chat.bat`. It stores `UNROUTER_API_KEY` as a server secret and deploys
`ai-chat`, `admin-users` and `coping-resources`.

Optional secrets:

| Secret | Purpose |
| --- | --- |
| `AI_MODEL` | Model ID passed to UnRouter (the default in `ai-chat` is older) |
| `TAVILY_API_KEY` | Related-reading search; keyless mode is used without it |

## 3. Frontend (Vercel or Netlify)

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then build with `npm run build`.
`vercel.json` and `public/_redirects` already handle SPA routing.

In Supabase → Authentication → URL Configuration, add the production URL to
**Site URL** and **Redirect URLs**, so email-verification and password-reset links work.

## 4. Before going live

- Revoke any UnRouter key that was ever in a `VITE_` variable or in a public bundle.
- Delete the `@test.com` accounts.
- Set real roles from Super Admin → Manage Accounts.
