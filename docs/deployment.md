# Deployment

The site is a static export, hosted on GitHub Pages at <https://ballersaddict.com>
from `ngonleninid/ballersaddict`.

`next build` writes plain HTML/CSS/JS to `out/` (`output: "export"` in
`next.config.ts`). There is no server, so these are off or unavailable:
`cacheComponents` and `partialPrefetching` (PPR can't export), the default image
loader (`images.unoptimized` is set; the artwork is already WebP), route handlers
that read the request, redirects/rewrites/headers in `next.config.ts`, and server
actions. GitHub Pages doesn't read `_headers` or `_redirects`, so response headers
and redirects can't be set from the repo.

## How it deploys

`.github/workflows/pages.yml` runs on every push to `main` (or by hand from the
Actions page): `npm ci`, `npm run build`, then publishes `out/` with
`actions/deploy-pages`. CI (`ci.yml`) also lints and builds pull requests.
Pages is set to the **GitHub Actions** source, not a branch.

Every build pulls the published content from Directus first (`prebuild`; see
[cms.md](cms.md)), without a token. Editing content in Directus doesn't start a
build: run **Deploy to GitHub Pages** by hand (or push) to publish it. A
Directus outage or a content problem the pull reports fails the build, and the
last deploy stays up.

`public/.nojekyll` keeps GitHub from treating `_next/` as a Jekyll-ignored folder.
`public/robots.txt` and `public/sitemap.xml` are hand-written with
`https://ballersaddict.com` URLs; update the sitemap when a route is added
(`robots.ts`/`sitemap.ts` fail to build under export without `force-static`).

## Custom domain

Settings → Pages → Custom domain is `ballersaddict.com`. At the DNS provider:

- Apex `ballersaddict.com`: four `A` records to `185.199.108.153`,
  `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (and optionally the
  matching `AAAA` records `2606:50c0:8000::153` to `2606:50c0:8003::153`).
- `www`: a `CNAME` to `ngonleninid.github.io`. GitHub then redirects `www` to the
  apex.

Once DNS resolves, tick **Enforce HTTPS**; the certificate can take a while to
issue. See GitHub's "Managing a custom domain for your GitHub Pages site".

## Cloudflare Workers Builds

The repo can also be connected to a Cloudflare Worker (Workers & Pages → Import
a repository). `wrangler.jsonc` makes it an assets-only Worker: `wrangler deploy`
runs `npm run build` (`build.command`) and uploads `out/`, with `404.html` for
unknown paths. No Worker code runs.

Keep `wrangler.jsonc`. Without it, `wrangler deploy` auto-configures the
project for OpenNext (a server build), which fails against `output: "export"`.

In the Worker's Settings → Build, leave **Build command** empty (the deploy
command already builds; setting both builds twice) and keep the deploy command
`npx wrangler deploy`. Workers Builds overrides `name` with the dashboard's
Worker name.
