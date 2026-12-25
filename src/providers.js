// Domains are from general knowledge and NOT yet verified against each provider.
// null = not researched. Nothing here implies an API or partnership exists.
const p = (id, name, ...hosts) => ({
  id, name, hosts, website: `https://${hosts[0]}`, integrationStatus: 'not_integrated',
  taskCategories: null, integrationMethod: null, authentication: null,
  currencies: null, withdrawals: null
});
// Only what was actually read (docs/PROVIDER_MATRIX.md, 2026-12-25). No note = nothing official found.
const notes = {
  freecash: ['Its US terms bar automated access, so we do not connect to your account.', 'https://freecash.com/en/policies/terms-us'],
  cointiply: ['Its help center says bots are not allowed, so we do not connect to your account.', 'https://cointiply.freshdesk.com/support/solutions/articles/36000021101-how-can-i-avoid-my-account-being-limited-or-terminated-'],
  faucetpay: ['We found no documented way to read your tasks or balance. This comes from a copy of its API reference.', 'https://context7.com/websites/faucetpay_io_api-docs/llms.txt']
};
export const providers = [
  p('faucetcrypto','FaucetCrypto','faucetcrypto.com'),
  p('freecash','FreeCash','freecash.com'),
  p('cointiply','Cointiply','cointiply.com'),
  p('freebitcoin','FreeBitco.in','freebitco.in'),
  p('firefaucet','Fire Faucet','firefaucet.win'),
  p('faucetpay','FaucetPay','faucetpay.io'),
  p('btcclicks','BTC Clicks','btcclicks.com'),
  p('rollercoin','RollerCoin','rollercoin.com'),
  p('paradigm','Paradigm Faucet','faucet.paradigm.xyz'),
  p('idleempire','Idle-Empire','idle-empire.com'),
  p('gaingg','Gain.gg','gain.gg'),
  p('earnably','Earnably','earnably.com'),
  p('timebucks','TimeBucks','timebucks.com'),
  p('grabpoints','GrabPoints','grabpoints.com'),
  p('ysense','ySense','ysense.com')
];
for (const x of providers) [x.note = null, x.source = null] = notes[x.id] ?? [];
