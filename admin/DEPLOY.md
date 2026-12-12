# Deploying the admin panel

Live: <https://flash-admin.agent-hub-dev.workers.dev> (the root redirects to
`/login`). Worker `flash-admin`, Cloudflare account `136c1d5e7d67b5f00735d099f1160e6f`,
workers.dev subdomain `agent-hub-dev`. Built with OpenNext, so the deploy is the
same `next build` output, wrapped for Workers.

## Keys

| Where | Variable | Key |
| --- | --- | --- |
| Browser and server | `NEXT_PUBLIC_SUPABASE_URL` | `https://bbufyzatmeuhjmkoqrmc.supabase.co` |
| Browser and server | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the project's **publishable** key (`sb_publishable_...`) |
| Server only | `SUPABASE_SERVICE_ROLE_KEY` | the project's **secret** key (`sb_secret_...`), a Worker secret |

The variable is still called `..._ANON_KEY` because that is the name the code
reads; the value is the publishable key. The legacy anon and service_role keys
are not used and must not come back: the publishable key is inlined into the
server bundle, the secret key is never inlined and only read at runtime in
`lib/supabase/server.js`, and no browser chunk carries either.

## Rebuild and redeploy

```sh
cd admin
npm ci
export NEXT_PUBLIC_SUPABASE_URL="https://bbufyzatmeuhjmkoqrmc.supabase.co"
export NEXT_PUBLIC_SUPABASE_ANON_KEY="<publishable key from the Supabase dashboard>"
npx opennextjs-cloudflare build
CLOUDFLARE_API_TOKEN=<token> CLOUDFLARE_ACCOUNT_ID=136c1d5e7d67b5f00735d099f1160e6f \
  npx wrangler deploy
printf '%s' "<secret key from the Supabase dashboard>" | \
  npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

`wrangler.jsonc` holds the public values only. The secret key is set once per
worker and survives deploys; set it again only when the key rotates.

`open-next.config.ts` asks for no incremental cache: every panel page is dynamic
(it reads the Supabase session cookie), so no R2 or KV bucket is needed.

## Notes

- Supabase Auth `site_url` is still `http://localhost:3000`. Password sign-in
  does not use it; confirmation and recovery links do.
- The panel is a private tool: `next.config.mjs` sends `X-Robots-Tag: noindex`.
