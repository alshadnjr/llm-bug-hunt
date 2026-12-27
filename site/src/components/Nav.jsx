import React, { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { EASE } from '../lib/motion';
import { CHALLENGES, REPO } from '../lib/links';
import { Close, Menu } from './Icons';

const ITEMS = [
  { id: 'warm-up', label: 'Warm-up' },
  { id: 'challenges', label: 'Challenges' },
  { id: 'how-it-works', label: 'How it works' },
];
const PLATES = CHALLENGES.map((c) => c.slug.slice(3));
const groupOf = (id) => (id === 'collection' || PLATES.includes(id) ? 'challenges' : id);

export default function Nav({ active }) {
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const dialog = useRef(null);
  const { scrollY } = useScroll();
  const group = groupOf(active);

  // Steps aside while reading down, returns on the way back up.
  useMotionValueEvent(scrollY, 'change', (y) => {
    const before = scrollY.getPrevious() ?? 0;
    if (Math.abs(y - before) < 4) return;
    setHidden(y > before && y > 200);
  });

  const show = () => { dialog.current.showModal(); setOpen(true); };
  const hide = () => dialog.current.close();
  const links = (props) => ITEMS.map(({ id, label }) => (
    <a key={id} href={`#${id}`} aria-current={group === id ? 'location' : undefined} {...props}>
      <span>{label}</span>
    </a>
  ));

  return (
    <>
      <motion.header
        className="nav" data-ground={active}
        animate={{ y: hidden ? '-110%' : '0%' }} transition={{ duration: 0.45, ease: EASE }}
        onFocusCapture={() => setHidden(false)}
      >
        <a href="#top" className="nav-name">LLM Bug Hunt</a>
        <nav className="nav-links" aria-label="Sections">
          {links()}
          <a href={REPO}><span>GitHub</span></a>
        </nav>
        <button type="button" className="nav-toggle" aria-label="Open menu" aria-expanded={open} aria-controls="menu" onClick={show}><Menu /></button>
      </motion.header>
      <dialog id="menu" ref={dialog} className="menu" aria-label="Menu" onClose={() => setOpen(false)}>
        <button type="button" className="nav-toggle" aria-label="Close menu" onClick={hide}><Close /></button>
        <nav aria-label="Menu">
          {links({ onClick: hide })}
          <a href={REPO}><span>GitHub</span></a>
        </nav>
      </dialog>
    </>
  );
}
