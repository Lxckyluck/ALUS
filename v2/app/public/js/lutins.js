/* global h, api */

async function openDossier(url) {
  const { data } = await api(url);
  document.getElementById('dossier').textContent = JSON.stringify(data, null, 2);
}

async function loadAnnuaire() {
  const { ok, data } = await api('/api/elves');
  if (!ok) return;
  document
    .getElementById('confidentiel')
    .replaceChildren(h('strong', {}, `${data.confidential.count} dossiers confidentiels. `), data.confidential.message);
  const annuaire = document.getElementById('annuaire');
  for (const elf of data.public) {
    annuaire.append(
      h(
        'div',
        { class: 'card' },
        h('h3', {}, elf.name),
        h('p', { class: 'muted' }, elf.specialty),
        h('button', { type: 'button', onclick: () => openDossier(elf.dossier) }, 'Lire le dossier'),
      ),
    );
  }
}

loadAnnuaire();
