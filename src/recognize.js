import { providers } from './providers.js';
const fail = (code, message) => ({ ok: false, code, message });

// Parses only. The submitted URL is never fetched, so it cannot be used for SSRF.
export function recognize(input) {
  if (typeof input !== 'string' || !input.trim() || input.length > 2048)
    return fail('invalid', 'Paste a website link, such as https://cointiply.com');
  let text = input.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = 'https://' + text;
  let url;
  try { url = new URL(text); } catch { return fail('invalid', 'That is not a valid link.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port)
    return fail('unsafe', 'Use a plain web link without a login or port number.');
  const host = url.hostname.replace(/\.$/, '').replace(/^www\./, '');
  const provider = providers.find(x => x.hosts.includes(host));
  if (!provider) return fail('unsupported', 'This site is not on the supported list.');
  return { ok: true, provider };
}
