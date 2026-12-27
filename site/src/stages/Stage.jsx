import React, { useEffect, useRef, useState } from 'react';
import { gsap, MOTION_OK } from '../lib/motion';
import { has3D } from '../lib/graphics';

/**
 * A canvas with one live beetle in it.
 *
 * `script` is a function that receives the stage and returns the parts it wants to handle:
 *   frame(dt)            moves the beetle
 *   paint(ctx, picture)  draws it, if the plain copy is not enough
 * The 3D code loads after the page has drawn, and only runs while the canvas is on screen.
 */
export default function Stage({ kind, tall = 9, shade, script, className = '', listenTo }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const calm = !window.matchMedia(MOTION_OK).matches;
    let gone = false, seen = false, stage = null, parts = null;
    let sharp = Math.min(window.devicePixelRatio || 1, 2), slow = 0, last = 0;

    const resize = () => {
      if (!stage) return;
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      canvas.width = Math.round(w * sharp);
      canvas.height = Math.round(h * sharp);
      stage.view.resize(w, h);
      stage.ready = true;
      parts?.resize?.();
      if (calm) draw();
    };

    const draw = () => {
      const { view, beetle } = stage;
      const { canvas: picture, w, h } = view.render(sharp, beetle.pos);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const copy = (to = ctx) => to.drawImage(picture, 0, 0, w, h, 0, 0, w, h);
      if (parts.paint) parts.paint(ctx, copy, sharp);
      else copy();
    };

    const tick = () => {
      if (!seen || !stage?.ready || document.hidden) { last = 0; return; }
      const now = performance.now();
      const gap = last ? now - last : 16;
      last = now;
      const dt = Math.min(0.05, gap / 1000);
      parts.frame?.(dt);
      stage.beetle.update(dt);
      draw();
      // If this device can't keep up, draw fewer pixels instead of fewer frames.
      slow = gap > 24 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 30 && sharp > 1) { sharp = Math.max(1, sharp - 0.5); slow = 0; resize(); }
    };

    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { rootMargin: '60px' });
    const ro = new ResizeObserver(resize);

    // The pointer is read in canvas pixels. Touches count too, and scrolling still works.
    const zone = listenTo?.current ?? canvas.parentElement;
    const point = (e) => {
      const b = canvas.getBoundingClientRect();
      if (stage?.ready) stage.pointer = { ...stage.view.toGround(e.clientX - b.left, e.clientY - b.top), at: performance.now(), type: e.pointerType };
    };
    const poke = (e) => {
      point(e);
      if (!stage?.ready || calm) return;
      const { pointer, beetle } = stage;
      if (Math.hypot(pointer.x - beetle.pos.x, pointer.y - beetle.pos.y) < 1.8) beetle.startle(pointer.x, pointer.y);
    };
    const leave = (e) => { if (stage && e.pointerType === 'mouse') stage.pointer = null; };

    const start = async () => {
      if (!has3D()) { setFailed(true); return; }
      try {
        const [{ View }, { Beetle }, { KINDS }] = await Promise.all([
          import('../beetle/studio.js'), import('../beetle/Beetle.js'), import('../beetle/kinds.js'),
        ]);
        if (gone) return;
        const view = new View(tall, shade);
        const beetle = new Beetle(KINDS[kind]);
        view.scene.add(beetle.root, beetle.legsRoot);
        stage = { view, beetle, canvas, calm, pointer: null, ready: false };
        parts = script(stage);
        resize();
        if (calm) {
          parts.still?.();
          for (let i = 0; i < 40; i++) beetle.update(1 / 60);
          draw();
        } else gsap.ticker.add(tick);
        io.observe(canvas);
        ro.observe(canvas);
        zone.addEventListener('pointermove', point, { passive: true });
        zone.addEventListener('pointerdown', poke, { passive: true });
        zone.addEventListener('pointerleave', leave);
        canvas.dataset.live = 'true';
      } catch (error) {
        console.warn('3D is not available, so a picture is shown instead.', error);
        if (!gone) setFailed(true);
      }
    };
    start();

    return () => {
      gone = true;
      gsap.ticker.remove(tick);
      io.disconnect(); ro.disconnect();
      zone.removeEventListener('pointermove', point);
      zone.removeEventListener('pointerdown', poke);
      zone.removeEventListener('pointerleave', leave);
      parts?.stop?.();
      stage?.view.dispose();
    };
  }, []);

  return (
    <div className={`stage ${className}`} aria-hidden="true">
      <canvas ref={ref} />
      {failed && <img className="stage-still" src={`./beetles/${kind}.webp`} alt="" />}
    </div>
  );
}

/** Follows the pointer for a while after it moves, and otherwise wanders. */
export function roam(stage, places, { stop = 1.1 } = {}) {
  let next = 0, until = 0, clock = 0;
  return (dt) => {
    clock += dt;
    const { beetle, pointer } = stage;
    if (pointer && performance.now() - pointer.at < 2600) {
      beetle.target = { x: pointer.x, y: pointer.y, stop };
      until = 0;
      return;
    }
    if (clock > until) {
      const spots = places();
      beetle.target = { ...spots[next % spots.length], stop: 0.5 };
      next += 1;
      until = clock + 4.6;
    }
  };
}
