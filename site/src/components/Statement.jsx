import React from 'react';
import { gsap, useMotion } from '../lib/motion';

/** The zero falls off "30 days", and nothing complains. That is the whole problem with AI bugs. */
export default function Statement() {
  const scope = useMotion((el) => {
    gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
      .fromTo('.fact b', { '--w': 75 }, { '--w': 125, duration: 1, ease: 'none' }, 0)
      .to('.zero', { rotation: 24, duration: 0.35, ease: 'back.in(2)', transformOrigin: '100% 100%' }, 1.1)
      .to('.zero', { yPercent: 420, rotation: 210, duration: 1, ease: 'power2.in' }, 1.45)
      .to('.fact .gap', { width: 0, duration: 0.4, ease: 'power2.inOut' }, 1.9)
      .to('.said-policy', { yPercent: -110, duration: 0.45, ease: 'power2.inOut' }, 1.95)
      .fromTo('.said-bot', { yPercent: 110 }, { yPercent: 0, duration: 0.45, ease: 'power2.inOut' }, 1.95)
      .from('.fact-after .rise > span', { yPercent: 110, duration: 0.5, stagger: 0.22, ease: 'power3.out' }, 2.4)
      .to({}, { duration: 0.5 });
  });
  return (
    <section id="why" data-section className="statement" ref={scope} aria-labelledby="why-title">
      <div className="statement-pin">
        <h2 id="why-title" className="sr-only">Why AI bugs are hard to spot</h2>
        <p className="sr-only">The policy says you have 30 days. The bot says you have 3 days. Nothing crashed. The answer is just wrong. Three broken AI apps are waiting for you.</p>
        <div aria-hidden="true">
          <p className="said"><span className="said-policy">The policy says</span><span className="said-bot">The bot says</span></p>
          <p className="fact"><b><span className="keep">You have</span> <span className="keep">3<span className="gap"><span className="zero">0</span></span> days</span></b></p>
          <div className="fact-after">
            <p className="rise"><span>Nothing crashed. The answer is just wrong.</span></p>
            <p className="rise"><span>Three broken AI apps are waiting for you.</span></p>
          </div>
        </div>
      </div>
    </section>
  );
}
