import * as THREE from "three";
import { createBuilding, type Building } from "./building";
import { distanceFor, shotAt } from "./camera-path";
import { blendHours, daylightAt, lightDirection, type Rgb } from "./daylight";
import { createGarden, type Garden } from "./garden";

/** A long lens. It keeps the house looking like a model on a table. */
const FOV = 18;
const FILL_DAY = new THREE.Color(0xfff0d4);
const FILL_NIGHT = new THREE.Color(0xa9cfc2);

export interface HouseSceneOptions {
  /** Phones get a lighter garden and smaller shadows. */
  small: boolean;
  /** Visitors who ask for less motion get a still garden. */
  still: boolean;
}

/**
 * Runs the 3D house: a small model on a round piece of garden, with nothing behind it so the page shows through.
 * The page tells it the hour and how far the visitor has scrolled, nothing else.
 */
export class HouseScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 10, 260);
  private readonly sun = new THREE.DirectionalLight(0xffffff, 1);
  private readonly ambient = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  private readonly building: Building;
  private readonly garden: Garden;
  private readonly timer = new THREE.Timer();
  private readonly raycaster = new THREE.Raycaster();

  private hour = 15.9;
  private hourTarget = 15.9;
  private litHour = -1;
  private shadowHour = -1;
  private progress = 0;
  private progressTarget = 0;
  private orbit = { yaw: 0, pitch: 0, yawTarget: 0, pitchTarget: 0 };
  private pointer = { x: 0, sx: 0 };
  private width = 1;
  private height = 1;
  private frame = 0;
  private pace = { frames: 0, since: 0, ratio: 1 };

  constructor(canvas: HTMLCanvasElement, private readonly options: HouseSceneOptions) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.pace.ratio = Math.min(window.devicePixelRatio, options.small ? 1.6 : 1.75);
    this.renderer.setPixelRatio(this.pace.ratio);
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Nothing in the scene moves far, so shadows are only redrawn when the sun does.
    this.renderer.shadowMap.autoUpdate = false;

    const size = options.small ? 1536 : 3072;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 2.5;
    Object.assign(this.sun.shadow.camera, { left: -16, right: 16, top: 15, bottom: -14, near: 1, far: 90 });
    this.sun.target.position.set(0, 1, 2);
    this.scene.add(this.sun, this.sun.target, this.ambient);


    const manager = new THREE.LoadingManager(() => {
      this.renderer.shadowMap.needsUpdate = true;
    });
    const loader = new THREE.TextureLoader(manager);
    this.building = createBuilding(loader);
    this.garden = createGarden(options.small, loader);
    this.scene.add(this.building.group, this.garden.group);
    this.resize();
  }

  /** jump skips the soft change, for the first frame. */
  setHour(hour: number, jump = false) {
    this.hourTarget = hour;
    if (jump) this.hour = hour;
  }

  setProgress(progress: number, jump = false) {
    this.progressTarget = progress;
    if (jump) this.progress = progress;
  }

  setPointer(x: number) {
    this.pointer.x = x;
  }

  turn(dx: number, dy: number) {
    const o = this.orbit;
    o.yawTarget = THREE.MathUtils.clamp(o.yawTarget - dx * 0.006, -3.2, 3.2);
    o.pitchTarget = THREE.MathUtils.clamp(o.pitchTarget + dy * 0.0022, -0.1, 0.5);
  }

  /** Returns true when the tap landed on the peacock. */
  tap(clientX: number, clientY: number): boolean {
    const r = this.renderer.domElement.getBoundingClientRect();
    const at = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(at, this.camera);
    // A generous ball around the bird, so it is easy to hit with a thumb.
    const centre = this.garden.peacock.getWorldPosition(new THREE.Vector3());
    centre.y += 0.9;
    if (!this.raycaster.ray.intersectsSphere(new THREE.Sphere(centre, 1.7))) return false;
    this.garden.togglePeacock();
    return true;
  }

  resize() {
    const el = this.renderer.domElement;
    this.width = Math.max(1, el.clientWidth);
    this.height = Math.max(1, el.clientHeight);
    this.renderer.setSize(this.width, this.height, false);
  }

  start() {
    if (this.frame) return;
    this.timer.update();
    this.pace.frames = 0;
    this.pace.since = performance.now();
    const loop = () => {
      this.frame = requestAnimationFrame(loop);
      this.render();
      this.keepPace();
    };
    loop();
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  dispose() {
    this.stop();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
        o.geometry.dispose();
        for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
      }
    });
    this.renderer.dispose();
  }

  render() {
    this.timer.update();
    const delta = Math.min(0.05, this.timer.getDelta());
    const seconds = this.options.still ? 0 : this.timer.getElapsed();
    const ease = (rate: number) => 1 - Math.exp(-delta * rate);

    this.hour = blendHours(this.hour, this.hourTarget, ease(5));
    this.progress += (this.progressTarget - this.progress) * ease(5.5);
    this.applyLight();
    this.placeCamera(ease(4));
    this.building.tick(seconds);
    this.garden.tick(seconds, delta);
    this.renderer.render(this.scene, this.camera);
  }

  /** Draws fewer pixels on slower computers until the motion is smooth. The text is not affected. */
  private keepPace() {
    const p = this.pace;
    if (++p.frames < 45) return;
    const now = performance.now();
    const average = (now - p.since) / p.frames;
    p.frames = 0;
    p.since = now;
    if (average < 21 || average > 200 || p.ratio <= 0.72) return;
    p.ratio = Math.max(0.72, p.ratio * 0.86);
    this.renderer.setPixelRatio(p.ratio);
    this.resize();
  }

  private applyLight() {
    if (Math.abs(this.hour - this.litHour) < 0.002) return;
    this.litHour = this.hour;
    const d = daylightAt(this.hour);
    const set = (c: THREE.Color, v: Rgb) => c.setRGB(v[0], v[1], v[2], THREE.SRGBColorSpace);

    set(this.sun.color, d.sun);
    this.sun.intensity = d.sunPower;
    const dir = lightDirection(this.hour);
    this.sun.position.set(dir[0] * 42, 1 + dir[1] * 42, 2 + dir[2] * 42);
    set(this.ambient.color, d.ambientSky);
    set(this.ambient.groundColor, d.ambientGround);
    // The house sits on the page, not in a landscape, so the page's own colour fills the shadows.
    this.ambient.color.lerp(FILL_DAY, 0.62 * (1 - d.lamps)).lerp(FILL_NIGHT, 0.7 * d.lamps);
    this.ambient.groundColor.lerp(FILL_DAY, 0.35 * (1 - d.lamps)).lerp(FILL_NIGHT, 0.35 * d.lamps);
    this.ambient.intensity = d.ambientPower * (1.35 + d.lamps * 0.75);
    this.renderer.toneMappingExposure = d.exposure;

    this.building.setLamps(d.lamps);
    this.garden.setNight(Math.max(0, d.lamps * 1.6 - 0.6));

    if (Math.abs(this.hour - this.shadowHour) > 0.02) {
      this.shadowHour = this.hour;
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  private placeCamera(follow: number) {
    const shot = shotAt(this.progress);
    const aspect = this.width / this.height;
    const free = Math.max(0, 1 - this.progress * 1.6);
    const o = this.orbit;
    const p = this.pointer;
    o.yaw += (o.yawTarget * free - o.yaw) * follow;
    o.pitch += (o.pitchTarget * free - o.pitch) * follow;
    p.sx += (p.x - p.sx) * follow;

    const look = new THREE.Vector3(...shot.look);
    const turn = THREE.MathUtils.degToRad(shot.turn) + o.yaw + (this.options.still ? 0 : p.sx * 0.05);
    const lift = THREE.MathUtils.clamp(THREE.MathUtils.degToRad(shot.lift) + o.pitch, 0.04, 1.2);
    this.camera.position.setFromSphericalCoords(distanceFor(shot, FOV, aspect), Math.PI / 2 - lift, turn).add(look);
    this.camera.lookAt(look);
    this.garden.face(turn);
    this.camera.aspect = aspect;
    const shift = aspect >= 0.9 ? shot.wideShift : shot.tallShift;
    this.camera.setViewOffset(this.width, this.height, -shift[0] * this.width, -shift[1] * this.height, this.width, this.height);
    this.camera.updateProjectionMatrix();
  }
}
