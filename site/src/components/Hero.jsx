import React, { useRef } from 'react';
import Stage, { roam } from '../stages/Stage';
import { gsap, ScrollTrigger, useMotion } from '../lib/motion';
import { REPO } from '../lib/links';
import Magnetic from './Magnetic';
import { Arrow, Down } from './Icons';

const WORDS = ['LLM', 'BUG', 'HUNT'];

export default function Hero() {
  const flight = useRef(0); // 0 on the ground, 1 gone
  const letters = useRef([]);

  const scope = useMotion((el) => {
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.hero-title i', { yPercent: 112, duration: 1.25, stagger: 0.055 }, 0.1)
      .from('.hero-title b', { '--w': 75, duration: 1.5, stagger: 0.12 }, 0.1)
      .from('.hero-copy > *', { y: 40, autoAlpha: 0, duration: 1, stagger: 0.09 }, 0.85);

    ScrollTrigger.create({
      trigger: el, start: 'top top', end: 'bottom 40%', scrub: true,
      onUpdate: (self) => { flight.current = self.progress; },
    });
  });

  const script = (stage) => {
    const { view, beetle, canvas, calm } = stage;
    const hero = canvas.closest('.hero');
    const [title, words, copy] = [hero.querySelector('.hero-title'), hero.querySelector('.hero-title b:last-child'), hero.querySelector('.hero-copy')];
    const full = view.tall;
    let safe = null; // the beetle keeps off the text and buttons
    let spots = [], tiles = [], started = false;

    const measure = () => {
      const c = canvas.getBoundingClientRect(), t = title.getBoundingClientRect(), wide = words.offsetWidth;
      // A smaller beetle on phones, so the title can still be read.
      const tall = c.width < c.height ? full * 1.36 : full;
      if (tall !== view.tall) { view.tall = tall; view.resize(c.width, c.height); }
      const at = (x, y) => view.toGround(t.left - c.left + wide * x, t.top - c.top + t.height * y);
      spots = [at(0.86, 0.34), at(0.3, 0.6), at(0.55, 0.2), at(1.1, 0.2), at(0.45, 0.8)];
      const k = copy.getBoundingClientRect(), corner = view.toGround(k.left - c.left, k.top - c.top);
      safe = { x: corner.x - 1.5, y: Math.min(corner.y + 2, view.tall / 2 - 1.2) };
      tiles = letters.current.filter(Boolean).map((node) => {
        const b = node.parentElement.getBoundingClientRect();
        return { node, ...view.toGround(b.left - c.left + b.width / 2, b.top - c.top + b.height / 2), dx: 0, dy: 0 };
      });
      if (!started) {
        started = true;
        beetle.jump(calm ? spots[0].x : view.wide / 2 + 3, calm ? spots[0].y : Math.max(safe.y, spots[0].y) + 0.6, calm ? 0.5 : 1.5);
      }
    };
    const wander = roam(stage, () => spots, { stop: 1.3 });
    let clock = 0;

    return {
      resize: measure,
      still: () => { beetle.target = null; },
      frame: (dt) => {
        clock += dt;
        const f = flight.current;
        // Scrolling opens the shell, then the beetle takes off toward you and out of the frame.
        const air = Math.max(0, (f - 0.22) / 0.78);
        beetle.open = Math.min(1, f / 0.24);
        beetle.lift = air * air * 13;
        if (f > 0.04) {
          beetle.target = { x: beetle.pos.x * 0.6, y: beetle.pos.y + 6, stop: 0 };
          beetle.pace = 1.6 + air * 5;
        } else {
          beetle.pace = 3.4;
          // It may have flown off the page, so bring it back from the edge.
          if (Math.abs(beetle.pos.y) > view.tall / 2 + 4) beetle.jump(view.wide / 2 + 3, safe.y + 0.6, 1.5);
          if (clock > 0.5) wander(dt);
          const to = beetle.target;
          if (to && to.x > safe.x && to.y < safe.y) beetle.target = { ...to, y: safe.y };
        }
        // Letters shuffle out of its way.
        for (const t of tiles) {
          const x = t.x - beetle.pos.x, y = t.y - beetle.pos.y, d = Math.hypot(x, y) || 1;
          const push = f > 0.2 ? 0 : Math.max(0, 1 - d / 3.4) ** 2 * 0.42;
          t.dx += ((x / d) * push - t.dx) * Math.min(1, dt * 6);
          t.dy += ((y / d) * push - t.dy) * Math.min(1, dt * 6);
          const px = view.height / view.tall;
          t.node.style.translate = `${(t.dx * px).toFixed(1)}px ${(-t.dy * px).toFixed(1)}px`;
        }
      },
    };
  };

  let n = -1;
  return (
    <section id="top" data-section className="hero" ref={scope}>
      <div className="hero-pin">
        <h1 className="hero-title">
          <span className="sr-only">LLM Bug Hunt</span>
          {WORDS.map((word) => (
            <b key={word} aria-hidden="true">
              {[...word].map((letter, i) => {
                n += 1;
                const index = n;
                return <span className="mask" key={i}><span ref={(el) => { letters.current[index] = el; }}><i>{letter}</i></span></span>;
              })}
            </b>
          ))}
        </h1>
        <Stage kind="hunter" tall={11} script={script} className="hero-stage" listenTo={scope} />
        <div className="hero-copy">
          <p className="lead">Small AI apps, broken on purpose. Find the bug, fix it, and run the tests to prove it.</p>
          <p>Free and open source. No API key, and nothing to install but Python.</p>
          <div className="actions">
            <Magnetic href="#warm-up" className="btn solid">Catch your first bug <Down /></Magnetic>
            <Magnetic href={REPO}>View on GitHub <Arrow /></Magnetic>
          </div>
        </div>
      </div>
    </section>
  );
}
