import * as THREE from "three";

/** Small seeded random generator, so the garden grows the same way on every visit. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  const ctx = el.getContext("2d");
  if (!ctx) throw new Error("2D canvas is not available");
  return [el, ctx];
}

function toTexture(el: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(el);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** The brown stone look tiles on the veranda. */
export function tileTexture(): THREE.CanvasTexture {
  const [el, c] = canvas(512, 512);
  const rnd = seeded(11);
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      const l = 58 + rnd() * 7;
      c.fillStyle = `hsl(${20 + rnd() * 5} 24% ${l}%)`;
      c.fillRect(x * 256, y * 256, 256, 256);
    }
  }
  for (let i = 0; i < 260; i++) {
    c.strokeStyle = `hsla(16 30% ${rnd() > 0.5 ? 74 : 34}% / ${0.08 + rnd() * 0.16})`;
    c.lineWidth = 1 + rnd() * 4;
    c.beginPath();
    let x = rnd() * 512;
    let y = rnd() * 512;
    c.moveTo(x, y);
    for (let j = 0; j < 4; j++) {
      x += 10 + rnd() * 30;
      y += (rnd() - 0.6) * 30;
      c.lineTo(x, y);
    }
    c.stroke();
  }
  c.strokeStyle = "rgba(70,48,38,.75)";
  c.lineWidth = 3;
  for (const p of [0, 256, 512]) {
    c.beginPath();
    c.moveTo(p, 0);
    c.lineTo(p, 512);
    c.moveTo(0, p);
    c.lineTo(512, p);
    c.stroke();
  }
  return toTexture(el, true);
}

/**
 * Light and dark bands that read as corrugated sheet. Painted, not bumped: a bump map tilts the
 * surface enough for the veranda lamps to shine through the roof.
 */
export function corrugationTexture(): THREE.CanvasTexture {
  const [el, c] = canvas(64, 4);
  const g = c.createLinearGradient(0, 0, 64, 0);
  for (let i = 0; i <= 16; i++) {
    const v = Math.round(206 + 49 * Math.cos((i / 16) * Math.PI * 2));
    g.addColorStop(i / 16, `rgb(${v},${v},${v})`);
  }
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 4);
  return toTexture(el, true);
}

/** White curtains with grey leaves and small red flowers, as in the rooms. */
export function curtainTexture(): THREE.CanvasTexture {
  const [el, c] = canvas(256, 256);
  const rnd = seeded(5);
  for (let x = 0; x < 256; x++) {
    const v = 214 + Math.sin(x / 6.5) * 26 + Math.sin(x / 15) * 10;
    c.fillStyle = `rgb(${v},${v},${v - 6})`;
    c.fillRect(x, 0, 1, 256);
  }
  for (let i = 0; i < 90; i++) {
    const y = rnd() > 0.5 ? rnd() * 70 : 256 - rnd() * 90;
    c.fillStyle = rnd() > 0.2 ? "rgba(70,72,84,.55)" : "rgba(180,38,48,.8)";
    c.beginPath();
    c.ellipse(rnd() * 256, y, 2 + rnd() * 3, 6 + rnd() * 8, rnd() * 3, 0, 7);
    c.fill();
  }
  return toTexture(el);
}

/** Vertical timber boards for the doors. */
export function doorTexture(): THREE.CanvasTexture {
  const [el, c] = canvas(256, 512);
  const rnd = seeded(3);
  for (let b = 0; b < 5; b++) {
    c.fillStyle = `hsl(${13 + rnd() * 5} 52% ${20 + rnd() * 5}%)`;
    c.fillRect(b * 52, 0, 52, 512);
    for (let i = 0; i < 26; i++) {
      c.fillStyle = `hsla(16 60% ${rnd() > 0.5 ? 32 : 11}% / .28)`;
      c.fillRect(b * 52 + rnd() * 50, rnd() * 400, 1 + rnd() * 2, 60 + rnd() * 160);
    }
    c.fillStyle = "rgba(15,5,2,.8)";
    c.fillRect(b * 52, 0, 3, 512);
  }
  return toTexture(el);
}

