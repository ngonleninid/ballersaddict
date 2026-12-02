# Deployment

The site is a static export served by Cloudflare at <https://ballersaddict.com>,
built from `ngonleninid/ballersaddict` by Workers Builds.

`next build` writes plain HTML/CSS/JS to `out/` (`output: "export"` in
`next.config.ts`). There is no server, so these are off or unavailable:
`cacheComponents` and `partialPrefetching` (PPR can't export), the default image
loader (CMS photos go through `lib/image-loader.ts` to Directus instead), route
handlers that read the request, redirects/rewrites/headers in
`next.config.ts`, and server actions. Response headers go in `public/_headers`
instead.

## How it deploys

The repo is connected to a Cloudflare Worker (Workers & Pages → the Worker →
Settings → Build). Every push to `main` deploys; other branches get preview
URLs. The deploy command `npx wrangler deploy` reads `wrangler.jsonc`, which
makes it an assets-only Worker:

- `build.command` runs `npm run build`, whose `prebuild` pulls the published
  content from Directus without a token (see [cms.md](cms.md)).
- `assets.directory` uploads `out/`, with `404.html` for unknown paths. No
  Worker code runs.

Keep `wrangler.jsonc`: without it, `wrangler deploy` auto-configures the
project for OpenNext (a server build), which fails against the static export.
In the build settings, leave **Build command** empty (the deploy command
already builds; setting both builds twice). Workers Builds overrides `name`
with the dashboard's Worker name.

A Directus outage or a content problem the pull reports fails the build, and
the last deploy stays up. CI (`.github/workflows/ci.yml`) lints and builds
pushes to `main` and pull requests.

Other files that exist for the deploy:

- `public/_headers`: security headers, immutable caching for `/_next/static/*`,
  and `noindex` on the `workers.dev` and preview URLs.
- `public/robots.txt`, `public/sitemap.xml`: hand-written with
  `https://ballersaddict.com` URLs. Update the sitemap when a route is added
  (`robots.ts`/`sitemap.ts` fail to build under export without `force-static`).

## Publishing CMS changes

Editing content in Directus doesn't start a build by itself. Retry the latest
build in the Worker's build history, push to `main`, or call a Deploy Hook
(Settings → Build → Deploy Hooks), which builds `main` on a POST:

```bash
curl -X POST "https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/<id>"
```

## Custom domain

Add `ballersaddict.com` (and `www`) under the Worker's Settings → Domains &
Routes → Custom domains. The zone is on Cloudflare, so Cloudflare creates the
DNS records; the Vercel records at the apex and `www` have to go first.
