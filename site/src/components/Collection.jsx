import React, { useRef } from 'react';
import { motion, useSpring } from 'motion/react';
import { CHALLENGES, WARMUP } from '../lib/links';
import { gsap, useMedia, useMotion, MOTION_OK } from '../lib/motion';
import Headline from './Headline';

// Each card has the colour of the section it opens.
const CARDS = [
  { bug: WARMUP, kind: 'hunter' },
  { bug: CHALLENGES[0], kind: 'leaker' },
  { bug: CHALLENGES[1], kind: 'splitter' },
  { bug: CHALLENGES[2], kind: 'babbler' },
].map((card) => ({ ...card, id: card.kind === 'hunter' ? 'warm-up' : card.bug.slug.slice(3) }));

const FACING = -14; // which way the beetles look in their pictures, in degrees

function Card({ bug, kind, id, caught }) {
  const picture = useRef(null);
  const moves = useMedia(MOTION_OK);
  const turn = useSpring(0, { stiffness: 130, damping: 15 });
  // The beetle turns to look at the mouse or finger, always the short way round.
  const look = (e) => {
    if (!moves) return;
    const b = picture.current.getBoundingClientRect();
    const x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
    if (Math.hypot(x, y) < 24) return;
    const want = (Math.atan2(x, -y) * 180) / Math.PI - FACING;
    const now = turn.get();
    turn.set(now + ((((want - now) % 360) + 540) % 360) - 180);
  };
  const rest = () => turn.set(Math.round(turn.get() / 360) * 360);
  return (
    <li className={`card ${id}-card`}>
      <a href={`#${id}`} onPointerMove={look} onPointerDown={look} onPointerLeave={rest}>
        <span className="card-number" aria-hidden="true">{bug.number}</span>
        <span className="card-beetle" ref={picture}>
          <motion.img src={`./beetles/${kind}.webp`} alt="" width="700" height="700" loading="lazy" draggable="false" style={{ rotate: turn }} />
        </span>
        <span className="card-text">
          <b>{bug.title}</b>
          <span>{caught ? 'You caught it' : `${bug.difficulty}, ${bug.minutes} minutes`}</span>
        </span>
      </a>
    </li>
  );
}

/** Every bug at a glance, like a sheet of matchbox labels. */
export default function Collection({ caught }) {
  const scope = useMotion((el) => {
    const once = { trigger: el.querySelector('.cards'), start: 'top 82%', once: true };
    gsap.from('.card', { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.9, stagger: 0.1, ease: 'power4.out', clearProps: 'clipPath', scrollTrigger: once });
    gsap.from('.card-beetle', { yPercent: 60, duration: 1.1, stagger: 0.1, ease: 'back.out(1.5)', scrollTrigger: once });
  });
  return (
    <section id="collection" data-section className="collection" aria-labelledby="collection-title" ref={scope}>
      <div className="collection-top"><Headline id="collection-title">Pick a bug to hunt</Headline></div>
      <ul className="cards">
        {CARDS.map((card) => <Card key={card.id} {...card} caught={caught && card.id === 'warm-up'} />)}
      </ul>
    </section>
  );
}
