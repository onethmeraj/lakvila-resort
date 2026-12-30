import * as THREE from "three";
import { featherTexture, seeded } from "./textures";

/** The middle of the open fan, a little low so the side feathers are not cut. */
const CENTRE = 1.06;

/** A full peacock tail that opens as the visitor scrolls, and shimmers under the pointer. */
export class FeatherFan {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  private readonly uniforms = {
    map: { value: featherTexture() },
    time: { value: 0 },
    open: { value: 0 },
    pointer: { value: new THREE.Vector2(0, 0.4) },
  };
  private readonly timer = new THREE.Timer();
  private target = 0;
  private readonly pointerTarget = new THREE.Vector2(0, 0.4);
  private frame = 0;

  constructor(canvas: HTMLCanvasElement, private readonly still: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.scene.add(this.build());
    this.resize();
  }

  setOpen(amount: number) {
    this.target = Math.min(1, Math.max(0, amount));
  }

  setPointer(x: number, y: number) {
    this.pointerTarget.set(x, y);
  }

  resize() {
    const el = this.renderer.domElement;
    const w = Math.max(1, el.clientWidth);
    const h = Math.max(1, el.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Fit the whole fan, about 4.7 wide and 2.7 tall, whatever the shape of the screen.
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    this.camera.position.set(0, CENTRE, Math.max(1.42 / tan, 2.42 / (tan * this.camera.aspect)));
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.frame) return;
    this.timer.update();
    const loop = () => {
      this.frame = requestAnimationFrame(loop);
      this.timer.update();
      const delta = Math.min(0.05, this.timer.getDelta());
      const u = this.uniforms;
      if (!this.still) u.time.value = this.timer.getElapsed();
      u.open.value += (this.target - u.open.value) * (this.still ? 1 : 1 - Math.exp(-delta * 4));
      u.pointer.value.lerp(this.pointerTarget, 1 - Math.exp(-delta * 4));
      this.camera.position.x = u.pointer.value.x * 0.28;
      this.camera.lookAt(0, CENTRE, 0);
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  dispose() {
    this.stop();
    this.uniforms.map.value.dispose();
    this.renderer.dispose();
  }

  private build(): THREE.Mesh {
    const rnd = seeded(4);
    const rows = [[33, 2.3], [29, 1.98], [25, 1.66], [21, 1.35], [17, 1.05], [13, 0.78]];
    const data: number[] = [];
    rows.forEach(([n, size], row) => {
      for (let i = 0; i < n; i++) data.push(((i / (n - 1) - 0.5) * 3.12), size * (0.97 + rnd() * 0.05), row, rnd());
    });
    const plane = new THREE.PlaneGeometry(0.23, 1, 1, 10).translate(0, 0.5, 0);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = plane.index;
    geo.setAttribute("position", plane.getAttribute("position"));
    geo.setAttribute("uv", plane.getAttribute("uv"));
    geo.setAttribute("feather", new THREE.InstancedBufferAttribute(new Float32Array(data), 4));
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.DoubleSide,
      alphaToCoverage: true,
      vertexShader: /* glsl */ `
        attribute vec4 feather; uniform float time, open; uniform vec2 pointer;
        varying vec2 vUv; varying float vAngle; varying float vRow; varying vec2 vAt;
        void main() {
          vUv = uv; vRow = feather.z;
          float late = clamp(open * 1.5 - abs(feather.x) * .12 - feather.z * .05, 0., 1.);
          late = late * late * (3. - 2. * late);
          float a = feather.x * mix(.05, 1., late);
          a += sin(time * .7 + feather.w * 6.28 + feather.x * 2.) * .010;
          float len = feather.y * mix(.62, 1., late);
          vec3 p = vec3(position.x * (.75 + feather.y * .42), position.y * len, 0.);
          float c = cos(a), s = sin(a);
          vec3 w = vec3(p.x * c + p.y * s, -p.x * s + p.y * c, 0.);
          float near = exp(-3.2 * dot(w.xy - vec2(pointer.x * 2.2, pointer.y * 2.2), w.xy - vec2(pointer.x * 2.2, pointer.y * 2.2)));
          w.z = feather.z * .035 + position.y * position.y * .35 + near * .16 + sin(time * 1.1 + a * 5. + p.y * 3.) * .012;
          vAngle = a; vAt = w.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform float time; uniform vec2 pointer;
        varying vec2 vUv; varying float vAngle; varying float vRow; varying vec2 vAt;
        void main() {
          vec4 t = texture2D(map, vUv);
          float alpha = clamp((t.a - .32) / max(fwidth(t.a), .0001) + .5, 0., 1.);
          if (alpha < .05) discard;
          float sheen = .5 + .5 * sin(vAngle * 7. + vUv.y * 9. - time * .55 + pointer.x * 4.);
          vec3 col = t.rgb * (.62 + vRow * .05);
          col = mix(col, col.brg * vec3(.7, 1., 1.2), sheen * .2);
          // Real feathers are bronze and teal, not lime.
          col = mix(vec3(dot(col, vec3(.3, .55, .15))), col, .8) * vec3(1.02, .84, .94);
          float near = exp(-2.4 * dot(vAt - pointer * 2.2, vAt - pointer * 2.2));
          col *= 1. + near * 1.15 + sheen * .22;
          col *= mix(.38, 1., smoothstep(.1, .85, vUv.y));
          gl_FragColor = vec4(col, alpha);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.frustumCulled = false;
    return mesh;
  }
}
