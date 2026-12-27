import React from 'react';
import { gsap, useMotion } from '../lib/motion';

/** Slides a section in over the colour of the one before it. */
export default function Sheet({ over, children }) {
  const ref = useMotion((el) => {
    gsap.fromTo(el.firstElementChild, { '--peak': () => `${Math.min(innerHeight * 0.18, innerWidth * 0.13)}px` }, {
      '--peak': '0px', ease: 'none', scrollTrigger: { invalidateOnRefresh: true, trigger: el, start: 'top bottom', end: 'top 25%', scrub: true },
    });
  });
  return <div className="sheet" ref={ref} style={{ '--before': `var(--${over})` }}>{children}</div>;
}
