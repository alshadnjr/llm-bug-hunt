import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CHALLENGES, folder } from '../lib/links';
import { EASE, gsap, ScrollTrigger, useMotion } from '../lib/motion';
import Stage from '../stages/Stage';
import { babbler, leaker, splitter } from '../stages/scripts';
import Collection from './Collection';
import Command from './Command';
import Headline from './Headline';
import Magnetic from './Magnetic';
import Sheet from './Sheet';
import { Arrow } from './Icons';

const ACTS = {
  'document-leak': { kind: 'leaker', tall: 7.4, script: leaker },
  'bad-chunking': { kind: 'splitter', tall: 8.4, script: splitter },
  'broken-output': { kind: 'babbler', tall: 9.4, script: babbler },
};

function Hints({ hints }) {
  const [shown, setShown] = useState(0);
  const left = hints.length - shown;
  return (
    <div className="hints">
      <ol>
        <AnimatePresence initial={false}>
          {hints.slice(0, shown).map((hint) => (
            <motion.li key={hint} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }}>
              <p>{hint}</p>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      <button type="button" className="text-btn" aria-expanded={shown > 0} onClick={() => setShown(left ? shown + 1 : 0)}>
        {left ? (shown ? `Show the next hint, ${left} left` : 'Stuck? Show a hint') : 'Hide the hints'}
      </button>
    </div>
  );
}

function Plate({ challenge }) {
  const id = challenge.slug.slice(3);
  const act = ACTS[id];
  const progress = useRef(0);
  const scope = useMotion((el) => {
    ScrollTrigger.create({ trigger: el.querySelector('.stage'), start: 'top bottom', end: 'bottom top', onUpdate: (self) => { progress.current = self.progress; }, onRefresh: (self) => { progress.current = self.progress; } });
    // The beetle drifts a little slower than the text beside it.
    gsap.fromTo(el.querySelector('.stage canvas'), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  return (
    <section id={id} data-section className={`plate section ${id}`} aria-labelledby={`${id}-title`} ref={scope}>
      <Headline as="h3" id={`${id}-title`}>{challenge.title}</Headline>
      <div className="plate-grid">
        <Stage kind={act.kind} tall={act.tall} script={(stage) => act.script(stage, progress)} />
        <div className="plate-text">
          <p className="lead">{challenge.symptom}</p>
          <dl>
            <div><dt>Level</dt><dd>{challenge.difficulty}</dd></div>
            <div><dt>Time</dt><dd>About {challenge.minutes} minutes</dd></div>
            <div><dt>You practise</dt><dd>{challenge.skills.join(', ')}</dd></div>
            <div><dt>Starts with</dt><dd>{challenge.before.filter((c) => !c.passed).length} of {challenge.before.length} checks failing</dd></div>
          </dl>
          <Command text={`python hunt.py test ${challenge.number}`} />
          <Hints hints={challenge.hints} />
          <div className="actions"><Magnetic href={folder(challenge.slug)}>Open the challenge <Arrow /></Magnetic></div>
        </div>
      </div>
    </section>
  );
}

export default function Challenges({ caught }) {
  return (
    <div id="challenges">
      <Sheet over="pink"><Collection caught={caught} /></Sheet>
      {CHALLENGES.map((c, i) => <Sheet key={c.slug} over={['pine', 'sky', 'coral'][i % 3]}><Plate challenge={c} /></Sheet>)}
    </div>
  );
}
