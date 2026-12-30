import * as THREE from "three";
import { corrugationTexture, curtainTexture, doorTexture, glowTexture, tileTexture } from "./textures";

/**
 * The Lakvila house, modelled from the owner's photos. Units are metres.
 * The front faces +z. The brick body sits inside a veranda that wraps the front and both sides.
 */
export interface Building {
  group: THREE.Group;
  /** 0 is off, 1 is fully lit. */
  setLamps(level: number): void;
  tick(seconds: number): void;
}

export const FLOOR = 0.45;
const BODY = { x: 5, back: -5, front: 3.5 };
const EDGE = { x: 8.8, back: -5, front: 7.2 };
const WALL_TOP = FLOOR + 3.0;
const EAVE_TOP = FLOOR + 2.55;

type Vec3 = [number, number, number];

export function createBuilding(loader: THREE.TextureLoader): Building {
  const group = new THREE.Group();
  const spinners: THREE.Object3D[] = [];
  const pointLights: { light: THREE.PointLight; power: number }[] = [];
  const glows: THREE.SpriteMaterial[] = [];

  // Materials -------------------------------------------------------------------------------
  const brickMap = loader.load("/textures/brick.webp");
  const brickBump = loader.load("/textures/brick-height.webp");
  brickMap.colorSpace = THREE.SRGBColorSpace;
  for (const t of [brickMap, brickBump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  const brick = new THREE.MeshStandardMaterial({ map: brickMap, bumpMap: brickBump, bumpScale: 2.2, roughness: 0.62, color: 0xf3dcae });
  const plaster = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.75 });
  const redPaint = new THREE.MeshStandardMaterial({ color: 0x96392c, roughness: 0.5 });
  const redDark = new THREE.MeshStandardMaterial({ color: 0x74251f, roughness: 0.5 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x5b2c16, roughness: 0.55 });
  const chairWood = new THREE.MeshStandardMaterial({ color: 0x8a4c22, roughness: 0.55 });
  const beam = new THREE.MeshStandardMaterial({ color: 0x3a1c14, roughness: 0.7 });
  const black = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.45, metalness: 0.3 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x4a4e50, roughness: 0.85 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });

  const ridges = corrugationTexture();
  const roofRed = new THREE.MeshStandardMaterial({ color: 0xa6452f, roughness: 0.66, metalness: 0, map: ridges });
  const roofUnder = new THREE.MeshStandardMaterial({ color: 0xd9cfc4, roughness: 0.9, map: ridges, side: THREE.BackSide });

  const tiles = tileTexture();
  tiles.repeat.set(0.5, 0.5);
  const floorMat = new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.38 });

  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, [x, y, z]: Vec3, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number, material: THREE.Material, at: Vec3, parent?: THREE.Object3D) =>
    add(new THREE.BoxGeometry(w, h, d), material, at, parent);

  /** Makes brick courses the same real size on every wall. */
  const scaleBrick = (geometry: THREE.BufferGeometry, w: number, h: number) => {
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 2, (uv.getY(i) * h) / 1.85);
    return geometry;
  };

  // Floor and the red steps -----------------------------------------------------------------
  const floorGeo = new THREE.PlaneGeometry(EDGE.x * 2, EDGE.front - EDGE.back);
  const floorUv = floorGeo.getAttribute("uv");
  for (let i = 0; i < floorUv.count; i++) floorUv.setXY(i, floorUv.getX(i) * 17.6 * 0.9, floorUv.getY(i) * 12.2 * 0.9);
  floorGeo.rotateX(-Math.PI / 2);
  const floor = add(floorGeo, floorMat, [0, FLOOR + 0.004, (EDGE.front + EDGE.back) / 2]);
  floor.castShadow = false;
  box(EDGE.x * 2, FLOOR, EDGE.front - EDGE.back, redPaint, [0, FLOOR / 2, (EDGE.front + EDGE.back) / 2]);
  box(EDGE.x * 2, 0.3, 1.15, redPaint, [0, 0.15, EDGE.front + 0.575]);
  box(12.4, 0.15, 1.2, redPaint, [2.6, 0.075, EDGE.front + 1.75]);

  // Brick body ------------------------------------------------------------------------------
  const bodyDepth = BODY.front - BODY.back;
  const bodyMid = (BODY.front + BODY.back) / 2;
  const wallHeight = WALL_TOP - FLOOR + 0.1;
  const wall = (w: number, at: Vec3, turn: number) => {
    const mesh = add(scaleBrick(new THREE.PlaneGeometry(w, wallHeight), w, wallHeight), brick, at);
    mesh.rotation.y = turn;
    return mesh;
  };
  wall(BODY.x * 2, [0, FLOOR + wallHeight / 2, BODY.front], 0);
  wall(bodyDepth, [BODY.x, FLOOR + wallHeight / 2, bodyMid], Math.PI / 2);
  wall(bodyDepth, [-BODY.x, FLOOR + wallHeight / 2, bodyMid], -Math.PI / 2);
  wall(BODY.x * 2, [0, FLOOR + wallHeight / 2, BODY.back], Math.PI);
  // A solid core, so light and shadow never leak through the thin walls.
  box(BODY.x * 2 - 0.1, wallHeight - 0.05, bodyDepth - 0.1, beam, [0, FLOOR + wallHeight / 2, bodyMid]);
  box(BODY.x * 2 + 0.06, 0.24, bodyDepth + 0.06, redDark, [0, FLOOR + 0.12, bodyMid]);

  // Gable -----------------------------------------------------------------------------------
  const ridgeY = WALL_TOP + 2.0;
  const gable = new THREE.Shape([new THREE.Vector2(-5.6, 0), new THREE.Vector2(5.6, 0), new THREE.Vector2(0, 1.86)]);
  const gableGeo = new THREE.ShapeGeometry(gable);
  const gableUv = gableGeo.getAttribute("uv");
  for (let i = 0; i < gableUv.count; i++) gableUv.setXY(i, gableUv.getX(i) / 2, gableUv.getY(i) / 1.85);
  const gableBrick = brick.clone();
  gableBrick.color.set(0xffe9b8);
  add(gableGeo, gableBrick, [0, WALL_TOP + 0.06, BODY.front + 0.35]);
  const back = add(gableGeo, brick, [0, WALL_TOP + 0.06, BODY.back]);
  back.rotation.y = Math.PI;

  // Roofs -----------------------------------------------------------------------------------
  /** One sloping sheet from four corners. Corrugation runs down the slope. */
  const sheet = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, along: number) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    const n = along / 0.18 / 4;
    geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, n, 0, n, 1, 0, 0, n, 1, 0, 1], 2));
    geo.computeVertexNormals();
    add(geo, roofRed, [0, 0, 0]);
    const under = add(geo, roofUnder, [0, -0.012, 0]);
    under.castShadow = false;
  };
  const inTop = WALL_TOP + 0.02;
  const inner = { x: BODY.x + 0.02, front: BODY.front + 0.02 };
  const over = 0.25;
  const ox = EDGE.x + over;
  const of = EDGE.front + over;
  sheet([-ox, EAVE_TOP, of], [ox, EAVE_TOP, of], [inner.x, inTop, inner.front], [-inner.x, inTop, inner.front], 18);
  sheet([ox, EAVE_TOP, of], [ox, EAVE_TOP, EDGE.back], [inner.x, inTop, EDGE.back], [inner.x, inTop, inner.front], 12);
  sheet([-ox, EAVE_TOP, EDGE.back], [-ox, EAVE_TOP, of], [-inner.x, inTop, inner.front], [-inner.x, inTop, EDGE.back], 12);

  const roofFront = BODY.front + 1.15;
  const roofBack = BODY.back - 0.4;
  const halfSpan = 6.35;
  const eaveY = WALL_TOP - 0.1;
  sheet([halfSpan, eaveY, roofFront], [halfSpan, eaveY, roofBack], [0, ridgeY, roofBack], [0, ridgeY, roofFront], 9);
  sheet([-halfSpan, eaveY, roofBack], [-halfSpan, eaveY, roofFront], [0, ridgeY, roofFront], [0, ridgeY, roofBack], 9);

  // Barge boards on the gable, the ridge cap, and the long red fascia round the veranda.
  const slope = Math.atan2(ridgeY - eaveY, halfSpan);
  const slopeLength = Math.hypot(ridgeY - eaveY, halfSpan);
  for (const side of [-1, 1]) {
    for (const [offset, height, material] of [[0, 0.3, redPaint], [0.12, 0.1, redDark]] as const) {
      const board = box(slopeLength + 0.1, height, 0.09, material, [side * halfSpan * 0.5, (ridgeY + eaveY) / 2 + 0.02 + offset, roofFront + 0.05 + offset * 0.4]);
      board.rotation.z = -side * slope;
    }
    const gutter = box(0.12, 0.2, roofFront - roofBack, redPaint, [side * halfSpan, eaveY + 0.02, (roofFront + roofBack) / 2]);
    gutter.castShadow = false;
  }
  box(0.34, 0.09, roofFront - roofBack + 0.12, redDark, [0, ridgeY + 0.03, (roofFront + roofBack) / 2]);
  for (const [dy, h, out, material] of [[0, 0.24, 0, redPaint], [0.15, 0.09, 0.05, redDark]] as const) {
    box(ox * 2 + 0.1 + out, h, 0.1 + out, material, [0, EAVE_TOP + dy - 0.05, of]);
    for (const side of [-1, 1]) box(0.1 + out, h, of - EDGE.back, material, [side * ox, EAVE_TOP + dy - 0.05, (of + EDGE.back) / 2]);
  }

  // Dark rafters and purlins under the sheets.
  const rafter = (from: THREE.Vector3, to: THREE.Vector3, thick = 0.075) => {
    const mesh = box(thick, thick * 1.5, from.distanceTo(to), beam, [0, 0, 0]);
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.lookAt(to);
    mesh.castShadow = false;
  };
  const drop = 0.09;
  for (let x = -4.8; x <= 4.81; x += 1.2) rafter(new THREE.Vector3(x, inTop - drop, inner.front), new THREE.Vector3(x, EAVE_TOP - drop, of));
  for (const side of [-1, 1]) {
    for (let z = -4.8; z <= 3.4; z += 1.15) rafter(new THREE.Vector3(side * inner.x, inTop - drop, z), new THREE.Vector3(side * ox, EAVE_TOP - drop, z));
    rafter(new THREE.Vector3(side * inner.x, inTop - drop, inner.front), new THREE.Vector3(side * ox, EAVE_TOP - drop, of), 0.11);
    for (const t of [0.35, 0.7]) {
      const y = inTop + (EAVE_TOP - inTop) * t - 0.05;
      rafter(new THREE.Vector3(side * (inner.x + (ox - inner.x) * t), y, EDGE.back), new THREE.Vector3(side * (inner.x + (ox - inner.x) * t), y, inner.front + (of - inner.front) * t), 0.06);
    }
  }
  for (const t of [0.35, 0.7]) {
    const y = inTop + (EAVE_TOP - inTop) * t - 0.05;
    const x = inner.x + (ox - inner.x) * t;
    const z = inner.front + (of - inner.front) * t;
    rafter(new THREE.Vector3(-x, y, z), new THREE.Vector3(x, y, z), 0.06);
  }

  // White round columns ---------------------------------------------------------------------
  const columnGeo = new THREE.CylinderGeometry(0.17, 0.17, EAVE_TOP - FLOOR, 28);
  const columnY = (EAVE_TOP + FLOOR) / 2;
  for (const x of [-8.4, -2.9, 2.9, 8.4]) add(columnGeo, plaster, [x, columnY, 6.85]);
  for (const side of [-1, 1]) for (const z of [3.2, -0.6, -4.4]) add(columnGeo, plaster, [side * 8.4, columnY, z]);

  // Doors and windows -----------------------------------------------------------------------
  const doorMat = new THREE.MeshStandardMaterial({ map: doorTexture(), roughness: 0.5 });
  const curtain = curtainTexture();
  const paneMat = new THREE.MeshStandardMaterial({ map: curtain, emissiveMap: curtain, emissive: 0xffa94d, emissiveIntensity: 0, roughness: 0.25 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9983a, roughness: 0.3, metalness: 0.8 });

  const surround = (parent: THREE.Object3D, w: number, h: number, sill: boolean) => {
    const t = 0.13;
    box(t, h + t, 0.1, plaster, [-(w + t) / 2, (h + t) / 2, 0.05], parent);
    box(t, h + t, 0.1, plaster, [(w + t) / 2, (h + t) / 2, 0.05], parent);
    box(w + t * 2, t, 0.1, plaster, [0, h + t / 2, 0.05], parent);
    if (sill) box(w + t * 2, t, 0.13, plaster, [0, -t / 2, 0.06], parent);
  };
  const door = (x: number) => {
    const d = new THREE.Group();
    d.position.set(x, FLOOR, BODY.front);
    surround(d, 0.96, 2.35, false);
    box(0.96, 2.0, 0.06, doorMat, [0, 1.0, 0.03], d);
    box(0.96, 0.07, 0.09, wood, [0, 2.03, 0.045], d);
    add(new THREE.PlaneGeometry(0.88, 0.26), paneMat, [0, 2.2, 0.035], d);
    box(0.04, 0.22, 0.06, brass, [0.38, 1.02, 0.08], d);
    box(1.0, 0.02, 0.62, black, [0, 0.015, 0.75], d);
    group.add(d);
  };
  const window_ = (x: number, z: number, turn: number, w: number, panes: number) => {
    const h = 1.72;
    const g = new THREE.Group();
    g.position.set(x, FLOOR + 0.82, z);
    g.rotation.y = turn;
    surround(g, w, h, true);
    add(new THREE.PlaneGeometry(w, h), paneMat, [0, h / 2, 0.02], g);
    for (let i = 0; i <= panes; i++) box(0.075, h, 0.07, wood, [-w / 2 + (w / panes) * i, h / 2, 0.04], g);
    for (const y of [0.04, 0.55, 1.24, h - 0.04]) box(w, y === 0.55 ? 0.035 : 0.07, 0.07, wood, [0, y, 0.04], g);
    group.add(g);
  };
  window_(-3.75, BODY.front, 0, 1.5, 3);
  door(-1.65);
  door(0.85);
  window_(3.35, BODY.front, 0, 2.2, 3);
  window_(BODY.x, -0.8, Math.PI / 2, 1.1, 2);
  window_(-BODY.x, -0.8, -Math.PI / 2, 1.1, 2);

  // Pendant lamps ---------------------------------------------------------------------------
  const glow = glowTexture();
  const shadeGeo = new THREE.LatheGeometry(
    [[0.05, 0.25], [0.06, 0.19], [0.13, 0.17], [0.22, 0.1], [0.255, 0], [0.265, -0.02]].map(([x, y]) => new THREE.Vector2(x, y)),
    28,
  );
  const shadeOut = new THREE.MeshStandardMaterial({ color: 0x17140f, roughness: 0.35, metalness: 0.4 });
  const shadeIn = new THREE.MeshStandardMaterial({ color: 0xd9a21c, roughness: 0.35, metalness: 0.5, side: THREE.BackSide, emissive: 0xffa21f, emissiveIntensity: 0 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
  const bulbGeo = new THREE.SphereGeometry(0.06, 12, 10);
  const lamp = (x: number, z: number, roofY: number) => {
    const y = FLOOR + 2.02;
    const cord = add(new THREE.CylinderGeometry(0.008, 0.008, roofY - y - 0.2, 5), black, [x, (roofY + y + 0.2) / 2, z]);
    cord.castShadow = false;
    add(shadeGeo, shadeOut, [x, y, z]).castShadow = false;
    add(shadeGeo, shadeIn, [x, y - 0.004, z]).castShadow = false;
    add(bulbGeo, bulbMat, [x, y + 0.02, z]).castShadow = false;
    const material = new THREE.SpriteMaterial({ map: glow, color: 0xffb347, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
    const sprite = new THREE.Sprite(material);
    sprite.scale.setScalar(1.5);
    sprite.position.set(x, y - 0.02, z);
    group.add(sprite);
    glows.push(material);
  };
  const midSlope = (inTop + EAVE_TOP) / 2;
  lamp(-2.7, 5.3, midSlope);
  lamp(2.6, 5.3, midSlope);
  for (const side of [-1, 1]) for (const z of [4.4, 1.1, -2.6]) lamp(side * 6.9, z, midSlope);

  const pointLight = (at: Vec3, colour: number, power: number, distance: number) => {
    const light = new THREE.PointLight(colour, 0, distance, 1.8);
    light.position.set(...at);
    group.add(light);
    pointLights.push({ light, power });
  };
  pointLight([-2.7, FLOOR + 1.9, 5.3], 0xffc98a, 15, 10);
  pointLight([2.6, FLOOR + 1.9, 5.3], 0xffc98a, 15, 10);
  pointLight([6.9, FLOOR + 1.9, 1.4], 0xffc98a, 17, 11);
  pointLight([-6.9, FLOOR + 1.9, 1.4], 0xffc98a, 17, 11);

  // Ceiling fans ----------------------------------------------------------------------------
  const fan = (x: number, z: number) => {
    const f = new THREE.Group();
    f.position.set(x, FLOOR + 2.28, z);
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8), white, [0, 0.2, 0], f).castShadow = false;
    add(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 20), white, [0, 0, 0], f).castShadow = false;
    const blades = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Group();
      arm.rotation.y = (i * Math.PI * 2) / 3;
      const blade = box(0.62, 0.012, 0.13, white, [0.42, 0, 0], arm);
      blade.rotation.x = 0.16;
      blade.castShadow = false;
      blades.add(arm);
    }
    f.add(blades);
    group.add(f);
    spinners.push(blades);
  };
  fan(5.2, 5.4);
  fan(-5.2, 5.4);
  fan(6.9, -0.7);
  fan(-6.9, -0.7);

  // Tall wooden chairs ----------------------------------------------------------------------
  const chair = (x: number, z: number, turn: number) => {
    const c = new THREE.Group();
    c.position.set(x, FLOOR, z);
    c.rotation.y = turn;
    for (const lx of [-0.2, 0.2]) {
      const backLeg = box(0.045, 1.02, 0.045, chairWood, [lx, 0.51, -0.2], c);
      backLeg.rotation.x = -0.08;
      const frontLeg = box(0.045, 0.66, 0.045, chairWood, [lx, 0.33, 0.2], c);
      frontLeg.rotation.x = 0.06;
      box(0.05, 0.035, 0.5, chairWood, [lx * 1.12, 0.88, -0.02], c);
      box(0.035, 0.24, 0.035, chairWood, [lx * 1.12, 0.77, 0.18], c);
    }
    box(0.46, 0.045, 0.44, chairWood, [0, 0.65, 0], c);
    for (const y of [0.8, 0.9, 1.0]) box(0.42, 0.055, 0.03, chairWood, [0, y, -0.25], c);
    for (const y of [0.18, 0.36]) box(0.4, 0.035, 0.03, chairWood, [0, y, 0.2], c);
    group.add(c);
  };
  for (const x of [-4.5, -3.75, -2.95]) chair(x, 3.98, 0);
  for (const x of [2.7, 4.3]) chair(x, 3.98, 0);
  for (let i = 0; i < 6; i++) chair(5.5, 2.6 - i * 0.72, Math.PI / 2);
  for (let i = 0; i < 4; i++) chair(-5.5, 2.4 - i * 0.78, -Math.PI / 2);

  // The lit water feature between the two doors ---------------------------------------------
  const f = new THREE.Group();
  f.position.set(-0.4, FLOOR, 3.95);
  box(0.86, 0.09, 0.66, stone, [0, 0.045, 0], f);
  box(0.7, 0.08, 0.54, stone, [0, 0.13, 0], f);
  box(0.46, 0.3, 0.4, stone, [0, 0.31, 0], f);
  box(0.66, 0.07, 0.46, stone, [0.04, 0.49, 0], f);
  box(0.2, 0.98, 0.32, stone, [0.24, 0.98, -0.05], f);
  box(0.3, 0.42, 0.2, stone, [0.02, 1.26, -0.12], f);
  box(1.02, 0.045, 0.5, new THREE.MeshStandardMaterial({ color: 0x26292b, roughness: 0.18 }), [0.05, 1.5, 0], f);
  box(0.4, 0.05, 0.3, stone, [0.04, 0.86, 0.02], f);
  const bowlGeo = new THREE.LatheGeometry([[0, 0], [0.16, 0.01], [0.27, 0.07], [0.335, 0.17], [0.31, 0.17], [0.24, 0.09], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
  const water = (colour: number) => new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.45, roughness: 0.12 });
  const blueWater = water(0x2f7f9c);
  const greenWater = water(0x3f9a80);
  const bowl = (at: Vec3, size: number, material: THREE.Material) => {
    add(bowlGeo, stone, at, f).scale.setScalar(size);
    const surface = add(new THREE.CircleGeometry(0.3 * size, 28), material, [at[0], at[1] + 0.145 * size, at[2]], f);
    surface.rotation.x = -Math.PI / 2;
  };
  bowl([-0.1, 0.53, 0.1], 1.08, blueWater);
  bowl([-0.02, 0.9, 0.12], 0.44, greenWater);
  bowl([-0.13, 1.14, 0.08], 0.5, water(0x74c9ff));
  const fall = new THREE.MeshBasicMaterial({ color: 0xc8f4ff, transparent: true, opacity: 0.55 });
  for (const [x, y, h] of [[-0.12, 1.32, 0.2], [-0.05, 1.06, 0.2], [-0.1, 0.8, 0.24]] as const) add(new THREE.CylinderGeometry(0.012, 0.018, h, 8), fall, [x, y, 0.14], f).castShadow = false;
  // A lotus and a small oil lamp on the shelf.
  const petal = new THREE.SphereGeometry(0.075, 10, 8);
  petal.scale(0.45, 1, 0.22);
  petal.translate(0, 0.07, 0);
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xf0527d, roughness: 0.6 });
  for (const [count, lean, size] of [[9, 0.95, 1.1], [7, 0.55, 1]] as const) {
    for (let i = 0; i < count; i++) {
      const holder = new THREE.Group();
      holder.position.set(0, 1.525, 0.04);
      holder.rotation.y = (i / count) * Math.PI * 2;
      const mesh = new THREE.Mesh(petal, petalMat);
      mesh.rotation.x = lean;
      mesh.scale.setScalar(size);
      holder.add(mesh);
      f.add(holder);
    }
  }
  group.add(f);
  const waterLights = [new THREE.PointLight(0x5fb6d6, 0.8, 3.2, 1.6), new THREE.PointLight(0x74d6b4, 0.5, 2.2, 1.6)];
  waterLights[0].position.set(-0.5, FLOOR + 0.85, 4.35);
  waterLights[1].position.set(-0.42, FLOOR + 1.15, 4.25);
  group.add(...waterLights);

  // Snake plants at the ends of the steps ---------------------------------------------------
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f7a35, roughness: 0.6, side: THREE.DoubleSide });
  const leafGeo = new THREE.ConeGeometry(0.055, 0.85, 5, 1);
  leafGeo.scale(1, 1, 0.35);
  leafGeo.translate(0, 0.42, 0);
  for (const [px, py, pz] of [[-6.6, 0.3, 7.75], [8.2, 0.3, 7.75]] as const) {
    const pot = new THREE.Group();
    pot.position.set(px, py, pz);
    add(new THREE.CylinderGeometry(0.24, 0.17, 0.32, 24), black, [0, 0.16, 0], pot);
    for (let i = 0; i < 7; i++) {
      const leaf = add(leafGeo, leafMat, [Math.cos(i * 2.4) * 0.07, 0.28, Math.sin(i * 2.4) * 0.07], pot);
      leaf.rotation.set(Math.sin(i * 2.4) * 0.22, i, -Math.cos(i * 2.4) * 0.22);
      leaf.scale.setScalar(0.7 + (i % 3) * 0.2);
    }
    group.add(pot);
  }

  return {
    group,
    setLamps(level) {
      paneMat.emissiveIntensity = level * 0.85;
      shadeIn.emissiveIntensity = level * 1.8;
      bulbMat.color.setRGB(0.55 + level * 1.6, 0.5 + level * 1.15, 0.42 + level * 0.45);
      for (const g of glows) g.opacity = level * 0.62;
      for (const { light, power } of pointLights) light.intensity = level * power;
      waterLights[0].intensity = 0.3 + level * 1.5;
      waterLights[1].intensity = 0.2 + level * 0.8;
    },
    tick(seconds) {
      for (const s of spinners) s.rotation.y = seconds * 3.4;
      blueWater.emissiveIntensity = 1.5 + Math.sin(seconds * 2.1) * 0.25;
      greenWater.emissiveIntensity = 1.5 + Math.sin(seconds * 2.7 + 1) * 0.25;
    },
  };
}
