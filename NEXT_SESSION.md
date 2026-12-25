# Next session
Read this, then inspect the code. Do not rebuild completed work.

## Objective and owner rules
Public website only: paste a rewards site link, see organized information/tasks. No installs for users.
Hybrid model (APPROVED): keep paste-link discovery; add our own marketplace via authorized offerwalls/affiliates.
Business in Uganda, international users where agreements permit. Zero budget: free hosting and subdomain,
explain any cost before introducing it. Research availability and compliance before payouts.
No fake functionality, APIs, balances or completions. CAPTCHA/KYC/surveys stay with the user.
Only confirmed rewards are withdrawable. No private keys or seed phrases. Auditable ledger, no duplicate credits.
Keep secrets server-side; keep platform revenue separate and show fees. Update this file every session.

## State
Stages 1-2 done. Results now show sourced provider notes and a "not open yet" marketplace area.
Cloudflare support added. NOT DEPLOYED (needs the owner's accounts). No partner integrated.
Files: worker.js, wrangler.jsonc, public/_headers, src/api.js (shared with server.js), docs/AVAILABILITY.md.

## Verified this session
npm run build; npm test 4/4; test/browser.py at 4 sizes (prints only; expected 422 console messages);
wrangler dev: CSP header, /api/providers, /api/discover, _headers not served.
Not tested: real deployment, real phones, Safari, Firefox, screen readers.

## Deploy free (Cloudflare Workers, browser only). Menu names may differ.
1. Create a free account at github.com and at dash.cloudflare.com.
2. GitHub: New repository "rewardfind" -> "uploading an existing file" -> drag in the CONTENTS of the
   rewards folder (package.json must be at the top level) -> Commit.
3. Cloudflare: Workers & Pages -> Create -> import a Git repository -> pick rewardfind.
4. Project name: rewardfind (must match wrangler.jsonc). Build command: empty. Deploy command: npx wrangler deploy
5. Deploy. Address: https://rewardfind.<your-subdomain>.workers.dev (HTTPS included).
6. Open it, paste freecash.com, check the result. Later commits redeploy.
Free limits: 100,000 Worker requests/day; D1 500 MB per database, 5 GB total, daily query limits.
https://developers.cloudflare.com/d1/platform/limits/
Fallback: Render free web service (build: npm run build, start: npm start). From general knowledge,
not checked: it sleeps when idle. Vercel's free Hobby plan is for non-commercial use, so avoid it.
Not checked: Cloudflare's terms for this kind of site.

## Costs
Hosting, subdomain: 0. Unavoidable before collecting personal data: PDPO registration, UGX 100,000 yearly.

## Next
1. Owner deploys and sends the live URL.
2. Add About, Privacy and Terms pages (needs owner's legal name and contact email).
3. Owner applies to BitLabs (or CPX Research); ask in writing: Uganda publisher OK? which user countries?
   payout method and minimum? reversals? Read FaucetPay terms.
4. After approval and PDPO registration: accounts, D1 ledger, signed callback per the partner's docs.
Known gap: no rate limiting (endpoint stores nothing; add before accounts).


## Review update (2026-12-25)
- Inspected the uploaded source archive; preserved the existing HTML/CSS/JS design and architecture.
- Independently reran `npm test`: 4/4 passed.
- Independently reran `npm run build`: passed.
- Confirmed `wrangler.jsonc` names the Worker `rewardfind`, points to `worker.js`, and serves `public/` as static assets.
- Confirmed no provider integration, user accounts, balances, reward ledger, or withdrawals exist yet. The interface labels these gaps honestly.
- No real Cloudflare deployment or live-device/browser testing has been performed in this review.
- Hardening note: `worker.js` currently reads the POST body with `req.text()` before the API's size check when `Content-Length` is absent or understated. Add a streaming byte limit before broad public promotion. Add rate limiting before accounts or transactions.

## Deployment instructions checked against current Cloudflare documentation
1. Extract this ZIP. The repository root must be the CONTENTS of the `rewards/` folder, so `package.json`, `worker.js`, and `wrangler.jsonc` are at the repository top level.
2. Create a GitHub repository named `rewardfind` and upload/commit those root-level files.
3. In Cloudflare Dashboard, open Workers & Pages -> Create application -> GitHub, authorize GitHub if prompted, and select the `rewardfind` repository.
4. Keep the Worker name `rewardfind` to match `wrangler.jsonc`. Use an empty build command (no compile step is needed) and deploy command `npx wrangler deploy`.
5. Save and deploy. Cloudflare should provide a `workers.dev` preview/address. If prompted, enable/create the account's free `workers.dev` subdomain.
6. Test the live homepage and `/api/providers`; paste `freecash.com` and confirm it is only recognized, not shown as integrated. Send the live URL back for review.
7. Do not add paid services, a custom domain, database, secrets, or partner integration without owner approval.

Cloudflare references checked 2026-12-25:
- Workers Builds Git connection and deployment: https://developers.cloudflare.com/workers/ci-cd/builds/
- Build/deploy command settings: https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
- Workers Free limits: https://developers.cloudflare.com/workers/platform/limits/

## Exact current handoff
The owner must complete the GitHub and Cloudflare account authorization/deployment steps; I cannot publish to the owner's accounts without their authorization. Once deployed, provide the `workers.dev` URL. Next development work: harden bounded request-body reading and rate limiting, then add legal pages after the owner supplies the legal name and contact email. Do not implement user accounts, payouts, or partner callbacks before partner approval and required Uganda compliance steps.


## Rewardfind discovery implementation update (2026-12-25)
- Added migrations/0001_discovery.sql: candidate queue, approved dynamic providers, health-check history, rotating monitor cursor, and hashed-IP submission rate limits.
- Added src/discovery.js: HTTPS host validation, duplicate-safe candidate intake, token-protected review endpoints, and bounded rotating health checks.
- Updated worker.js: bounded streaming request-body reads, /api/candidates, protected /api/admin/*, dynamic provider listing, and a scheduled monitor handler.
- Updated wrangler.jsonc: D1 binding DB and Cron schedule 0 */6 * * *.
- Added a website suggestion form without changing the existing page's overall design.
- Added test/discovery.test.js and included the discovery module in build syntax checks.
- IMPORTANT: D1 migration has NOT been applied remotely; ADMIN_TOKEN has NOT been set; no live Cron execution or end-to-end tests have been confirmed. Do not claim the feature is live until those steps are complete.
- Scope limitation: new candidates currently come from user suggestions, not an autonomous web crawler. HTTP checks establish reachability only, not reward legitimacy or partnership.
- Next: apply migrations/0001_discovery.sql to remote rewardfind-db; set a strong Worker secret named ADMIN_TOKEN; verify deployment; run npm test and npm run build in a real checkout; test suggestion, review, and scheduled checks.
- Preserve existing page design and do not touch similar-plugins.
