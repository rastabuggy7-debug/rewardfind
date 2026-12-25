# Provider compatibility matrix (researched 2026-12-25)

Scope: 20 search/fetch calls. Official material was obtained for only a few providers.
"Unknown" = no official source found or read. It does NOT mean the feature does not exist.

Columns: Tasks = API to discover a user's tasks. Bal = read a user's balance. Verify = verify their completions.
Withdraw = initiate that user's withdrawal. Partner = affiliate or offerwall route for us.

| Provider | Tasks | Bal | Verify | Withdraw | Partner | Authorization | Paste-link feasibility | Evidence |
|---|---|---|---|---|---|---|---|---|
| FaucetPay | None listed | Own account/faucet only; no third-party user read listed | Payments to/from us only | Not from a user's balance; we can PAY users from our funds | Faucet-owner and merchant APIs | Scoped API key (v2) | No for tasks. Good PAYOUT rail | A |
| FreeCash | None found | Unknown; automated access banned | Same | Same | Affiliate/referral program | Affiliate sign-up | Prohibited by terms without consent | B |
| Cointiply | None found | Unknown; bots banned | Unknown | Unknown | Uses third-party offerwalls | Unknown | Not viable without written permission | B |
| ySense | Unknown | Unknown | Unknown | Unknown | Referral program (help center) | Account | Unestablished | B (referrals only) |
| Paradigm Faucet | Unknown | n/a | n/a | n/a | Unknown | Unknown | Drop: testnet tokens, no cash value | C |
| FaucetCrypto | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unestablished | D |
| FreeBitco.in | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unestablished | D |
| Fire Faucet | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unestablished | D |
| BTC Clicks | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unestablished | D |
| RollerCoin | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unestablished | D |
| Idle-Empire | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unestablished | D |
| Gain.gg | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unestablished | D |
| Earnably | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unestablished | D |
| TimeBucks | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unestablished | D |
| GrabPoints | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unestablished | D |

Evidence: A = API reference read via a third-party mirror (context7) of faucetpay.io/api-docs; confirm on the original.
B = official page seen. C = third-party sources only. D = nothing official obtained.

## Sources
- https://context7.com/websites/faucetpay_io_api-docs/llms.txt
- https://freecash.com/en/policies/terms-us (read; US version, effective 2026-11-20). Sections 16-17: personal
  non-commercial use, no robots or automatic access, no manual copying without consent, no account sharing.
  Terms for other regions NOT read. https://freecash.com/en/policies/affiliate
- https://cointiply.freshdesk.com/support/solutions/articles/36000021101-how-can-i-avoid-my-account-being-limited-or-terminated-
- https://cointiply.freshdesk.com/support/solutions/articles/36000011878/thumbs_down
- https://help.ysense.com/hc/en-us/articles/360031124111-Are-there-any-limits-on-how-many-affiliates-you-can-have
- Paradigm: https://www.bitbond.com/resources/top-crypto-faucets-the-ultimate-guide/
- https://developer.bitlabs.ai/llms.txt , /docs/callbacks , /docs/securing-callbacks-through-hashing
- https://docs.adgem.com/publisher-support/web-postback-setup

## Models
| | Paste-link account aggregator | First-party marketplace |
|---|---|---|
| Task source | Each user's account on another site | Offerwall/survey partners, shown on our site |
| Documented route | None found for any of the 15 | BitLabs offer/survey APIs and signed callbacks; AdGem postbacks |
| Completion proof | None | Server-to-server callback with HMAC and transaction ID |
| Ledger and withdrawal | We hold nothing | Our ledger; FaucetPay /send with idempotency key |
| Revenue | Referrals | Partner pays us per completion; we share it |
| Main risks | Terms breach, user bans, credential custody | Partner approval, fraud, chargebacks, funding payouts, legal duties |

## Recommendation
Build the first-party marketplace. Keep the single input as a search box: a pasted provider link may show
factual provider information and OUR partner offers, clearly labelled as not coming from that site.
Never ask for another site's password or session cookie. This changes the product and needs owner approval.
