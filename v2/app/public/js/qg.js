/* global h, api */
const $ = (id) => document.getElementById(id);

async function showEntree(message) {
  $('tableau').hidden = true;
  $('entree').hidden = false;
  $('entree-message').textContent = message || '';
}

$('form-entree').addEventListener('submit', async (event) => {
  event.preventDefault();
  const action = event.submitter && event.submitter.dataset.action === 'register' ? 'register' : 'login';
  const form = new FormData(event.target);
  const { ok, data } = await api(`/qg/api/${action}`, {
    method: 'POST',
    body: { name: form.get('name'), password: form.get('password') },
  });
  if (!ok) {
    $('entree-message').textContent = (data && data.error) || 'Erreur inconnue.';
    return;
  }
  await refresh();
});

$('deconnexion').addEventListener('click', async () => {
  await api('/qg/api/logout', { method: 'POST' });
  showEntree('Déconnecté. Les lutins éteignent la lumière.');
});

function challengeCard(challenge, onChange) {
  const status = h('p', { role: 'status' });
  const header = h(
    'h3',
    {},
    `${challenge.number}. ${challenge.title} `,
    challenge.solved ? h('span', { class: 'ok' }, '(résolu)') : null,
  );
  const tags = h(
    'p',
    {},
    h('span', { class: 'tag' }, challenge.category),
    h('span', { class: 'tag' }, challenge.difficulty),
    h('span', { class: 'tag' }, `${challenge.points} pts`),
  );

  if (!challenge.available) {
    return h('div', { class: 'card locked' }, header, tags, h('p', { class: 'muted' }, 'Bientôt : les lutins finissent de le construire.'));
  }
  if (!challenge.open) {
    return h('div', { class: 'card locked' }, header, tags, h('p', { class: 'muted' }, 'Verrouillé : termine l’acte précédent.'));
  }

  const input = h('input', { name: 'flag', placeholder: 'ALUS{...}', required: true, 'aria-label': 'Flag' });
  const form = h(
    'form',
    {
      class: 'inline',
      onsubmit: async (event) => {
        event.preventDefault();
        const { data } = await api('/qg/api/submit', {
          method: 'POST',
          body: { challenge: challenge.id, flag: input.value },
        });
        const message = (data && (data.message || data.error)) || 'Erreur inconnue.';
        status.textContent = message;
        status.className = data && data.result === 'correct' ? 'ok' : 'ko';
        if (data && data.result === 'correct') setTimeout(onChange, 1200);
      },
    },
    input,
    h('button', { type: 'submit' }, 'Valider'),
  );

  const hints = h('div', {});
  challenge.hints.forEach((hint) => {
    if (hint.text) {
      hints.append(h('p', { class: 'hint' }, h('strong', {}, `${hint.giver} : `), hint.text));
      return;
    }
    const previousLocked = challenge.hints.some((other) => other.index < hint.index && !other.text);
    hints.append(
      h(
        'button',
        {
          type: 'button',
          class: 'secondaire',
          disabled: previousLocked,
          onclick: async () => {
            const label = hint.cost === 0 ? 'gratuit' : `${hint.cost} points`;
            if (hint.cost > 0 && !window.confirm(`Demander un indice au ${hint.giver} pour ${label} ?`)) return;
            await api('/qg/api/hints', { method: 'POST', body: { challenge: challenge.id, index: hint.index } });
            onChange();
          },
        },
        `Indice du ${hint.giver} (${hint.cost === 0 ? 'gratuit' : `-${hint.cost} pts`})`,
      ),
      ' ',
    );
  });

  return h(
    'div',
    { class: 'card' },
    header,
    tags,
    h('p', {}, challenge.story),
    h('p', {}, h('a', { href: challenge.url }, 'Ouvrir la mission')),
    challenge.solved ? null : form,
    status,
    hints,
  );
}

function render(me) {
  $('entree').hidden = true;
  $('tableau').hidden = false;
  $('agent-nom').textContent = me.agent.name;
  $('agent-score').textContent = `${me.score} / ${me.maxPoints}`;
  $('forme-texte').textContent = `${me.forme.percent} %. ${me.forme.text}`;
  $('forme-jauge').style.width = `${me.forme.percent}%`;

  const badges = $('badges');
  badges.replaceChildren();
  if (me.badges.length > 0) {
    badges.append(
      h(
        'div',
        { class: 'card' },
        h('strong', {}, 'Badges : '),
        me.badges.map((b) => h('span', { class: 'tag', title: b.text }, b.title)),
      ),
    );
  }

  const actes = $('actes');
  actes.replaceChildren();
  for (const act of me.acts) {
    actes.append(
      h(
        'section',
        { class: act.open ? '' : 'locked' },
        h('h2', {}, `${act.title} : ${act.subtitle}`, act.done ? ' ✔' : ''),
        h('div', { class: 'grid' }, act.challenges.map((c) => challengeCard(c, refresh))),
      ),
    );
  }
}

async function loadScoreboard() {
  const { data } = await api('/qg/api/scoreboard');
  const table = $('table-classement');
  table.replaceChildren(
    h('tr', {}, h('th', {}, '#'), h('th', {}, 'Agent'), h('th', {}, 'Score'), h('th', {}, 'Flags')),
  );
  if (!data || data.length === 0) {
    table.append(h('tr', {}, h('td', { colspan: 4 }, 'Personne encore. Le Père Noël attend son premier héros.')));
    return;
  }
  for (const row of data) {
    table.append(h('tr', {}, h('td', {}, row.rank), h('td', {}, row.name), h('td', {}, row.score), h('td', {}, row.solved)));
  }
}

async function refresh() {
  const { ok, data } = await api('/qg/api/me');
  if (ok) render(data);
  else showEntree();
  loadScoreboard();
}

refresh();
