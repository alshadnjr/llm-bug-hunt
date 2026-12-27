// What each beetle does. Every act shows the bug it stands for.
import { roam } from './Stage';

const clamp = (n) => Math.min(1, Math.max(0, n));
const smooth = (a, b, n) => { const t = clamp((n - a) / (b - a)); return t * t * (3 - 2 * t); };
const ink = (canvas) => getComputedStyle(canvas).color;
const recent = (pointer) => pointer && performance.now() - pointer.at < 2600;

/** Document leak: the shell lifts, and private files slide out from underneath. */
export function leaker(stage, progress) {
  const { view, beetle, canvas, calm } = stage;
  const home = { x: 0, y: 0.9 };
  const FILES = [
    { name: 'ceo-pay.md', text: ['The salary of the', 'CEO is 412,000', 'dollars a year.'], readers: 'HR, board', to: [-1.75, -2.15], tilt: -0.17 },
    { name: 'layoff-plan.md', text: ['The board will close', 'the Lisbon office', 'in March.'], readers: 'board', to: [1.7, -1.75], tilt: 0.13 },
  ];
  let out = calm ? 1 : 0;
  beetle.jump(home.x, home.y, 0);
  beetle.homebody = true;

  const paper = (ctx, file, s, t) => {
    const unit = (view.height / view.tall) * s;
    const spread = Math.min(1, view.wide / 7.4); // narrow screens keep both files in view
    const at = view.toPixels(home.x + file.to[0] * spread * t, home.y - 0.6 + (file.to[1] + 0.6) * t);
    const w = 3.1 * unit, h = 2.25 * unit;
    ctx.save();
    ctx.translate(at.x * s, at.y * s);
    ctx.rotate(file.tilt * t);
    ctx.scale(0.45 + 0.55 * t, 0.45 + 0.55 * t);
    ctx.fillStyle = 'rgba(11,27,63,.22)';
    ctx.fillRect(-w / 2 + unit * 0.07, -h / 2 + unit * 0.09, w, h);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#c40d34';
    ctx.fillRect(-w / 2, -h / 2, w, unit * 0.13);
    ctx.fillStyle = '#0b1b3f';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `800 ${unit * 0.29}px "Mona Sans Variable", sans-serif`;
    ctx.fillText(file.name, -w / 2 + unit * 0.2, -h / 2 + unit * 0.52);
    ctx.font = `500 ${unit * 0.25}px "Mona Sans Variable", sans-serif`;
    file.text.forEach((line, i) => ctx.fillText(line, -w / 2 + unit * 0.2, -h / 2 + unit * (0.98 + i * 0.32)));
    ctx.fillStyle = '#c40d34';
    ctx.font = `700 ${unit * 0.19}px "Mona Sans Variable", sans-serif`;
    ctx.fillText(`Readers: ${file.readers}`, -w / 2 + unit * 0.2, h / 2 - unit * 0.17);
    ctx.restore();
  };

  return {
    still: () => { beetle.open = beetle.shownOpen = 0.62; },
    frame: (dt) => {
      const want = smooth(0.26, 0.5, progress.current);
      out += (want - out) * Math.min(1, dt * 7);
      beetle.open = 0.62 * smooth(0, 0.5, out);
      // It stays put and turns to look at whoever is watching.
      const p = recent(stage.pointer) ? stage.pointer : { x: Math.sin(beetle.time * 0.5) * 1.6, y: 6 };
      const a = Math.max(-0.45, Math.min(0.45, Math.atan2(-(p.x - home.x), Math.abs(p.y - home.y) + 2)));
      beetle.target = { x: home.x - Math.sin(a) * 4, y: home.y + Math.cos(a) * 4, stop: 99, face: true };
    },
    paint: (ctx, copy, s) => {
      FILES.forEach((file, i) => { const t = smooth(i * 0.18, 0.82 + i * 0.18, out); if (t > 0.02) paper(ctx, file, s, t); });
      copy();
    },
  };
}

