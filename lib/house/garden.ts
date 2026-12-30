import * as THREE from "three";
import { featherTexture, glowTexture, grassTexture, leafTexture, seeded } from "./textures";

/** Everything that grows, flies or walks around the house. */
export interface Garden {
  group: THREE.Group;
  /** Tap target. */
  peacock: THREE.Object3D;
  togglePeacock(): boolean;
  /** Turns the people and the far view with the camera. angle is in radians. */
  face(angle: number): void;
  setNight(level: number): void;
  tick(seconds: number, delta: number): void;
}

/** The garden is a round island. Everything that grows stays inside it. */
const ISLAND = { z: 1.4, radius: 12.4, depth: 0.85 };

/** Tree positions: x, z, height, spread. All at the back and the sides, so the front stays open. */
const TREES: [number, number, number, number][] = [
  [-10.4, -3.2, 5.4, 2.1],
  [-6.2, -7.6, 7.4, 2.9],
  [0.6, -8.6, 9.2, 3.3],
  [6.6, -7.4, 7.8, 2.9],
  [10.6, -2.6, 5.8, 2.1],
];

export function createGarden(small: boolean, loader: THREE.TextureLoader): Garden {
  const group = new THREE.Group();
  const rnd = seeded(2024);
  const sway = { value: 0 };

  // Ground: a round lawn with an earth drive that reaches the steps ------------------------
  const groundGeo = new THREE.RingGeometry(0.01, ISLAND.radius, 128, 60).rotateX(-Math.PI / 2).translate(0, 0, ISLAND.z);
  const pos = groundGeo.getAttribute("position");
  const colours = new Float32Array(pos.count * 3);
  const grassA = new THREE.Color(0x6f7d45);
  const grassB = new THREE.Color(0x8b9459);
  const earth = new THREE.Color(0xb98a5c);
  const tone = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const patch = Math.sin(x * 0.42 + Math.sin(z * 0.31) * 2) * Math.cos(z * 0.37 + x * 0.12) * 0.5 + 0.5;
    tone.copy(grassA).lerp(grassB, patch * 0.8 + rnd() * 0.2);
    tone.lerp(earth, driveAmount(x, z) * (0.9 + rnd() * 0.1));
    colours.set([tone.r, tone.g, tone.b], i * 3);
  }
  groundGeo.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true;
  group.add(ground);
  const r = ISLAND.radius;
  const d = ISLAND.depth;
  const rim = [[r, 0], [r + 0.05, -0.08], [r + 0.02, -d * 0.6], [r - 0.12, -d * 0.86], [r - 0.45, -d], [0, -d]].map(([x, y]) => new THREE.Vector2(x, y));
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(rim, 128), new THREE.MeshStandardMaterial({ color: 0xa5673f, roughness: 0.95, side: THREE.DoubleSide }));
  skirt.position.z = ISLAND.z;
  group.add(skirt);
  // A soft shadow on the page under the island.
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.7, r * 2.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0x571217, transparent: true, opacity: 0.3, depthWrite: false }));
  shade.position.set(0, -d - 0.35, ISLAND.z + 0.6);
  shade.renderOrder = -1;
  group.add(shade);

  // Trees -----------------------------------------------------------------------------------
  const leaves = new CardCloud();
  const bark = new THREE.MeshStandardMaterial({ color: 0x6b513b, roughness: 0.95 });
  const limb = (from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number) => {
    const length = from.distanceTo(to);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, length, 8), bark);
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  const density = small ? 0.62 : 1;
  for (const [x, z, height, spread] of TREES) {
    const base = new THREE.Vector3(x, -0.1, z);
    const fork = new THREE.Vector3(x + (rnd() - 0.5) * 1.2, height * 0.42, z + (rnd() - 0.5) * 1.2);
    limb(base, fork, 0.24, 0.15);
    const hue = 0.225 + rnd() * 0.055;
    // A wide, broken crown: many clumps of different sizes instead of one ball.
    const blobs = 11;
    for (let b = 0; b < blobs; b++) {
      const a = (b / blobs) * Math.PI * 2 * 2.6 + rnd() * 0.8;
      const out = spread * (0.12 + (b / blobs) * 0.86);
      const lift = 0.94 - (b / blobs) * 0.3 + (rnd() - 0.5) * 0.12;
      const centre = new THREE.Vector3(x + Math.cos(a) * out, height * lift, z + Math.sin(a) * out);
      if (b % 2 === 0) limb(fork, centre, 0.09, 0.025);
      leaves.blob(centre, spread * (0.27 + rnd() * 0.2), Math.round(92 * density), 0.78, hue, 0.27 + rnd() * 0.05, rnd);
    }
  }
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTexture(), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.78 });
  addSway(leafMat, sway, 0.09);
  const foliage = new THREE.Mesh(leaves.build(), leafMat);
  foliage.castShadow = true;
  group.add(foliage);

  // Grass clumps ----------------------------------------------------------------------------
  const tufts = new CardCloud();
  const wanted = small ? 700 : 1500;
  for (let i = 0, placed = 0; placed < wanted && i < wanted * 6; i++) {
    const a = rnd() * Math.PI * 2;
    const out = Math.sqrt(rnd()) * (ISLAND.radius - 0.35);
    const x = Math.cos(a) * out;
    const z = ISLAND.z + Math.sin(a) * out;
    if (Math.abs(x) < 9.3 && z > -5.6 && z < 9.9) continue;
    if (driveAmount(x, z) > 0.25) continue;
    placed++;
    tufts.tuft(x, z, 0.2 + rnd() * 0.26, 0.2 + rnd() * 0.07, 0.29 + rnd() * 0.12, rnd);
  }
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTexture(), vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
  addSway(grassMat, sway, 0.05);
  const grass = new THREE.Mesh(tufts.build(), grassMat);
    group.add(grass);

  // Fireflies -------------------------------------------------------------------------------
  const count = small ? 34 : 60;
  const flyPos = new Float32Array(count * 3);
  const flySeed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 8.5 + rnd() * 4;
    flyPos.set([Math.cos(a) * r, 0.5 + rnd() * 3.4, Math.sin(a) * r + ISLAND.z], i * 3);
    flySeed[i] = rnd() * 100;
  }
  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute("position", new THREE.BufferAttribute(flyPos, 3));
  flyGeo.setAttribute("seed", new THREE.BufferAttribute(flySeed, 1));
  const flyMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: sway, level: { value: 0 }, map: { value: glowTexture() } },
    vertexShader: /* glsl */ `
      attribute float seed; uniform float time; varying float vPulse;
      void main() {
        vec3 p = position + vec3(sin(time * .5 + seed), sin(time * .8 + seed * 2.) * .5, cos(time * .42 + seed * 1.7)) * .8;
        vPulse = pow(.5 + .5 * sin(time * 1.7 + seed * 5.), 3.);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_PointSize = 620. / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform float level; varying float vPulse;
      void main() { gl_FragColor = vec4(1., .9, .5, clamp(texture2D(map, gl_PointCoord).a * vPulse * level * 1.4, 0., 1.)); }`,
  });
  const flies = new THREE.Points(flyGeo, flyMat);
  flies.frustumCulled = false;
  group.add(flies);

  const bird = createPeacock();
  bird.group.position.set(7.6, 0, 9.4);
  bird.group.rotation.y = -1.1;
  bird.group.scale.setScalar(1.55);
  group.add(bird.group);

  const dancers = createDancers(loader);
  const far = createFarView(small);
  group.add(dancers.group, far);

  return {
    group,
    peacock: bird.group,
    face(angle) {
      dancers.group.rotation.y = angle;
      far.rotation.y = angle * 0.94; // a little behind the camera, so the view shifts as the house turns
    },
    togglePeacock: bird.toggle,
    setNight(level) {
      flyMat.uniforms.level.value = level;
      flies.visible = level > 0.02;
    },
    tick(seconds, delta) {
      sway.value = seconds;
      bird.tick(seconds, delta);
      dancers.tick(seconds);
    },
  };
}

