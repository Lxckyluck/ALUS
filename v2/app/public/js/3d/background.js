// Fond 3D léger des pages intérieures : ciel étoilé, aurore, lune et neige,
// avec un peu de parallaxe à la souris. Pas de post-traitement, pour rester fluide.
import * as THREE from 'three';
import { supportsWebGL, reducedMotion, makeStars, makeMoon, makeAurora, makeSnow, pointerTracker } from './common.js';

function fallback() {
  document.documentElement.classList.add('no-webgl');
  const s = document.createElement('script');
  s.src = '/js/snow.js';
  document.body.appendChild(s);
}

function start() {
  const canvas = document.createElement('canvas');
  canvas.className = 'bg-scene';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#060d24');
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 2000);
  camera.position.set(0, 20, 90);

  const stars = makeStars(1800);
  scene.add(stars);
  const moon = makeMoon();
  moon.position.set(220, 140, -420);
  moon.scale.setScalar(0.8);
  scene.add(moon);
  const aurora = makeAurora({ intensity: 0.8, colors: ['#2bff9e', '#5b7cff'] });
  aurora.position.set(0, 95, -320);
  scene.add(aurora);
  const snow = makeSnow({ count: 1800, area: 220, height: 120, size: 0.9 });
  snow.position.set(0, -20, 0);
  scene.add(snow);

  // Une rangée de sapins en silhouette en bas de l'écran.
  const firs = new THREE.Group();
  const firMat = new THREE.MeshBasicMaterial({ color: '#030817' });
  for (let i = 0; i < 40; i += 1) {
    const h = 14 + ((i * 37) % 17);
    const fir = new THREE.Mesh(new THREE.ConeGeometry(h * 0.32, h, 7), firMat);
    fir.position.set(-200 + i * 10 + Math.sin(i * 5.1) * 3, -28 + h / 2, -60 - (i % 3) * 12);
    firs.add(fir);
  }
  scene.add(firs);

  const pointer = pointerTracker();
  const timer = new THREE.Timer();
  let elapsed = 0;
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function frame() {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    elapsed += reducedMotion ? dt * 0.15 : dt;
    pointer.update(dt);
    camera.position.x = pointer.current.x * 10;
    camera.position.y = 20 - pointer.current.y * 5;
    camera.lookAt(0, 35, -100);
    stars.update(elapsed);
    aurora.update(elapsed);
    snow.update(elapsed, dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
}

if (supportsWebGL()) start();
else fallback();
