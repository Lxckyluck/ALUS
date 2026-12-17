// Briques 3D partagées : ciel étoilé, lune, aurore boréale, neige.
import * as THREE from 'three';

export function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Petit disque flou dessiné dans un canvas, pour les flocons et les étoiles.
let dotTexture = null;
export function softDot() {
  if (dotTexture) return dotTexture;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.8)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  dotTexture = new THREE.CanvasTexture(canvas);
  dotTexture.colorSpace = THREE.SRGBColorSpace;
  return dotTexture;
}

export function makeStars(count = 2500, radius = 600) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [new THREE.Color('#ffffff'), new THREE.Color('#cfe3ff'), new THREE.Color('#fff1c9')];
  for (let i = 0; i < count; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.95); // hémisphère haut
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi) - 20;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    const c = palette[i % palette.length];
    const k = 0.5 + Math.random() * 0.9;
    colors[i * 3] = c.r * k;
    colors[i * 3 + 1] = c.g * k;
    colors[i * 3 + 2] = c.b * k;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 3.2,
    map: softDot(),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const stars = new THREE.Points(geometry, material);
  stars.update = (t) => {
    material.opacity = 0.85 + Math.sin(t * 1.7) * 0.1;
    stars.rotation.y = t * 0.004;
  };
  return stars;
}

export function makeMoon() {
  const group = new THREE.Group();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(14, 48, 48),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.2), fog: false }),
  );
  group.add(moon);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: softDot(),
      color: new THREE.Color('#9fc4ff'),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  halo.scale.set(120, 120, 1);
  group.add(halo);
  return group;
}

const AURORA_VERTEX = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z += sin(p.x * 0.015 + uTime * 0.25) * 25.0 + sin(p.x * 0.04 - uTime * 0.4) * 6.0;
    p.y += sin(p.x * 0.02 + uTime * 0.3) * 4.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const AURORA_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  void main() {
    float x = vUv.x;
    float bands = 0.55 + 0.45 * sin(x * 7.0 + uTime * 0.35 + sin(x * 17.0 - uTime * 0.6) * 0.8);
    float rays = 0.55 + 0.45 * sin(x * 140.0 + sin(uTime * 0.5 + x * 25.0) * 4.0);
    float foot = smoothstep(0.0, 0.18, vUv.y);
    float top = 1.0 - smoothstep(0.35, 1.0, vUv.y);
    float edges = smoothstep(0.0, 0.12, x) * smoothstep(1.0, 0.88, x);
    float a = bands * rays * foot * top * edges * uIntensity;
    vec3 col = mix(uColorA, uColorB, smoothstep(0.25, 0.95, vUv.y));
    gl_FragColor = vec4(col * a, a);
  }
`;

export function makeAurora({ intensity = 1, width = 700, height = 140, colors = ['#2bff9e', '#a259ff'] } = {}) {
  const uniforms = {
    uTime: { value: 0 },
    uIntensity: { value: intensity },
    uColorA: { value: new THREE.Color(colors[0]) },
    uColorB: { value: new THREE.Color(colors[1]) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: AURORA_VERTEX,
    fragmentShader: AURORA_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const group = new THREE.Group();
  const layers = [
    { y: 0, z: 0, s: 1, phase: 0 },
    { y: 18, z: -40, s: 0.8, phase: 2.1 },
  ];
  const mats = [];
  for (const layer of layers) {
    const m = material.clone();
    m.uniforms.uTime.value = layer.phase;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 160, 8), m);
    mesh.position.set(0, layer.y, layer.z);
    mesh.scale.setScalar(layer.s);
    group.add(mesh);
    mats.push({ m, phase: layer.phase });
  }
  group.update = (t) => {
    for (const { m, phase } of mats) m.uniforms.uTime.value = t + phase;
  };
  return group;
}

export function makeSnow({ count = 4000, area = 260, height = 140, size = 1.1 } = {}) {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * area;
    positions[i * 3 + 1] = Math.random() * height;
    positions[i * 3 + 2] = (Math.random() - 0.5) * area;
    speeds[i] = 3 + Math.random() * 6;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    size,
    map: softDot(),
    color: '#ffffff',
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const snow = new THREE.Points(geometry, material);
  snow.update = (t, dt) => {
    const p = geometry.attributes.position.array;
    for (let i = 0; i < count; i += 1) {
      p[i * 3 + 1] -= speeds[i] * dt;
      p[i * 3] += Math.sin(t * 0.8 + i) * dt * 1.2;
      if (p[i * 3 + 1] < 0) p[i * 3 + 1] += height;
    }
    geometry.attributes.position.needsUpdate = true;
  };
  return snow;
}

// Suivi de la souris, lissé : renvoie des valeurs entre -1 et 1.
export function pointerTracker() {
  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    target.x = (e.clientX / window.innerWidth) * 2 - 1;
    target.y = (e.clientY / window.innerHeight) * 2 - 1;
  });
  return {
    current,
    update(dt) {
      const k = 1 - Math.exp(-dt * 3);
      current.x += (target.x - current.x) * k;
      current.y += (target.y - current.y) * k;
    },
  };
}
