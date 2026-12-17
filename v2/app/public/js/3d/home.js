// Accueil 3D : un village du Pôle Nord sous l'aurore, un grand sapin, et le
// traîneau du Père Noël qui fait des tours de piste avant la tournée.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  supportsWebGL,
  reducedMotion,
  softDot,
  makeStars,
  makeMoon,
  makeAurora,
  makeSnow,
  pointerTracker,
} from './common.js';

const canvas = document.getElementById('scene');


// Relief de la neige : des collines douces, une clairière plate au centre.
function groundHeight(x, z) {
  const r = Math.hypot(x, z);
  const hills = Math.sin(x * 0.035) * Math.cos(z * 0.03) * 4 + Math.sin(x * 0.011 + z * 0.017) * 7 + Math.cos(z * 0.05) * 1.5;
  const flat = THREE.MathUtils.smoothstep(r, 25, 70);
  const ridge = THREE.MathUtils.smoothstep(r, 160, 320) * 45;
  return hills * flat + ridge;
}

function makeGround() {
  const geometry = new THREE.PlaneGeometry(900, 900, 220, 220);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    pos.setY(i, groundHeight(pos.getX(i), pos.getZ(i)));
  }
  geometry.computeVertexNormals();
  const ground = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: '#e8f0ff', roughness: 0.85, metalness: 0 }),
  );
  ground.receiveShadow = true;
  return ground;
}

const WINDOW_COLOR = new THREE.Color(2.2, 1.5, 0.6);

function makeHouse(seed) {
  const rnd = (a, b) => a + ((Math.sin(seed * 91.7) + 1) / 2) * (b - a);
  const w = rnd(7, 11);
  const d = rnd(6, 9);
  const hgt = rnd(5, 8);
  const walls = ['#8b3a3a', '#3a5f8b', '#6b4f2a', '#2f6b4f', '#7a3d6b'][seed % 5];
  const house = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, hgt, d),
    new THREE.MeshStandardMaterial({ color: walls, roughness: 0.8 }),
  );
  body.position.y = hgt / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.78, hgt * 0.75, 4),
    new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 0.6 }),
  );
  roof.position.y = hgt + (hgt * 0.75) / 2;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1, 1, d / w);
  roof.castShadow = true;
  house.add(roof);

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 3, 1.2),
    new THREE.MeshStandardMaterial({ color: '#5a3d36', roughness: 0.9 }),
  );
  chimney.position.set(w * 0.22, hgt + 2.2, 0);
  house.add(chimney);

  const windowMat = new THREE.MeshBasicMaterial({ color: WINDOW_COLOR });
  const win = new THREE.PlaneGeometry(1.4, 1.6);
  for (const x of [-w * 0.25, w * 0.25]) {
    const m = new THREE.Mesh(win, windowMat);
    m.position.set(x, hgt * 0.55, d / 2 + 0.02);
    house.add(m);
  }
  const door = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 2.6),
    new THREE.MeshStandardMaterial({ color: '#3b2418' }),
  );
  door.position.set(0, 1.3, d / 2 + 0.03);
  house.add(door);
  return house;
}

function makeVillage() {
  const village = new THREE.Group();
  const count = 26;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.sin(i * 3.1) * 0.12;
    const radius = 52 + (i % 3) * 18 + Math.sin(i * 7.3) * 6;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const house = makeHouse(i + 1);
    house.position.set(x, groundHeight(x, z) - 0.3, z);
    house.lookAt(0, house.position.y, 0);
    village.add(house);
  }
  return village;
}

