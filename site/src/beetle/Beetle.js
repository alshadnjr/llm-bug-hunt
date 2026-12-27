import {
  AdditiveBlending, CapsuleGeometry, CatmullRomCurve3, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, SphereGeometry, TubeGeometry, Vector3,
} from 'three';
import { abdomen, headPlate, mix, shield, smooth, veins, wing, wingCase } from './shapes.js';

const UP = new Vector3(0, 1, 0);
const dir = new Vector3(), hip = new Vector3(), knee = new Vector3(), ankle = new Vector3(), toe = new Vector3();

// Where each leg joins the body, and where its foot rests. Mirrored for the left side.
const LEGS = [
  { joint: [0.55, 0.5], rest: [1.28, 1.5], thigh: 0.72, shin: 0.72 },
  { joint: [0.6, -0.1], rest: [1.78, -0.35], thigh: 0.74, shin: 0.78 },
  { joint: [0.55, -0.6], rest: [1.55, -2.05], thigh: 0.9, shin: 0.98 },
];
const STAND = 0.3, HIP_HEIGHT = -0.12, STEP_TIME = 0.13;

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function bone(length, thick, material) {
  const mesh = new Mesh(new CapsuleGeometry(thick, length - thick, 4, 10), material);
  mesh.castShadow = true;
  mesh.userData.length = length;
  return mesh;
}
function place(mesh, a, b) {
  dir.subVectors(b, a);
  const l = dir.length() || 1e-4;
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.divideScalar(l));
  mesh.scale.y = l / mesh.userData.length;
}

/** A walking beetle. Set `target` to send it somewhere and `open` (0 to 1) to unfold its wings. */
export class Beetle {
  constructor(kind) {
    this.kind = kind;
    this.root = new Group(); // moves and turns
    this.legsRoot = new Group(); // stays in world space, so feet can stay planted
    this.pos = { x: 0, y: 0 };
    this.angle = 0; // 0 faces up the page
    this.speed = 0;
    this.pace = 3.2; // top speed
    this.target = null;
    this.open = 0;
    this.shownOpen = 0;
    this.fright = 0; // seconds left of being startled
    this.homebody = false; // true keeps it in place when startled
    this.lift = 0;
    this.look = 0;
    this.time = Math.random() * 10;
    this.build();
    this.plant();
  }

