const $ = id => document.getElementById(id);
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });

fetch('/api/providers').then(r => r.json())
  .then(list => $('platforms').replaceChildren(...list.map(p => el('li', p.name))))
  .catch(() => $('platforms').replaceChildren(el('li', 'List unavailable. Reload the page.')));

$('search').addEventListener('submit', async event => {
  event.preventDefault();
  $('go').disabled = true; $('results').hidden = true;
  $('status').textContent = 'Checking the link…';
  try {
    const res = await fetch('/api/discover', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: $('url').value }) });
    const data = await res.json();
    if (!data.ok) { $('status').textContent = data.message; return; }
    $('status').textContent = '';
    const { name, note, source } = data.provider;
    const parts = [el('h2', name),
      el('p', 'Recognized. Task discovery is not connected for this platform, so there are no tasks to show.'),
      el('p', note ?? 'We have not found an official way to connect to this site.')];
    if (source) parts.push(Object.assign(el('a', 'Read the source'), { href: source, target: '_blank', rel: 'noopener' }));
    parts.push(el('h3', 'Rewardfind offers'),
      el('p', `Not open yet. When they are, they will come from our own partners, not from ${name}.`));
    $('results').replaceChildren(...parts);
    $('results').hidden = false;
  } catch { $('status').textContent = 'Could not reach the server. Try again.'; }
  finally { $('go').disabled = false; }
});

$('suggest').addEventListener('submit', async event => {
  event.preventDefault();
  $('suggest-go').disabled = true;
  $('suggest-status').textContent = 'Submitting for review…';
  try {
    const res = await fetch('/api/candidates', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: $('candidate-url').value }) });
    const data = await res.json();
    $('suggest-status').textContent = data.message || 'Submission complete.';
    if (data.ok) $('candidate-url').value = '';
  } catch { $('suggest-status').textContent = 'Could not submit right now. Please try again later.'; }
  finally { $('suggest-go').disabled = false; }
});