function starShape(outer, inner) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function makeTree() {
  const tree = new THREE.Group();
  const leaves = new THREE.MeshStandardMaterial({ color: '#1f6b3a', roughness: 0.7, flatShading: true });
  const tiers = [
    { r: 11, h: 12, y: 8 },
    { r: 9, h: 11, y: 15 },
    { r: 7, h: 10, y: 21.5 },
    { r: 5, h: 8, y: 27 },
    { r: 3, h: 6, y: 31.5 },
  ];
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.8, 6, 12),
    new THREE.MeshStandardMaterial({ color: '#5b3a24' }),
  );
  trunk.position.y = 3;
  trunk.castShadow = true;
  tree.add(trunk);
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 14, 1), leaves);
    cone.position.y = t.y;
    cone.castShadow = true;
    tree.add(cone);
  }

  // Boules qui clignotent (une seule géométrie instanciée).
  const ballCount = 90;
  const balls = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.55, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    ballCount,
  );
  const palette = ['#ff3b3b', '#ffd23f', '#3bb3ff', '#ff6bd6', '#ffffff'].map((c) => new THREE.Color(c));
  const base = [];
  const phase = [];
  const m = new THREE.Matrix4();
  for (let i = 0; i < ballCount; i += 1) {
    const tier = tiers[i % tiers.length];
    const along = Math.random();
    const y = tier.y - tier.h / 2 + along * tier.h * 0.85;
    const radius = tier.r * (1 - along * 0.85) + 0.2;
    const a = Math.random() * Math.PI * 2;
    m.setPosition(Math.cos(a) * radius, y, Math.sin(a) * radius);
    balls.setMatrixAt(i, m);
    base.push(palette[i % palette.length]);
    phase.push(Math.random() * Math.PI * 2);
    balls.setColorAt(i, palette[i % palette.length]);
  }
  tree.add(balls);

  const star = new THREE.Mesh(
    new THREE.ExtrudeGeometry(starShape(2.8, 1.2), { depth: 0.8, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.2 }),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 0.6) }),
  );
  star.geometry.center();
  star.position.y = 36.5;
  tree.add(star);

  const glow = new THREE.PointLight('#ffb347', 300, 70, 1.6);
  glow.position.set(0, 10, 0);
  tree.add(glow);

  const tmp = new THREE.Color();
  tree.update = (t) => {
    star.rotation.y = t * 0.8;
    for (let i = 0; i < ballCount; i += 1) {
      const k = 0.6 + 0.9 * (0.5 + 0.5 * Math.sin(t * 2.2 + phase[i]));
      balls.setColorAt(i, tmp.copy(base[i]).multiplyScalar(k * 1.6));
    }
    balls.instanceColor.needsUpdate = true;
  };
  tree.star = star;
  return tree;
}

function makeGifts() {
  const gifts = new THREE.Group();
  const colors = ['#d62828', '#2a9d8f', '#f4c430', '#7b2cbf', '#e76f51', '#3a86ff'];
  for (let i = 0; i < 12; i += 1) {
    const size = 1.6 + (i % 3) * 0.7;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(size, size, size),
      new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.5 }),
    );
    const ribbonMat = new THREE.MeshStandardMaterial({ color: '#fff4d6', metalness: 0.4, roughness: 0.3 });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.02, size * 1.02, size * 0.2), ribbonMat);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.2, size * 1.02, size * 1.02), ribbonMat);
    const gift = new THREE.Group();
    gift.add(box, r1, r2);
    const a = (i / 12) * Math.PI * 2;
    const radius = 13 + (i % 2) * 2.5;
    gift.position.set(Math.cos(a) * radius, size / 2, Math.sin(a) * radius);
    gift.rotation.y = a * 1.7;
    gift.traverse((o) => {
      o.castShadow = true;
    });
    gifts.add(gift);
  }
  return gifts;
}

function makeReindeer(isRudolf) {
  const deer = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 2.2, 6, 12), fur);
  body.rotation.z = Math.PI / 2;
  deer.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.6, 8), fur);
  neck.position.set(1.6, 0.9, 0);
  neck.rotation.z = -0.6;
  deer.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 12), fur);
  head.scale.set(1.4, 0.9, 0.9);
  head.position.set(2.3, 1.6, 0);
  deer.add(head);
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(isRudolf ? 0.32 : 0.2, 12, 12),
    isRudolf ? new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.3, 0.2) }) : new THREE.MeshStandardMaterial({ color: '#2b1b12' }),
  );
  nose.position.set(3.05, 1.55, 0);
  deer.add(nose);
  const antlerMat = new THREE.MeshStandardMaterial({ color: '#d9c7a3' });
  for (const side of [-1, 1]) {
    const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.4, 6), antlerMat);
    antler.position.set(2.1, 2.4, side * 0.4);
    antler.rotation.x = side * 0.5;
    deer.add(antler);
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.8, 6), antlerMat);
    branch.position.set(2.3, 2.7, side * 0.75);
    branch.rotation.set(side * 1.1, 0, -0.4);
    deer.add(branch);
  }
  const legs = [];
  for (const [x, z] of [[-1, -0.5], [-1, 0.5], [1, -0.5], [1, 0.5]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 1.8, 6), fur);
    leg.geometry.translate(0, -0.9, 0);
    leg.position.set(x, -0.4, z);
    deer.add(leg);
    legs.push(leg);
  }
  deer.legs = legs;
  return deer;
}

