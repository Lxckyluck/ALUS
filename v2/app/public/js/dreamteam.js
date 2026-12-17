/* global h, api */
let timer = null;

document.getElementById('essayer').addEventListener('click', async () => {
  const { ok, data } = await api('/api/dreamteam/candidates');
  if (!ok) return;
  document.getElementById('regles').replaceChildren(...data.rules.map((rule) => h('li', {}, rule)));
  const apercu = document.getElementById('apercu');
  apercu.hidden = false;
  apercu.textContent = `${JSON.stringify(data.candidates.slice(0, 5), null, 2)}\n... et ${data.candidates.length - 5} autres.`;

  const chrono = document.getElementById('chrono');
  const end = Date.now() + data.expires_in_ms;
  clearInterval(timer);
  timer = setInterval(() => {
    const left = Math.max(0, end - Date.now());
    chrono.textContent = left > 0 ? `${(left / 1000).toFixed(1)} s` : 'Trop tard, le Père Noël ronfle.';
    if (left === 0) clearInterval(timer);
  }, 100);
});