/** Two Kandyan dancers cut from the owner's artwork. They keep to the front left and dance round the house as it turns. */
function createDancers(loader: THREE.TextureLoader) {
  const group = new THREE.Group();
  group.position.z = ISLAND.z;
  const people = [
    { file: "one", ratio: 460 / 778, height: 4.1, angle: -64 },
    { file: "two", ratio: 422 / 1022, height: 4.7, angle: -42 },
  ].map(({ file, ratio, height, angle }) => {
    const map = loader.load(`/art/dancer-${file}.webp`);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const material = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.12, roughness: 1, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide });
    const person = new THREE.Mesh(new THREE.PlaneGeometry(height * ratio, height).translate(0, height / 2, 0), material);
    const a = THREE.MathUtils.degToRad(angle);
    person.position.set(Math.sin(a) * 10.9, 0, Math.cos(a) * 10.9);
    person.castShadow = true;
    group.add(person);
    return person;
  });
  return {
    group,
    tick(seconds: number) {
      people.forEach((person, i) => {
        const beat = seconds * 2.6 + i * 1.7;
        person.position.y = Math.abs(Math.sin(beat)) * 0.09;
        person.rotation.z = Math.sin(beat) * 0.045;
      });
    },
  };
}

/** The view behind the house: a line of trees and the white stupa. It fades out at the bottom, into the page. */
function createFarView(small: boolean): THREE.Group {
  const group = new THREE.Group();
  const rnd = seeded(77);
  const cards = new CardCloud();
  const density = small ? 0.55 : 1;
  for (let i = 0; i < 17; i++) {
    const x = -12.5 + (i / 16) * 33 + (rnd() - 0.5) * 1.6; // stops short on the left, where the words are
    const z = -21 - rnd() * 5;
    const top = 4.6 - smooth(-4, -13, x) * 5 - smooth(3, 8, x) * 4.4 + rnd() * 1.6;
    const hue = 0.235 + rnd() * 0.05;
    cards.blob(new THREE.Vector3(x, top, z), 3.1 + rnd() * 0.8, Math.round(90 * density), 1.5, hue, 0.3 + rnd() * 0.05, rnd);
    cards.blob(new THREE.Vector3(x + 1.2, top - 3.6, z + 1), 3.5, Math.round(80 * density), 1.6, hue, 0.26 + rnd() * 0.04, rnd);
  }
  const leaf = new THREE.MeshStandardMaterial({ map: leafTexture(), vertexColors: true, alphaTest: 0.05, transparent: true, side: THREE.DoubleSide, roughness: 0.85 });
  fadeDown(leaf, 0.42);
  group.add(new THREE.Mesh(cards.build(), leaf));

  const white = new THREE.MeshStandardMaterial({ color: 0xfbf4e6, roughness: 0.9, transparent: true });
  fadeDown(white, 0);
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a441, roughness: 0.4, metalness: 0.35 });
  const dome: [number, number][] = [[8.6, 0], [8.6, 0.7], [8, 0.7], [8, 1.4], [7.4, 1.4], [7.4, 2.1]];
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * 1.42;
    dome.push([Math.cos(a) * 6.9, 2.1 + Math.sin(a) * 7]);
  }
  const stupa = new THREE.Group();
  const part = (g: THREE.BufferGeometry, m: THREE.Material, y: number) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.y = y;
    stupa.add(mesh);
  };
  part(new THREE.LatheGeometry(dome.map(([x, y]) => new THREE.Vector2(x, y)), 72), white, 0);
  part(new THREE.BoxGeometry(3.3, 1.7, 3.3), white, 9.7);
  part(new THREE.BoxGeometry(3.8, 0.28, 3.8), white, 10.6);
  part(new THREE.CylinderGeometry(1.15, 1.3, 1, 32), white, 11.2);
  part(new THREE.CylinderGeometry(0.2, 1.35, 4.2, 32), white, 13.8);
  part(new THREE.ConeGeometry(0.24, 1.3, 16), gold, 16.5);
  stupa.position.set(11, -0.9, -36);
  stupa.scale.setScalar(0.86);
  stupa.rotation.y = 0.35;
  group.add(stupa);
  return group;
}