function makeSleigh() {
  const team = new THREE.Group();
  const sleigh = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#c1121f', roughness: 0.35, metalness: 0.2 });
  const gold = new THREE.MeshStandardMaterial({ color: '#f4c430', roughness: 0.25, metalness: 0.8 });

  const profile = new THREE.Shape();
  profile.moveTo(-3, 0);
  profile.lineTo(2.2, 0);
  profile.quadraticCurveTo(3.4, 0, 3.4, 1.4);
  profile.lineTo(2.6, 1.4);
  profile.quadraticCurveTo(2.4, 0.8, 1.4, 0.8);
  profile.lineTo(-1.6, 0.8);
  profile.lineTo(-2.2, 3);
  profile.quadraticCurveTo(-3.4, 3.2, -3.4, 2);
  profile.closePath();
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(profile, { depth: 2.6, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 3 }),
    red,
  );
  body.position.z = -1.3;
  sleigh.add(body);

  for (const z of [-1.2, 1.2]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.2, -0.8, z),
      new THREE.Vector3(2.4, -0.8, z),
      new THREE.Vector3(3.6, -0.3, z),
      new THREE.Vector3(3.8, 0.6, z),
    ]);
    sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.13, 8), gold));
    for (const x of [-2, 1.2]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 6), gold);
      strut.position.set(x, -0.35, z);
      sleigh.add(strut);
    }
  }

  // Le sac de cadeaux et le Père Noël, version boule de bonhomme.
  const sack = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 16), new THREE.MeshStandardMaterial({ color: '#8d6e4a', roughness: 1 }));
  sack.position.set(-2.1, 2.2, 0);
  sack.scale.set(1, 1.2, 1);
  sleigh.add(sack);
  const santa = new THREE.Group();
  const coat = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 16), red);
  coat.scale.set(1, 1.15, 1);
  coat.position.y = 1.8;
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 16), new THREE.MeshStandardMaterial({ color: '#f1c7a5' }));
  face.position.set(0.25, 3.05, 0);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 16), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
  beard.position.set(0.45, 2.75, 0);
  beard.scale.set(0.8, 1, 1);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 16), red);
  hat.position.set(0.1, 3.7, 0);
  hat.rotation.z = 0.35;
  const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
  pompom.position.set(-0.15, 4.2, 0);
  santa.add(coat, face, beard, hat, pompom);
  santa.position.x = 0.2;
  sleigh.add(santa);
  team.add(sleigh);

  const deers = [];
  const reinMat = new THREE.LineBasicMaterial({ color: '#f4c430' });
  const spots = [
    [6.5, -1.3], [6.5, 1.3],
    [11, -1.3], [11, 1.3],
    [15.5, 0],
  ];
  spots.forEach(([x, z], i) => {
    const deer = makeReindeer(i === spots.length - 1);
    deer.position.set(x, 0.6, z);
    deer.scale.setScalar(0.85);
    team.add(deer);
    deers.push(deer);
    const rein = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(3.4, 1.2, 0), new THREE.Vector3(x + 1.8, 1.5, z)]);
    team.add(new THREE.Line(rein, reinMat));
  });

  team.update = (t) => {
    deers.forEach((deer, i) => {
      deer.position.y = 0.6 + Math.sin(t * 6 + i) * 0.35;
      deer.legs.forEach((leg, j) => {
        leg.rotation.z = Math.sin(t * 9 + i + (j % 2) * Math.PI) * 0.6;
      });
    });
    sleigh.rotation.z = Math.sin(t * 2) * 0.05;
  };
  team.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return team;
}

