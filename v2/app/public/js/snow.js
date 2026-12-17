// Quelques flocons, comme dans la V1.
(function () {
  for (let i = 0; i < 18; i += 1) {
    const flake = document.createElement('div');
    const size = 3 + Math.random() * 6;
    flake.className = 'snowflake';
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.width = `${size}px`;
    flake.style.height = `${size}px`;
    flake.style.animationDuration = `${6 + Math.random() * 6}s`;
    flake.style.animationDelay = `${Math.random() * 6}s`;
    document.body.appendChild(flake);
  }
})();
