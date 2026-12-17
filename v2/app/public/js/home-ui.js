// Interface de l'accueil : compte à rebours, cartes inclinables, apparitions
// au défilement et petit toast quand on clique sur le sapin.
(function () {
  // Compte à rebours jusqu'au 24 décembre, 20 h (heure locale).
  const units = {};
  document.querySelectorAll('#countdown [data-unit]').forEach((el) => {
    units[el.dataset.unit] = el;
  });
  const label = document.getElementById('countdown-label');
  function target() {
    const now = new Date();
    let t = new Date(now.getFullYear(), 11, 24, 20, 0, 0);
    if (now > new Date(now.getFullYear(), 11, 26)) t = new Date(now.getFullYear() + 1, 11, 24, 20, 0, 0);
    return t;
  }
  const end = target();
  function tick() {
    const left = end - Date.now();
    if (left <= 0) {
      ['j', 'h', 'm', 's'].forEach((u) => {
        units[u].textContent = '00';
      });
      label.textContent = 'Le traîneau a décollé. OhOhOh !';
      return;
    }
    const s = Math.floor(left / 1000);
    units.j.textContent = String(Math.floor(s / 86400)).padStart(2, '0');
    units.h.textContent = String(Math.floor((s % 86400) / 3600)).padStart(2, '0');
    units.m.textContent = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    units.s.textContent = String(s % 60).padStart(2, '0');
  }
  tick();
  setInterval(tick, 1000);

  // Cartes qui s'inclinent sous la souris.
  document.querySelectorAll('.tilt').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateY(-4px)`;
      card.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
      card.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });

  // Apparition des blocs au défilement.
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 },
  );
  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

  // Toast du sapin.
  const toast = document.getElementById('toast');
  const lines = [
    'OhOhOh ! Ne secoue pas le sapin, les boules sont en verre.',
    'Le Lutin Bavard te salue depuis la branche du haut.',
    "Tu as trouvé l'étoile qui tourne. Ce n'est pas un flag, désolé.",
    'Rudolf a vu ça. Il le dira à tout le monde.',
  ];
  let n = 0;
  let hideTimer = null;
  window.addEventListener('alus:ohohoh', () => {
    toast.textContent = lines[n % lines.length];
    n += 1;
    toast.classList.add('show');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  });
})();