  build() {
    const { kind } = this;
    const shell = new MeshPhysicalMaterial({
      vertexColors: true, metalness: 0.62, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12,
      iridescence: kind.sheen ?? 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: kind.film[0], iridescenceThicknessMaximum: kind.film[1], side: DoubleSide, envMapIntensity: 1.25,
    });
    const plain = new MeshPhysicalMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.42, clearcoat: 0.6, side: DoubleSide });
    const leg = new MeshStandardMaterial({ color: kind.leg, metalness: 0.55, roughness: 0.32 });
    const eye = new MeshPhysicalMaterial({ color: '#0a0503', roughness: 0.08, clearcoat: 1 });
    const film = new MeshPhysicalMaterial({
      map: veins(), transparent: true, side: DoubleSide, roughness: 0.2, metalness: 0.05, iridescence: 1, iridescenceIOR: 1.6,
      iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 700, depthWrite: false, opacity: 0.85,
    });
    const add = (mesh, parent = this.body, shadow = true) => { mesh.castShadow = shadow; parent.add(mesh); return mesh; };

    this.body = new Group();
    this.root.add(this.body);

    add(new Mesh(abdomen(kind), plain)).position.set(0, 0.42, 0.1);
    add(new Mesh(shield(kind), shell)).position.set(0, 1.12, 0.14);

    this.head = new Group();
    this.head.position.set(0, 0.98, 0.16);
    this.body.add(this.head);
    add(new Mesh(headPlate(kind), shell), this.head).position.set(0, 0.5, 0);
    for (const s of [-1, 1]) {
      add(new Mesh(new SphereGeometry(0.1, 20, 14), eye), this.head).position.set(0.31 * s, 0.24, 0.1);
      const jaw = new CatmullRomCurve3([new Vector3(0.12 * s, 0.4, 0.04), new Vector3(0.2 * s, 0.58, 0.03), new Vector3(0.05 * s, 0.7, 0.02)]);
      add(new Mesh(new TubeGeometry(jaw, 12, 0.035, 8), leg), this.head);
    }
    this.feelers = [-1, 1].map((s) => {
      const g = new Group();
      g.position.set(0.22 * s, 0.36, 0.1);
      const path = new CatmullRomCurve3([new Vector3(), new Vector3(0.3 * s, 0.32, 0.12), new Vector3(0.72 * s, 0.6, 0.1), new Vector3(1.1 * s, 0.62, 0.02)]);
      add(new Mesh(new TubeGeometry(path, 26, 0.022, 7), leg), g);
      for (let i = 0; i < 4; i++) add(new Mesh(new SphereGeometry(0.036 + i * 0.008, 10, 8), leg), g).position.copy(path.getPoint(0.76 + i * 0.08));
      this.head.add(g);
      return g;
    });

    this.cases = [-1, 1].map((s) => {
      const g = new Group();
      g.position.set(0.16 * s, 0.38, 0.4);
      add(new Mesh(wingCase(s, kind), shell), g).position.set(-0.16 * s, 0.1, -0.22);
      this.body.add(g);
      return g;
    });
    this.wings = [-1, 1].map((s) => {
      const g = new Group();
      g.position.set(0.3 * s, 0.22, 0.5);
      add(new Mesh(wing(s), film), g, false);
      const glint = new Mesh(g.children[0].geometry, new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.05, side: DoubleSide, blending: AdditiveBlending, depthWrite: false }));
      g.add(glint);
      this.body.add(g);
      return g;
    });

    this.legs = LEGS.flatMap((l, i) => [-1, 1].map((s) => {
      const parts = [bone(l.thigh, 0.085, leg), bone(l.shin, 0.055, leg), bone(0.42, 0.032, leg)];
      parts.forEach((p) => this.legsRoot.add(p));
      return { ...l, side: s, parts, group: (i + (s > 0 ? 1 : 0)) % 2, foot: { x: 0, y: 0 }, from: { x: 0, y: 0 }, step: 1, raise: 0 };
    }));
  }

  /** Beetle space to world space. */
  toWorld(x, y) {
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    return { x: this.pos.x + x * c - y * s, y: this.pos.y + x * s + y * c };
  }

  /** Puts every foot straight down, for a jump to a new place. */
  plant() {
    this.legs.forEach((l) => {
      Object.assign(l.foot, this.toWorld(l.rest[0] * l.side, l.rest[1]));
      l.step = 1; l.raise = 0;
    });
  }

  jump(x, y, angle = this.angle) {
    Object.assign(this, { pos: { x, y }, angle, speed: 0 });
    this.plant();
  }

  /** Someone poked it: flash the wings and run the other way. */
  startle(x, y) {
    if (this.lift > 0.1) return;
    const dx = this.pos.x - x, dy = this.pos.y - y, d = Math.hypot(dx, dy);
    const a = d > 0.2 ? Math.atan2(-dx, dy) : this.angle;
    this.fright = 0.85;
    this.escape = { x: this.pos.x - Math.sin(a) * 9, y: this.pos.y + Math.cos(a) * 9, stop: 0 };
  }

  update(dt) {
    this.time += dt;
    const t = this.time;
    const scared = this.fright > 0;
    this.fright = Math.max(0, this.fright - dt);
    const aim = scared && !this.homebody ? this.escape : this.target;
    const pace = scared ? this.pace * 2.3 : this.pace;
    let want = 0, turn = 0;
    if (aim) {
      const dx = aim.x - this.pos.x, dy = aim.y - this.pos.y;
      const far = Math.hypot(dx, dy);
      turn = wrap(Math.atan2(-dx, dy) - this.angle);
      const near = aim.stop ?? 0.4;
      if (far > near) want = pace * Math.min(1, (far - near) / 1.4 + 0.12) * Math.max(0.12, Math.cos(Math.min(1.4, Math.abs(turn))));
      else turn *= aim.face ? 1 : 0;
    }
    this.speed += (want - this.speed) * Math.min(1, dt * 7);
    const quick = scared ? 9 : 3.4;
    const spin = Math.max(-quick, Math.min(quick, turn * 4.2));
    this.angle += spin * dt;
    this.pos.x -= Math.sin(this.angle) * this.speed * dt;
    this.pos.y += Math.cos(this.angle) * this.speed * dt;
    this.look += (Math.max(-0.5, Math.min(0.5, turn * 0.6)) - this.look) * Math.min(1, dt * 8);

    // Wings
    const open = scared ? Math.max(this.open, 0.95) : this.open;
    this.shownOpen += (open - this.shownOpen) * Math.min(1, dt * (scared ? 16 : 9));
    const o = this.shownOpen;
    const buzz = smooth(0.75, 1, o) * Math.sin(t * 62) * 0.3;
    this.cases.forEach((g, i) => {
      const s = i ? 1 : -1;
      const out = smooth(0, 0.7, o);
      g.rotation.set(-0.42 * out, 0.5 * s * out, 1.12 * s * out);
      g.position.z = 0.4 + 0.14 * out;
    });
    this.wings.forEach((g, i) => {
      const s = i ? 1 : -1;
      const out = smooth(0.3, 1, o);
      g.visible = out > 0.01;
      g.scale.set(mix(0.22, 1, out), mix(0.8, 1, out), 1);
      g.rotation.set(0, -s * (0.12 + buzz) * out, s * mix(-1.25, 0.1, out));
    });

    // Body
    const stride = Math.min(1, this.speed / 2);
    this.body.position.z = this.lift + STAND + Math.sin(t * 1.7) * 0.012 + Math.abs(Math.sin(t * 17)) * 0.035 * stride;
    this.body.rotation.z = Math.sin(t * 17) * 0.028 * stride;
    this.head.rotation.z = this.look + Math.sin(t * 0.9) * 0.05;
    this.feelers.forEach((g, i) => {
      const s = i ? 1 : -1;
      g.rotation.z = Math.sin(t * 2.3 + i * 1.7) * 0.16 + Math.sin(t * 7.1 + i * 2.4) * 0.05 - s * this.look * 0.3;
      g.rotation.x = Math.sin(t * 3.1 + i) * 0.14;
    });
    this.root.position.set(this.pos.x, this.pos.y, 0);
    this.root.rotation.z = this.angle;
    this.walk(dt, spin);
  }

  walk(dt, spin) {
    const flying = smooth(0.15, 0.7, this.lift);
    const busy = [0, 1].map((g) => this.legs.some((l) => l.group === g && l.step < 1));
    const lead = this.speed * 0.12;
    this.legs.forEach((l) => {
      const goal = this.toWorld(l.rest[0] * l.side - spin * l.rest[1] * 0.05, l.rest[1] + lead);
      const off = Math.hypot(goal.x - l.foot.x, goal.y - l.foot.y);
      if (l.step >= 1 && off > (this.speed > 0.1 ? 0.32 : 0.2) && !busy[1 - l.group]) {
        l.step = 0; l.from = { ...l.foot }; busy[l.group] = true;
      }
      if (l.step < 1) {
        l.step = Math.min(1, l.step + dt / STEP_TIME);
        const e = smooth(0, 1, l.step);
        l.foot.x = mix(l.from.x, goal.x, e);
        l.foot.y = mix(l.from.y, goal.y, e);
        l.raise = Math.sin(l.step * Math.PI) * 0.24;
      }
      if (off > 1.4) Object.assign(l.foot, goal); // never let a leg stretch across the page

      const j = this.toWorld(l.joint[0] * l.side, l.joint[1]);
      hip.set(j.x, j.y, HIP_HEIGHT + this.body.position.z);
      const hang = this.toWorld(l.rest[0] * l.side * 0.86, l.rest[1] * 0.9);
      toe.set(mix(l.foot.x, hang.x, flying), mix(l.foot.y, hang.y, flying), mix(0.03 + l.raise, this.lift - 0.35, flying));
      // The ankle sits a little short of the toe, so the last joint lies along the ground.
      ankle.copy(hip).sub(toe).setZ(0).setLength(0.34).add(toe);
      ankle.z = toe.z + 0.06;
      const { thigh, shin } = l;
      dir.subVectors(ankle, hip);
      const d = Math.min(dir.length(), (thigh + shin) * 0.995);
      const along = (thigh * thigh - shin * shin + d * d) / (2 * d);
      const rise = Math.sqrt(Math.max(0, thigh * thigh - along * along));
      dir.normalize();
      knee.copy(hip).addScaledVector(dir, along);
      // Bend up and slightly outward, like a real beetle's leg.
      const c = Math.cos(this.angle), s = Math.sin(this.angle), sweep = l.rest[1] > 0.5 ? 0.5 : -0.35;
      knee.x += (-s * sweep) * rise;
      knee.y += (c * sweep) * rise;
      knee.z += rise * 0.3;
      place(l.parts[0], hip, knee);
      place(l.parts[1], knee, ankle);
      place(l.parts[2], ankle, toe);
    });
  }
}
