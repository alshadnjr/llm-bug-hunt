import { smooth } from './shapes.js';

const spots = [[0.2, 0.42, 0.13], [0.46, 0.7, 0.12], [0.52, 0.24, 0.12], [0.78, 0.5, 0.12]];

/** One beetle per bug. `pattern` paints the shell: u runs front to back, v from the spine to the edge. */
export const KINDS = {
  hunter: {
    shell: '#0a8f5b', mark: '#c2481d', neck: '#0c6f63', dark: '#04140f', under: '#3b1d6e', leg: '#0b2a22', wide: 1, film: [260, 620],
    pattern: (u, v) => smooth(0.35, 1.05, v * 0.75 + u * 0.42),
  },
  leaker: {
    shell: '#1c37c9', mark: '#e4123f', neck: '#111f7a', dark: '#05081f', under: '#d3a017', leg: '#0b1030', wide: 1.06, film: [180, 420],
    pattern: (u, v) => Math.max(...spots.map(([a, b, r]) => smooth(r, r * 0.72, Math.hypot((u - a) * 1.15, (v - b) * 0.62)))),
  },
  splitter: {
    shell: '#0b3a40', mark: '#ffd21f', neck: '#0b3f47', dark: '#030b0b', under: '#7a1b12', leg: '#0a1c1d', wide: 0.92, film: [380, 460], sheen: 0.45,
    pattern: (u) => smooth(0.18, 0.5, Math.cos(u * Math.PI * 7.2 + 0.4)),
  },
  babbler: {
    shell: '#b01294', mark: '#ff7a1a', neck: '#5e0b6b', dark: '#1c0322', under: '#176a74', leg: '#2a0a33', wide: 1.12, film: [300, 720],
    pattern: (u, v) => smooth(0.1, 0.8, Math.sin(u * 9 + Math.sin(v * 7) * 1.5) * 0.5 + 0.35),
  },
};