/** A spray of leaves on a clear ground. Many of these cards make one tree. */
export function leafTexture(): THREE.CanvasTexture {
  const [el, c] = canvas(256, 256);
  const rnd = seeded(21);
  c.translate(128, 128);
  for (let i = 0; i < 46; i++) {
    const angle = rnd() * Math.PI * 2;
    const reach = 18 + Math.sqrt(rnd()) * 88;
    c.save();
    c.rotate(angle);
    c.translate(reach, 0);
    c.rotate((rnd() - 0.5) * 1.6);
    const l = 60 + rnd() * 34;
    c.fillStyle = `hsl(88 6% ${l}%)`;
    c.beginPath();
    c.ellipse(0, 0, 17 + rnd() * 9, 6.5 + rnd() * 4, 0, 0, 7);
    c.fill();
    c.strokeStyle = `hsla(88 8% ${l - 22}% / .7)`;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-15, 0);
    c.lineTo(17, 0);
    c.stroke();
    c.restore();
  }
  return toTexture(el);
}

/** A clump of grass blades. */
export function grassTexture(): THREE.CanvasTexture {
  const [el, c] = canvas(128, 128);
  const rnd = seeded(8);
  for (let i = 0; i < 30; i++) {
    const x = 10 + rnd() * 108;
    const lean = (rnd() - 0.5) * 44;
    const top = 6 + rnd() * 62;
    c.fillStyle = `hsl(82 8% ${58 + rnd() * 38}%)`;
    c.beginPath();
    c.moveTo(x - 3, 128);
    c.quadraticCurveTo(x + lean * 0.2, 70, x + lean, top);
    c.quadraticCurveTo(x + lean * 0.3 + 4, 74, x + 3, 128);
    c.fill();
  }
  return toTexture(el);
}

/** One peacock feather: bronze barbs, then the green, turquoise and blue eye. */
export function featherTexture(): THREE.CanvasTexture {
  const [el, c] = canvas(256, 1024);
  const rnd = seeded(33);
  const cx = 128;
  // Loose barbs along the stem.
  for (let i = 0; i < 560; i++) {
    const t = i / 560;
    const y = 1010 - t * 830;
    const side = i % 2 ? 1 : -1;
    const reach = (18 + t * 78) * (0.75 + rnd() * 0.35);
    c.strokeStyle = `hsla(${128 + rnd() * 34} ${50 + rnd() * 25}% ${22 + rnd() * 24}% / .9)`;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(cx, y);
    c.quadraticCurveTo(cx + side * reach * 0.5, y - 22, cx + side * reach, y - 62 - rnd() * 16);
    c.stroke();
  }
  // The fringe around the eye.
  for (let i = 0; i < 260; i++) {
    const a = (i / 260) * Math.PI * 2;
    const r = 104 + rnd() * 20;
    c.strokeStyle = `hsla(${70 + rnd() * 60} 62% ${30 + rnd() * 24}% / .95)`;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * 34, 150 + Math.sin(a) * 50);
    c.lineTo(cx + Math.cos(a) * r, 146 + Math.sin(a) * (r + 18));
    c.stroke();
  }
  const ring = (w: number, h: number, y: number, fill: string) => {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(cx, y, w, h, 0, 0, 7);
    c.fill();
  };
  ring(82, 100, 152, "#6f8f1f");
  ring(72, 89, 154, "#c98a24");
  ring(60, 75, 158, "#8a4a16");
  ring(50, 62, 163, "#12b5b0");
  ring(41, 50, 168, "#1668e0");
  c.fillStyle = "#0b1257";
  c.beginPath();
  c.moveTo(cx, 164);
  c.bezierCurveTo(cx - 14, 132, cx - 44, 156, cx - 28, 186);
  c.bezierCurveTo(cx - 18, 208, cx + 18, 208, cx + 28, 186);
  c.bezierCurveTo(cx + 44, 156, cx + 14, 132, cx, 164);
  c.fill();
  // The stem.
  c.strokeStyle = "#e6dfb6";
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(cx, 1024);
  c.lineTo(cx, 238);
  c.stroke();
  return toTexture(el);
}

/** Soft round glow for lamps and fireflies. */
export function glowTexture(): THREE.CanvasTexture {
  const [el, c] = canvas(128, 128);
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,.55)");
  g.addColorStop(0.5, "rgba(255,255,255,.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return toTexture(el);
}