// Traînée de poussière d'étoiles derrière le traîneau.
function makeTrail(count = 600) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const life = new Float32Array(count);
  const velocity = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 1.6,
    map: softDot(),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  let cursor = 0;
  const sparkle = [new THREE.Color(2.5, 2, 0.8), new THREE.Color(1.2, 1.8, 2.6), new THREE.Color(2.6, 1.2, 1.6)];
  points.emit = (origin, n) => {
    for (let k = 0; k < n; k += 1) {
      const i = cursor;
      cursor = (cursor + 1) % count;
      positions[i * 3] = origin.x + (Math.random() - 0.5) * 1.5;
      positions[i * 3 + 1] = origin.y + (Math.random() - 0.5) * 1.5;
      positions[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 1.5;
      velocity[i * 3] = (Math.random() - 0.5) * 2;
      velocity[i * 3 + 1] = -1 - Math.random() * 2;
      velocity[i * 3 + 2] = (Math.random() - 0.5) * 2;
      life[i] = 1;
      const c = sparkle[i % sparkle.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
  };
  points.update = (dt) => {
    for (let i = 0; i < count; i += 1) {
      if (life[i] <= 0) continue;
      life[i] -= dt * 0.55;
      const fade = life[i] > 0 ? 1 - dt * 1.3 : 0;
      positions[i * 3] += velocity[i * 3] * dt;
      positions[i * 3 + 1] += velocity[i * 3 + 1] * dt;
      positions[i * 3 + 2] += velocity[i * 3 + 2] * dt;
      colors[i * 3] *= fade;
      colors[i * 3 + 1] *= fade;
      colors[i * 3 + 2] *= fade;
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
  };
  return points;
}

function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050b1f');
  scene.fog = new THREE.FogExp2('#0b1636', 0.0042);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.5, 2000);

  scene.add(new THREE.HemisphereLight('#7fa7ff', '#e8f0ff', 0.55));
  const moonLight = new THREE.DirectionalLight('#bcd4ff', 1.6);
  moonLight.position.set(-120, 160, -120);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.left = -130;
  moonLight.shadow.camera.right = 130;
  moonLight.shadow.camera.top = 130;
  moonLight.shadow.camera.bottom = -130;
  moonLight.shadow.camera.far = 600;
  moonLight.shadow.bias = -0.0005;
  scene.add(moonLight);

  const stars = makeStars();
  scene.add(stars);
  const moon = makeMoon();
  moon.position.set(-170, 150, -380);
  scene.add(moon);
  const aurora = makeAurora({ intensity: 1.15 });
  aurora.position.set(40, 120, -330);
  aurora.rotation.x = 0.15;
  scene.add(aurora);

  scene.add(makeGround());
  scene.add(makeVillage());
  const tree = makeTree();
  tree.scale.setScalar(1.5);
  scene.add(tree);
  scene.add(makeGifts());
  const snow = makeSnow({ count: 5000, area: 320, height: 160, size: 1.2 });
  scene.add(snow);

  const team = makeSleigh();
  team.scale.setScalar(1.1);
  scene.add(team);
  const trail = makeTrail();
  scene.add(trail);
  const path = new THREE.CatmullRomCurve3(
    Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      const r = 95 + Math.sin(a * 3) * 25;
      return new THREE.Vector3(Math.cos(a) * r, 45 + Math.sin(a * 2) * 18, Math.sin(a) * r);
    }),
    true,
  );

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.85, 0.55, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const pointer = pointerTracker();
  const timer = new THREE.Timer();
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  let scroll = 0;

  function onScroll() {
    scroll = Math.min(window.scrollY / window.innerHeight, 2);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize);

  // Clic sur le sapin : l'étoile fait un tour sur elle-même et un toast s'affiche.
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let spin = 0;
  canvas.addEventListener('click', (e) => {
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.intersectObject(tree, true).length > 0) {
      spin = 1;
      window.dispatchEvent(new CustomEvent('alus:ohohoh'));
    }
  });

  let elapsed = 0;
  function frame() {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    elapsed += reducedMotion ? dt * 0.15 : dt;
    const t = elapsed;
    pointer.update(dt);

    // Caméra : lent travelling circulaire, parallaxe souris, et au défilement
    // elle monte vers le ciel pour regarder l'aurore.
    const orbit = t * 0.035;
    const radius = 135 - scroll * 25;
    camera.position.set(
      Math.sin(orbit) * radius + pointer.current.x * 12,
      40 + scroll * 40 - pointer.current.y * 6,
      Math.cos(orbit) * radius,
    );
    lookTarget.set(0, 30 + scroll * 70, 0);
    camera.lookAt(lookTarget);

    const u = (t * 0.018) % 1;
    path.getPointAt(u, tmpA);
    path.getPointAt((u + 0.004) % 1, tmpB);
    team.position.copy(tmpA);
    team.lookAt(tmpB);
    team.rotateY(-Math.PI / 2);
    team.update(t);
    trail.emit(tmpA, 3);
    trail.update(dt);

    stars.update(t);
    aurora.update(t);
    snow.update(t, dt);
    tree.update(t);
    if (spin > 0) {
      spin = Math.max(0, spin - dt * 0.8);
      tree.star.rotation.y += dt * 20 * spin;
      tree.star.scale.setScalar(1 + spin * 0.8);
    }

    composer.render();
    requestAnimationFrame(frame);
  }
  frame();
  document.documentElement.classList.add('webgl-ready');
}

// Lancement, une fois toutes les déclarations du module évaluées.
if (!canvas || !supportsWebGL()) {
  document.documentElement.classList.add('no-webgl');
  const s = document.createElement('script');
  s.src = '/js/snow.js';
  document.body.appendChild(s);
} else {
  start();
}
