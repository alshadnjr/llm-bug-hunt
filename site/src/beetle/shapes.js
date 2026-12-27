// The beetle's body, built from curves. No model files to download.
// Beetle space: +y is forward, +x is its right side, +z points up at the camera.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, Shape, ShapeGeometry, SRGBColorSpace } from 'three';

const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, n) => { const t = clamp((n - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Outline of a body part along its length: 0 is the front, 1 the back, `peak` the widest point. */
function outline(u, { peak, front, back, blunt }) {
  if (u < peak) return (1 - ((peak - u) / peak * blunt) ** front) ** (1 / 2);
  return Math.max(0, 1 - ((u - peak) / (1 - peak)) ** back) ** (1 / 1.9);
}

/**
 * A curved plate. `from` and `to` are angles around the body, where 0 is the
 * spine and 1 is where the plate meets the ground side.
 */
function plate({ length, width, height, from, to, shape, ridges = 0, depth = 0, paint, rows = 72, cols = 40, lip = 0 }) {
  const position = [], colour = [], index = [], c = new Color();
  for (let i = 0; i <= rows; i++) {
    const u = i / rows;
    const out = outline(u, shape);
    for (let j = 0; j <= cols; j++) {
      const v = mix(from, to, j / cols);
      const angle = v * Math.PI * 0.53;
      const side = Math.abs(v);
      const fade = smooth(0.02, 0.16, u) * smooth(1, 0.82, u) * smooth(0.99, 0.86, side) * smooth(0, 0.05, side);
      const groove = ridges ? (1 - Math.abs(Math.cos(side * ridges * Math.PI)) ** 0.7) * depth * fade : 0;
      const seam = lip * (1 - smooth(0, 0.07, side));
      const r = 1 - groove;
      position.push(
        Math.sin(angle) * width * out * r,
        -u * length,
        Math.max(-0.05, Math.cos(angle)) * height * Math.sqrt(out) * r - seam
      );
      paint(c, u, v, groove / (depth || 1));
      colour.push(c.r, c.g, c.b);
      if (i < rows && j < cols) {
        const a = i * (cols + 1) + j, b = a + cols + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const SHELL = { peak: 0.36, front: 3.2, back: 2.5, blunt: 0.9 };

export function wingCase(side, kind) {
  const base = new Color(kind.shell), mark = new Color(kind.mark), dark = new Color(kind.dark);
  return plate({
    length: 2.15, width: 0.98 * kind.wide, height: 0.62, from: 0, to: side, shape: SHELL,
    ridges: 7, depth: 0.045, lip: 0.05,
    paint: (c, u, v, groove) => {
      c.copy(base).lerp(mark, kind.pattern(u, Math.abs(v)));
      c.lerp(dark, groove * 0.55 + smooth(0.93, 1, Math.abs(v)) * 0.5);
    },
  });
}

export function shield(kind) {
  const base = new Color(kind.neck), dark = new Color(kind.dark);
  return plate({
    length: 0.78, width: 0.86 * kind.wide, height: 0.5, from: -1, to: 1, cols: 56, rows: 32,
    shape: { peak: 0.66, front: 2.1, back: 3.5, blunt: 0.84 },
    paint: (c, u, v) => c.copy(base).lerp(dark, smooth(0.78, 1, Math.abs(v)) * 0.7),
  });
}

export function abdomen(kind) {
  const base = new Color(kind.under), dark = new Color(kind.dark);
  return plate({
    length: 2.02, width: 0.84 * kind.wide, height: 0.4, from: -1, to: 1, cols: 40, rows: 90,
    shape: { peak: 0.3, front: 2, back: 2.2, blunt: 0.8 },
    paint: (c, u) => c.copy(base).lerp(dark, Math.abs(Math.sin(u * Math.PI * 6.5)) ** 8 * 0.9),
  });
}

export function headPlate(kind) {
  const base = new Color(kind.neck), dark = new Color(kind.dark);
  return plate({
    length: 0.5, width: 0.42, height: 0.3, from: -1, to: 1, cols: 30, rows: 22,
    shape: { peak: 0.6, front: 2.4, back: 4, blunt: 0.8 },
    paint: (c) => c.copy(base).lerp(dark, 0.35),
  });
}

/** The soft flying wing that unfolds from under the shell. */
export function wing(side) {
  const s = new Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.9 * side, 0.42, 2.3 * side, 0.3, 2.75 * side, -0.25);
  s.bezierCurveTo(2.95 * side, -0.75, 2.2 * side, -1.15, 1.5 * side, -1.12);
  s.bezierCurveTo(0.8 * side, -1.1, 0.25 * side, -0.8, 0, 0);
  const g = new ShapeGeometry(s, 24);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, Math.abs(p.getX(i)) / 3, (p.getY(i) + 1.3) / 1.8);
  return g;
}

export function veins() {
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 460;
  const x = canvas.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,0.42)';
  x.fillRect(0, 0, 768, 460);
  x.strokeStyle = 'rgba(40,24,12,0.8)';
  x.lineCap = 'round';
  const root = [0, 128];
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    x.lineWidth = mix(7, 2.5, t);
    x.beginPath();
    x.moveTo(...root);
    x.bezierCurveTo(200, mix(20, 200, t), mix(470, 230, t), mix(16, 330, t), mix(725, 330, t), mix(150, 440, t));
    x.stroke();
  }
  x.lineWidth = 2;
  for (let i = 0; i < 15; i++) {
    const a = 150 + i * 38;
    x.beginPath(); x.moveTo(a, 30 + i * 6); x.quadraticCurveTo(a - 34, 170 + i * 4, a - 56, 330); x.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
