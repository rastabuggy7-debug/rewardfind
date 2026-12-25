# Rewardfind discovery and health monitoring

## What is implemented
- A public suggestion form stores normalized HTTPS website roots in the D1 review queue.
- Submission is limited to 10 requests per IP hash per rolling hour. Raw IP addresses are not stored.
- Candidate websites are never automatically published. An authenticated administrator must approve or reject them.
- Approved websites are added to the public provider list, clearly marked as not integrated.
- A scheduled Worker checks up to 8 provider domains every 6 hours, rotating through the list.
- Two successful checks mark a domain reachable; three consecutive failures mark it temporarily unavailable.
- HTTP 403 and 429 are treated as inconclusive, not as outages.
- The check tests website reachability only. It does not verify that a site pays rewards, is safe, or has a Rewardfind partnership.

## What is not implemented
- There is no autonomous general-purpose internet crawler or search-engine discovery feed yet. New candidates currently enter through the public suggestion form.
- There is no automatic trust, legitimacy, rewards, payout, or partner verification.
- No user accounts, balances, reward tracking, affiliate integration, or withdrawals were added.

## Database setup
The migration is migrations/0001_discovery.sql. Apply it to the existing rewardfind-db D1 database before relying on the suggestion queue or scheduled monitor:

```sh
npx wrangler d1 migrations apply rewardfind-db --remote
```

The Worker config binds this database as DB and schedules checks with 0 */6 * * *.

## Administrator setup
Set a long random secret as the Worker secret named ADMIN_TOKEN. Never put it in website JavaScript or commit it to GitHub. The authenticated endpoints are:
- GET /api/admin/candidates with Authorization: Bearer <ADMIN_TOKEN>
- POST /api/admin/review with JSON {"id":1,"action":"approve","name":"Display name"} or {"id":1,"action":"reject"}

Do not expose the token in a browser page, URL, public issue, or chat. Use it only from a trusted administrator environment.

## Deployment and validation
GitHub commits may trigger the connected Cloudflare deployment automatically. Check the Worker deployment status and run the D1 migration before considering this feature live. The code has not yet been tested against the live D1 database or a deployed Cron Trigger.
