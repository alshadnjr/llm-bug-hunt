import React from 'react';
import Stage, { roam } from '../stages/Stage';
import { CLONE, PORTFOLIO, REPO } from '../lib/links';
import Command from './Command';
import Headline from './Headline';
import Magnetic from './Magnetic';
import { Arrow } from './Icons';

const USES = [
  ['Learning', 'Practise the bugs that real AI apps have, without paying for a model.'],
  ['Training a team', 'Give everyone the same broken app, then compare how each person fixed it.'],
  ['Interviewing', 'Watch how someone reads, tests and explains code. Add --json to collect results with a script.'],
];

export default function Start() {
  const script = (stage) => {
    const { view, beetle, calm } = stage;
    const walk = roam(stage, () => [{ x: view.wide * 0.3, y: -1.4 }, { x: -view.wide * 0.3, y: -1.2 }, { x: view.wide * 0.05, y: 0.6 }, { x: -view.wide * 0.38, y: 0.2 }], { stop: 1 });
    return {
      resize: () => { if (!stage.placed) { stage.placed = true; beetle.jump(calm ? view.wide * 0.3 : -view.wide / 2 - 2, 0, calm ? 0.6 : -1.4); } },
      still: () => { beetle.target = null; },
      frame: walk,
    };
  };
  return (
    <footer id="start" data-section className="start section" aria-labelledby="start-title">
      <div className="start-top">
        <Headline id="start-title">Start hunting</Headline>
        <Stage kind="hunter" tall={7.5} script={script} />
      </div>
      <div className="start-grid">
        <div className="start-go">
          <Command text={CLONE} />
          <div className="actions">
            <Magnetic href={REPO} className="btn solid">View on GitHub <Arrow /></Magnetic>
            <Magnetic href={`${REPO}/blob/main/CONTRIBUTING.md`}>Add a challenge <Arrow /></Magnetic>
          </div>
        </div>
        <dl className="uses">
          {USES.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
        </dl>
      </div>
      <p className="credit"><span>Made by <a href={PORTFOLIO}>Alshadh</a>. Free under the <a href={`${REPO}/blob/main/LICENSE`}>MIT licence</a>.</span><a href="#top">Back to the top</a></p>
    </footer>
  );
}