/** Fades a material out towards the ground, and thins the edge of leaf cards the way alphaTest would. */
function fadeDown(material: THREE.Material, cut: number) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vHigh;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vHigh = (modelMatrix * vec4(position, 1.)).y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vHigh;")
      .replace("#include <alphatest_fragment>", `diffuseColor.a = ${cut > 0 ? `smoothstep(${cut.toFixed(2)} - .1, ${cut.toFixed(2)} + .1, diffuseColor.a)` : "1."} * smoothstep(-3.6, 0.6, vHigh);\n#include <alphatest_fragment>`);
  };
}

/** 1 on the red earth in front of the steps, fading to 0 on the grass. */
function driveAmount(x: number, z: number): number {
  const centre = -1.5 + Math.sin(z * 0.16) * 3.2;
  const width = z < 15 ? 7.5 : 4.2;
  const side = 1 - smooth(width - 2.2, width + 0.8, Math.abs(x - centre));
  return side * smooth(8.2, 10.2, z);
}

function smooth(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function addSway(material: THREE.Material, time: { value: number }, amount: number) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.swayTime = time;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float flex;\nuniform float swayTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        transformed.x += sin(swayTime * 1.1 + position.x * .7 + position.z * .5) * flex * ${amount.toFixed(3)};
        transformed.z += cos(swayTime * .9 + position.z * .8) * flex * ${amount.toFixed(3)};`,
      );
  };
}

/** Collects many flat leaf cards into one mesh. Normals point out from each clump so it shades like a round bush. */
class CardCloud {
  private position: number[] = [];
  private normal: number[] = [];
  private uv: number[] = [];
  private colour: number[] = [];
  private flex: number[] = [];
  private index: number[] = [];

  blob(centre: THREE.Vector3, radius: number, cards: number, size: number, hue: number, light: number, rnd: () => number) {
    const n = new THREE.Vector3();
    const u = new THREE.Vector3();
    const v = new THREE.Vector3();
    const c = new THREE.Color();
    for (let i = 0; i < cards; i++) {
      n.set(rnd() - 0.5, rnd() - 0.38, rnd() - 0.5).normalize();
      const r = radius * (0.55 + rnd() * 0.45);
      const p = n.clone().multiplyScalar(r).multiply(new THREE.Vector3(1, 0.78, 1)).add(centre);
      // Cards face every way. Lying flat on the clump makes the edges look combed.
      u.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
      v.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(u).normalize();
      const depth = 0.62 + 0.38 * ((r / radius - 0.55) / 0.45) + n.y * 0.16;
      c.setHSL(hue + (rnd() - 0.5) * 0.04, 0.36, light * 1.75 * depth + rnd() * 0.05);
      this.card(p, u, v, size * (0.75 + rnd() * 0.5), n, c, 1);
    }
  }

  tuft(x: number, z: number, height: number, hue: number, light: number, rnd: () => number) {
    const up = new THREE.Vector3(0, 1, 0);
    const c = new THREE.Color().setHSL(hue, 0.34, light * 1.55);
    const turn = rnd() * Math.PI;
    for (const a of [turn, turn + Math.PI / 2]) {
      const start = this.position.length / 3;
      const dx = Math.cos(a) * height * 0.62;
      const dz = Math.sin(a) * height * 0.62;
      this.position.push(x - dx, -0.03, z - dz, x + dx, -0.03, z + dz, x + dx, height, z + dz, x - dx, height, z - dz);
      this.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let i = 0; i < 4; i++) {
        this.normal.push(up.x, up.y, up.z);
        const shade = i < 2 ? 0.82 : 1.05;
        this.colour.push(c.r * shade, c.g * shade, c.b * shade);
        this.flex.push(i < 2 ? 0 : 1);
      }
      this.index.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
  }

  private card(p: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3, size: number, n: THREE.Vector3, c: THREE.Color, flex: number) {
    const start = this.position.length / 3;
    const h = size / 2;
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      this.position.push(p.x + (u.x * su + v.x * sv) * h, p.y + (u.y * su + v.y * sv) * h, p.z + (u.z * su + v.z * sv) * h);
      this.normal.push(n.x, n.y, n.z);
      this.uv.push((su + 1) / 2, (sv + 1) / 2);
      this.colour.push(c.r, c.g, c.b);
      this.flex.push(flex);
    }
    this.index.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.colour, 3));
    g.setAttribute("flex", new THREE.Float32BufferAttribute(this.flex, 1));
    g.setIndex(this.index);
    return g;
  }
}

/** A peacock on the lawn. Tap it and the tail opens. It faces +z before it is turned. */
function createPeacock() {
  const group = new THREE.Group();
  const blue = new THREE.MeshPhysicalMaterial({ color: 0x0c37c4, roughness: 0.35, sheen: 1, sheenColor: new THREE.Color(0x18d3c8), sheenRoughness: 0.4 });
  const wing = new THREE.MeshStandardMaterial({ color: 0x8b7a5a, roughness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x4b4038, roughness: 0.7 });
  const pale = new THREE.MeshStandardMaterial({ color: 0xf3f0e6, roughness: 0.7 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const body = add(new THREE.SphereGeometry(0.2, 24, 18), blue, 0, 0.62, 0);
  body.scale.set(0.9, 0.95, 1.5);
  body.rotation.x = -0.35;
  for (const s of [-1, 1]) {
    const w = add(new THREE.SphereGeometry(0.17, 18, 12), wing, s * 0.12, 0.62, -0.09);
    w.scale.set(0.42, 0.72, 1.5);
    const leg = add(new THREE.CylinderGeometry(0.014, 0.014, 0.46, 6), dark, s * 0.08, 0.23, 0.02);
    leg.rotation.x = 0.06;
    add(new THREE.BoxGeometry(0.05, 0.015, 0.14), dark, s * 0.08, 0.01, 0.05);
  }

  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.7, 0.2);
  group.add(neckGroup);
  const curve = new THREE.CatmullRomCurve3([[0, -0.06, -0.03], [0, 0.12, 0.09], [0, 0.32, 0.08], [0, 0.5, 0.1]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const neckGeo = new THREE.TubeGeometry(curve, 20, 1, 14);
  const np = neckGeo.getAttribute("position");
  for (let ring = 0; ring <= 20; ring++) {
    const c = curve.getPointAt(ring / 20);
    const r = THREE.MathUtils.lerp(0.125, 0.044, Math.pow(ring / 20, 0.7));
    for (let j = 0; j <= 14; j++) {
      const i = ring * 15 + j;
      np.setXYZ(i, c.x + (np.getX(i) - c.x) * r, c.y + (np.getY(i) - c.y) * r, c.z + (np.getZ(i) - c.z) * r);
    }
  }
  neckGeo.computeVertexNormals();
  add(neckGeo, blue, 0, 0, 0, neckGroup);
  const head = add(new THREE.SphereGeometry(0.062, 16, 12), blue, 0, 0.53, 0.115, neckGroup);
  head.scale.set(0.8, 0.9, 1.15);
  const beak = add(new THREE.ConeGeometry(0.02, 0.085, 8), dark, 0, 0.525, 0.21, neckGroup);
  beak.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.017, 8, 6), pale, s * 0.044, 0.54, 0.14, neckGroup);
  for (let i = 0; i < 6; i++) {
    const quill = new THREE.Group();
    quill.position.set(0, 0.575, 0.09);
    quill.rotation.set(-0.75 + i * 0.22, 0, 0);
    add(new THREE.CylinderGeometry(0.003, 0.003, 0.12, 4), dark, 0, 0.06, 0, quill);
    add(new THREE.SphereGeometry(0.014, 8, 6), blue, 0, 0.125, 0, quill);
    neckGroup.add(quill);
  }

  // Tail: closed it trails on the grass, open it stands up as a fan.
  const featherMat = new THREE.MeshStandardMaterial({ map: featherTexture(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.2 });
  const featherGeo = new THREE.PlaneGeometry(0.3, 1.5, 1, 6);
  featherGeo.translate(0, 0.75, 0);
  const plumes: { holder: THREE.Group; angle: number; closed: number }[] = [];
  const rows = [{ n: 23, size: 1 }, { n: 19, size: 0.78 }, { n: 15, size: 0.56 }];
  rows.forEach(({ n, size }, row) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) - 0.5;
      const holder = new THREE.Group();
      holder.position.set(0, 0.66, -0.2 + row * 0.015);
      const mesh = new THREE.Mesh(featherGeo, featherMat);
      mesh.scale.setScalar(size);
      mesh.castShadow = row === 0;
      holder.add(mesh);
      group.add(holder);
      plumes.push({ holder, angle: t * Math.PI * 1.16, closed: t * 0.32 });
    }
  });

  let target = 0;
  let open = 0;
  const pose = (seconds: number) => {
    const e = open * open * (3 - 2 * open);
    for (const { holder, angle, closed } of plumes) {
      const spread = THREE.MathUtils.lerp(closed, angle, e);
      const shiver = Math.sin(seconds * 9 + angle * 4) * 0.012 * e;
      // Lean back from upright (0) to trailing behind and slightly down.
      holder.rotation.set(THREE.MathUtils.lerp(-1.98, -0.16, e), 0, -spread + shiver, "XZY");
    }
  };
  pose(0);

  return {
    group,
    toggle() {
      target = target ? 0 : 1;
      return target === 1;
    },
    tick(seconds: number, delta: number) {
      open += (target - open) * Math.min(1, delta * 2.6);
      pose(seconds);
      neckGroup.rotation.y = Math.sin(seconds * 0.6) * 0.35;
      neckGroup.rotation.x = Math.sin(seconds * 0.9) * 0.05;
    },
  };
}
