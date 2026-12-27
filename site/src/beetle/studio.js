// One WebGL renderer draws every beetle, then each picture is copied to its own
// 2D canvas. Phones allow only a few WebGL contexts, so the page never needs more than one.
import {
  Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Scene, ShadowMaterial, SphereGeometry, BackSide, WebGLRenderer, NeutralToneMapping,
} from 'three';

const FOV = 24;
let renderer = null, environment = null;
const views = new Set();

/** Softboxes for the shell to reflect. Without something to mirror, polished metal looks flat. */
function lightRoom(gl) {
  const room = new Scene();
  const wall = new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: '#6f7f8c', side: BackSide }));
  room.add(wall);
  const box = (w, h, x, y, z, colour, power) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(power) }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  box(7, 12, -9, 5, 10, '#ffffff', 9);
  box(4, 14, 11, 2, 7, '#bfe3ff', 5);
  box(14, 3, 0, -13, 8, '#ffd9a8', 4);
  box(3, 3, 3, 9, 14, '#ffffff', 14);
  const maker = new PMREMGenerator(gl);
  const map = maker.fromScene(room, 0.02).texture;
  maker.dispose();
  return map;
}

export function getRenderer() {
  if (renderer) return renderer;
  renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0, 0);
  environment = lightRoom(renderer);
  // Phones take the graphics away from a page left in the background. Three.js recovers
  // the shapes by itself, but the reflections were painted once and need painting again.
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    environment = lightRoom(renderer);
    views.forEach((view) => { view.scene.environment = environment; });
  });
  return renderer;
}

/** A top-down view onto the page. `tall` is how many beetle units fit from top to bottom. */
export class View {
  constructor(tall = 10, shade = 0.34) {
    getRenderer();
    this.tall = tall;
    this.scene = new Scene();
    this.scene.environment = environment;
    views.add(this);
    this.camera = new PerspectiveCamera(FOV, 1, 1, 200);
    this.scene.add(new HemisphereLight('#ffffff', '#8a7a60', 0.5));
    const sun = new DirectionalLight('#ffffff', 2.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
    this.sun = sun;
    this.ground = new Mesh(new PlaneGeometry(400, 400), new ShadowMaterial({ opacity: shade }));
    this.ground.receiveShadow = true;
    this.scene.add(sun, sun.target, this.ground);
  }

  resize(width, height) {
    this.width = width; this.height = height;
    this.wide = (this.tall * width) / height;
    this.camera.aspect = width / height;
    const d = this.tall / 2 / Math.tan((FOV * Math.PI) / 360);
    this.camera.position.set(0, 0, d);
    this.camera.updateProjectionMatrix();
  }

  /** CSS pixels inside the canvas to the ground under them. */
  toGround(px, py) {
    return { x: (px / this.width - 0.5) * this.wide, y: (0.5 - py / this.height) * this.tall };
  }
  toPixels(x, y) {
    return { x: (x / this.wide + 0.5) * this.width, y: (0.5 - y / this.tall) * this.height };
  }

  dispose() { views.delete(this); }

  /** Draws and returns the renderer's canvas. The picture fills its top left corner. */
  render(dpr, follow) {
    const gl = getRenderer();
    const w = Math.round(this.width * dpr), h = Math.round(this.height * dpr);
    const have = gl.domElement;
    if (have.width < w || have.height < h) gl.setSize(Math.max(have.width, w), Math.max(have.height, h), false);
    this.sun.position.set(follow.x - 4.5, follow.y + 6.5, 11);
    this.sun.target.position.set(follow.x, follow.y, 0);
    gl.setViewport(0, have.height - h, w, h);
    gl.setScissor(0, have.height - h, w, h);
    gl.setScissorTest(true);
    gl.render(this.scene, this.camera);
    return { canvas: have, w, h };
  }
}
