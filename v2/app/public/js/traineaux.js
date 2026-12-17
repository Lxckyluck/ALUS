/* global h, api */

// TODO (Lutin Dev) : retirer les prototypes de l'API avant la mise en prod !
// Pour l'instant on se contente de demander status=available ici,
// personne n'ira jamais regarder les autres statuts... hein ?
const STATUS = 'available';

async function loadCatalogue() {
  const { ok, data } = await api(`/api/sleighs?status=${STATUS}`);
  const catalogue = document.getElementById('catalogue');
  if (!ok) {
    catalogue.append(h('p', { class: 'ko' }, (data && data.error) || 'Le catalogue a glissé sur une plaque de verglas.'));
    return;
  }
  for (const sleigh of data.sleighs) {
    catalogue.append(
      h(
        'div',
        { class: 'card' },
        h('h3', {}, sleigh.name),
        h('p', {}, h('strong', {}, 'Prix : '), typeof sleigh.price === 'number' ? `${sleigh.price} €` : sleigh.price),
        h('p', {}, h('strong', {}, 'Vitesse : '), sleigh.speed),
        h('p', {}, h('strong', {}, 'Places : '), sleigh.seats),
        h('p', { class: 'muted' }, sleigh.notes),
      ),
    );
  }
}

loadCatalogue();
