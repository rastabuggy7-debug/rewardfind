// Conservative automatic screening for user-submitted rewards websites.
// A positive result is only a discovery signal. A candidate is not public until
// it also passes repeated availability checks.
const MAX_HTML = 512_000;
const REWARD_TERMS = /\b(reward|rewards|earn|earning|earnings|points|cashback|cash back|crypto|bitcoin|gift cards?)\b/gi;
const ACTIVITY_TERMS = /\b(offers?|surveys?|tasks?|watch videos?|play games?|complete|referrals?)\b/gi;
const REDEMPTION_TERMS = /\b(redeem|redemption|withdraw|withdrawal|payout|cash out|claim rewards?)\b/gi;
const POLICY_LINK = /href=["'][^"']*(terms|conditions|privacy|policy)[^"']*["']/i;

function cleanText(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#\d+;|&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, MAX_HTML);
}
function countMatches(text, regex) {
  return new Set((text.match(regex) || []).map(x => x.toLowerCase())).size;
}
function pageTitle(html, host) {
  const match = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = match ? cleanText(match[1]).replace(/[|–—-].*$/, '').trim() : '';
  return (title || host.split('.')[0]).slice(0, 100);
}

async function inspectCandidate(candidate) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(candidate.url, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: { 'User-Agent': 'Rewardfind-Discovery/1.0', 'Accept': 'text/html' }
    });
    if (!response.ok || response.status >= 300) return null;
    const type = response.headers.get('content-type') || '';
    if (!type.toLowerCase().includes('text/html')) return null;
    const reader = response.body?.getReader();
    if (!reader) return null;
    const chunks = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_HTML) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const html = new TextDecoder().decode(bytes);
    const text = cleanText(html);
    const rewardSignals = countMatches(text, REWARD_TERMS);
    const activitySignals = countMatches(text, ACTIVITY_TERMS);
    const redemptionSignals = countMatches(text, REDEMPTION_TERMS);
    const hasPolicy = POLICY_LINK.test(html);
    // Require distinct evidence groups, not just a keyword or an accessible homepage.
    if (rewardSignals < 2 || activitySignals < 1 || redemptionSignals < 1 || !hasPolicy) return null;
    return {
      name: pageTitle(html, candidate.host),
      evidence: 'Homepage contains reward/earning language, an earning activity, redemption language, and a policy link. Automated screening only; not proof of legitimacy or partnership.'
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function runAutoDiscovery(db, batchSize = 5) {
  const { results = [] } = await db.prepare(
    "SELECT id, url, host FROM candidates WHERE status='pending' ORDER BY submitted_at LIMIT ?"
  ).bind(batchSize).all();
  let screened = 0;
  let promotedToMonitoring = 0;
  for (const candidate of results) {
    screened++;
    const evidence = await inspectCandidate(candidate);
    if (!evidence) continue;
    try {
      await db.batch([
        db.prepare('INSERT INTO dynamic_providers (name, host, website, status) VALUES (?, ?, ?, ?)').bind(
          evidence.name, candidate.host, candidate.url, 'under_review'
        ),
        db.prepare("UPDATE candidates SET status='approved', reviewed_at=CURRENT_TIMESTAMP, review_note=? WHERE id=? AND status='pending'").bind(
          evidence.evidence, candidate.id
        )
      ]);
      promotedToMonitoring++;
    } catch (error) {
      // Duplicate domains may already have been added by another concurrent run.
      if (!String(error).includes('UNIQUE')) throw error;
    }
  }
  return { screened, promotedToMonitoring };
}