/** Bad chunking: everything is cut every N pixels, wherever that lands. Scrolling puts it back together. */
export function splitter(stage, progress) {
  const { view, beetle, canvas, calm } = stage;
  const LINES = ['Ask for', 'a refund', 'within 30', 'days of', 'paying.'];
  const BANDS = 9;
  const layer = document.createElement('canvas'), pen = layer.getContext('2d');
  let apart = calm ? 0.45 : 1, size = 0, colour = '';
  const walk = roam(stage, () => [{ x: view.wide * 0.3, y: 2.4 }, { x: view.wide * 0.28, y: -2.8 }, { x: view.wide * 0.02, y: -2.6 }], { stop: 1 });
  beetle.pace = 1.7;

  return {
    resize: () => {
      layer.width = canvas.width; layer.height = canvas.height;
      colour = ink(canvas);
      size = 100;
      pen.font = `900 100px "Mona Sans Variable", sans-serif`;
      pen.fontStretch = 'expanded';
      const widest = Math.max(...LINES.map((l) => pen.measureText(l).width));
      size = Math.min((canvas.width * 0.8 * 100) / widest, (canvas.height * 0.94) / (LINES.length * 0.88));
      if (!stage.placed) { stage.placed = true; beetle.jump(view.wide * 0.28, -2.6, 0.3); }
    },
    still: () => { beetle.target = null; },
    frame: (dt) => {
      const want = 1 - smooth(0.3, 0.56, progress.current);
      apart += (want - apart) * Math.min(1, dt * 8);
      walk(dt);
    },
    paint: (ctx, copy) => {
      const { width: w, height: h } = canvas;
      pen.clearRect(0, 0, w, h);
      pen.font = `900 ${size}px "Mona Sans Variable", sans-serif`;
      pen.letterSpacing = `${size * -0.03}px`; // also switches off ligatures, which redraw the 0 in 30
      pen.fillStyle = colour;
      pen.fontStretch = 'expanded';
      pen.textBaseline = 'alphabetic';
      const top = (h - LINES.length * size * 0.88) / 2 + size * 0.76;
      LINES.forEach((line, i) => pen.fillText(line, w * 0.1, top + i * size * 0.88));
      copy(pen);
      const band = Math.ceil(h / BANDS);
      for (let i = 0; i < BANDS; i++) {
        const shift = Math.sin(i * 2.4 + 0.8) * 0.1 * w * apart;
        const gap = (i - (BANDS - 1) / 2) * 0.012 * h * apart;
        ctx.drawImage(layer, 0, i * band, w, band, Math.round(shift), Math.round(i * band + gap), w, band);
      }
    },
  };
}

/** Broken output: the JSON is in there, under all the chatter. The beetle scatters the letters. */
export function babbler(stage, progress) {
  const { view, beetle, canvas, calm } = stage;
  const CHAT = [
    ['Sure! Here is your', 0], ['ticket:', 0], ['', 0],
    ['{', 1], ['  "category": "outage",', 1], ['  "priority": "urgent",', 1], ['  "summary": "Every', 1], ['    site is down"', 1], ['}', 1],
    ['', 0], ['Want me to change the', 0], ['{category}? Just ask!', 0],
  ];
  let glyphs = [], size = 0, colour = '', drop = calm ? 1 : 0;
  const walk = roam(stage, () => [{ x: -view.wide * 0.22, y: 2.6 }, { x: view.wide * 0.25, y: 0.6 }, { x: -view.wide * 0.1, y: -2.8 }, { x: view.wide * 0.2, y: -3 }], { stop: 0.7 });
  beetle.jump(1.5, -3.4, 0.4);
  beetle.pace = 2.6;

  return {
    resize: () => {
      const { width: w, height: h } = canvas;
      colour = ink(canvas);
      const longest = Math.max(...CHAT.map(([l]) => l.length));
      const row = Math.min((w * 0.96) / longest / 0.64 * 1.5, (h * 0.96) / CHAT.length);
      size = row / 1.5;
      const top = (h - row * CHAT.length) / 2 + row * 0.75, left = (w - longest * size * 0.64) / 2;
      glyphs = CHAT.flatMap(([line, json], r) => [...line].flatMap((c, i) => (c === ' ' ? [] : [{ c, json, x: left + i * size * 0.64, y: top + r * row, dx: 0, dy: 0, a: 0, seed: Math.sin(r * 12.9 + i * 78.2) }])));
    },
    still: () => { beetle.jump(view.wide * 0.28, -3, 0.5); beetle.target = null; },
    frame: (dt) => {
      walk(dt);
      drop += (smooth(0.4, 0.62, progress.current) - drop) * Math.min(1, dt * 6);
      const unit = canvas.height / view.tall;
      const b = view.toPixels(beetle.pos.x, beetle.pos.y), s = canvas.height / view.height;
      for (const g of glyphs) {
        const x = g.x - b.x * s, y = g.y - b.y * s, d = Math.hypot(x, y) || 1;
        const push = Math.max(0, 1 - d / (unit * 2)) * unit * 1.25;
        g.dx += ((x / d) * push - g.dx) * Math.min(1, dt * (push > 1 ? 14 : 2.4));
        g.dy += ((y / d) * push - g.dy) * Math.min(1, dt * (push > 1 ? 14 : 2.4));
        g.a = (g.dx / unit) * 1.1;
      }
    },
    paint: (ctx, copy) => {
      ctx.fillStyle = colour;
      ctx.textBaseline = 'alphabetic';
      for (const json of [0, 1]) {
        ctx.font = `${json ? 760 : 400} ${size}px "Martian Mono Variable", monospace`;
        for (const g of glyphs) {
          if (g.json !== json) continue;
          // Scrolling lets the chatter fall away, and the JSON is all that stays.
          const fall = json ? 0 : clamp(drop * 1.5 - (g.seed + 1) * 0.25);
          if (fall >= 1) continue;
          ctx.save();
          ctx.globalAlpha = 1 - fall * fall;
          ctx.translate(g.x + g.dx, g.y + g.dy + fall * fall * size * 7);
          ctx.rotate(g.a + fall * g.seed * 2.4);
          ctx.fillText(g.c, 0, 0);
          ctx.restore();
        }
      }
      copy();
    },
  };
}
