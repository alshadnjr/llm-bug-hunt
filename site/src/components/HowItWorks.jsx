import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CHALLENGES, CLONE } from '../lib/links';
import { EASE, ScrollTrigger, useMotion } from '../lib/motion';
import Headline from './Headline';

const LEAK = CHALLENGES[0];
const row = (c) => [c.passed ? 'pass' : 'FAIL', c.title];

// Everything after a command is what the tool really prints, trimmed to fit.
const STEPS = [
  {
    title: 'Get the code', text: 'You need Git and Python 3.10 or newer. There is nothing else to install and no account to make.',
    command: CLONE, output: [['', "Cloning into 'llm-bug-hunt'..."]],
  },
  {
    title: 'Watch it fail', text: 'Pick a challenge and run its tests. Each check tells you in plain words what should have happened.',
    command: `python hunt.py test ${LEAK.number}`, output: LEAK.before.slice(2, 7).map(row),
  },
  {
    title: 'Hunt the bug', text: 'Read the code, change it and run the tests again. Hints come one at a time, so you choose how much help you get.',
    command: `python hunt.py hint ${LEAK.number}`, output: [['', `Hint 1 of ${LEAK.hints.length}`], ['', LEAK.hints[0]]],
  },
  {
    title: 'Prove the fix', text: 'When every check passes, the bug is caught. Then compare your fix with the written solution.',
    command: `python hunt.py test ${LEAK.number}`, output: [...LEAK.after.slice(2, 7).map(row), ['done', `Caught it. All ${LEAK.after.length} checks pass.`]],
  },
];

const Terminal = ({ step, animate = false }) => (
  <div className="terminal">
    <p className="prompt"><span aria-hidden="true">$ </span>{step.command}</p>
    {step.output.map(([mark, text], i) => (
      <motion.p key={`${step.title}${i}`} className={mark.toLowerCase()} initial={animate ? { opacity: 0, y: 14 } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: animate ? 0.12 + i * 0.07 : 0, duration: 0.35, ease: EASE }}>
        {mark && mark !== 'done' && <b>{mark}</b>}<span>{text}</span>
      </motion.p>
    ))}
  </div>
);

export default function HowItWorks() {
  const [at, setAt] = useState(0);
  const items = useRef([]);
  const scope = useMotion(() => {
    items.current.forEach((el, i) => ScrollTrigger.create({ trigger: el, start: 'top 58%', end: 'bottom 58%', onToggle: (self) => self.isActive && setAt(i) }));
  });
  return (
    <section id="how-it-works" data-section className="how section" aria-labelledby="how-title" ref={scope}>
      <Headline id="how-title">Four steps, one terminal</Headline>
      <div className="how-grid">
        <ol className="steps">
          {STEPS.map((step, i) => (
            <li key={step.title} ref={(el) => { items.current[i] = el; }} data-on={at === i}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
              <Terminal step={step} />
            </li>
          ))}
        </ol>
        <div className="how-side" aria-hidden="true"><Terminal key={at} step={STEPS[at]} animate /></div>
      </div>
    </section>
  );
}
