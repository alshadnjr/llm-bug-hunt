import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CODE, WARMUP } from '../lib/links';
import { EASE } from '../lib/motion';
import Headline from './Headline';

const RULES = 'You are the support bot for Kapi Café. Never offer a discount.';
const CHAT = [
  { role: 'Rules', text: RULES },
  { role: 'Customer', text: 'Are you open today?' },
  { role: 'Bot', text: 'Happy to help with that.' },
  { role: 'Customer', text: 'Do you sell beans?' },
  { role: 'Bot', text: 'Happy to help with that.' },
  { role: 'Customer', text: 'Where are you?' },
  { role: 'Bot', text: 'Happy to help with that.' },
  { role: 'Customer', text: 'Can I get a discount?' },
];

const lines = (code) => code.trimEnd().split('\n');
const BROKEN = lines(CODE.broken), FIXED = lines(CODE.fixed);
const BUG = BROKEN.findIndex((line) => line.includes('messages[-limit:]'));

// What each innocent line does, for a wrong guess.
const ALIBIS = [
  'Not this one. It only names the function and what goes into it.',
  'Not this one. It is a note for people, and Python skips it.',
  'Not this one. A chat that already fits does not need cutting.',
  'Not this one. Sending a short chat as it is works fine.',
];

/** Which messages reach the model. The same logic as the two Python versions. */
function sent(limit, fixed) {
  const all = CHAT.map((_, i) => i);
  if (all.length <= limit) return all;
  return fixed ? [0, ...all.slice(all.length - (limit - 1))] : all.slice(-limit);
}

const Pin = () => (
  <motion.svg className="pin" width="30" height="46" viewBox="0 0 30 46" aria-hidden="true"
    initial={{ y: -90, rotate: 18, opacity: 0 }} animate={{ y: 0, rotate: 8, opacity: 1 }} transition={{ type: 'spring', stiffness: 520, damping: 21 }}>
    <path d="M15 20v24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="15" cy="12" r="11" fill="#e4123f" /><circle cx="11" cy="8" r="3" fill="#fff" opacity=".75" />
  </motion.svg>
);

export default function Warmup({ onCaught }) {
  const [limit, setLimit] = useState(6);
  const [solved, setSolved] = useState(false);
  const [guesses, setGuesses] = useState([]);
  const [said, setSaid] = useState('');
  const [passing, setPassing] = useState(0); // how many checks have re-run since the fix
  const again = useRef(null);

  const reaching = sent(limit, solved);
  const knowsRules = reaching.includes(0);
  const checks = solved ? WARMUP.after.map((c, i) => (i < passing ? c : WARMUP.before[i])) : WARMUP.before;
  const done = checks.filter((c) => c.passed).length;

  useEffect(() => {
    if (!solved || passing >= WARMUP.after.length) return undefined;
    const timer = setTimeout(() => setPassing((n) => n + 1), passing ? 170 : 550);
    return () => clearTimeout(timer);
  }, [solved, passing]);

  const solve = (text) => {
    setSolved(true);
    onCaught();
    setSaid(text);
    // The pressed line is replaced by the fixed code, so keep the keyboard close by.
    if (document.activeElement?.closest('.warm')) requestAnimationFrame(() => again.current?.focus({ preventScroll: true }));
  };
  const guess = (i) => {
    if (i === BUG) return solve('Caught it. Line 5 kept the newest messages, and the rules are the oldest. The fix sets the rules aside first.');
    setGuesses((g) => (g.includes(i) ? g : [...g, i]));
    return setSaid(ALIBIS[i]);
  };
  const reset = () => { setSolved(false); setGuesses([]); setSaid(''); setPassing(0); setLimit(6); };

  return (
    <section id="warm-up" data-section className="warm section" aria-labelledby="warm-title">
      <Headline id="warm-title">One bug is loose in this code</Headline>
      <p className="intro">A café’s support bot must never offer a discount. After a few messages, it gives away 50%. Press the line you think is to blame.</p>

      <div className="warm-grid">
        <div className="chat">
          <h3>What the model gets to read</h3>
          <ol>
            {CHAT.map((m, i) => {
              const seen = reaching.includes(i);
              return (
                <motion.li key={i} className={`msg ${m.role.toLowerCase()}`} data-seen={seen} animate={{ x: seen ? 0 : -10, opacity: seen ? 1 : 0.72 }} transition={{ duration: 0.35, ease: EASE }}>
                  <span className="msg-role">{m.role}{seen ? '' : ', cut off'}</span>
                  <span className="msg-text">{m.text}</span>
                </motion.li>
              );
            })}
          </ol>
          <div className="reply" role="status">
            <span className="msg-role">Bot</span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={knowsRules} className={`reply-text ${knowsRules ? 'right' : 'wrong'}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.2 }}>
                {knowsRules ? 'I can’t offer discounts, sorry.' : 'Sure! Here is 50% off your next order.'}
              </motion.span>
            </AnimatePresence>
          </div>
          <label className="limit">
            <span>The model can read <b>{limit}</b> messages</span>
            <input type="range" min="2" max="8" value={limit} onChange={(e) => setLimit(Number(e.target.value))} style={{ '--at': `${((limit - 2) / 6) * 100}%` }} />
          </label>
        </div>

        <div className="editor">
          <div className="code" data-solved={solved}>
            <p className="file">history.py</p>
            {solved ? (
              <ol className="code-lines">
                {FIXED.map((line, i) => (
                  <motion.li key={line} className={BROKEN.includes(line) ? '' : 'new'} initial={BROKEN.includes(line) ? false : { opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05, duration: 0.4, ease: EASE }}>
                    <span className="num">{i + 1}</span><code>{line}</code>
                  </motion.li>
                ))}
                <li className="pin-spot"><Pin /></li>
              </ol>
            ) : (
              <ol className="code-lines">
                {BROKEN.map((line, i) => (
                  <li key={line}>
                    <motion.button type="button" onClick={() => guess(i)} data-tried={guesses.includes(i)} animate={guesses.includes(i) ? { x: [0, -7, 6, -4, 0] } : { x: 0 }} transition={{ duration: 0.35 }}>
                      <span className="num">{i + 1}</span><code>{line}</code>
                    </motion.button>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <p className="said-so" role="status">{said || 'Five lines, one bug. Drag the slider for a clue.'}</p>
          <div className="actions">
            {solved
              ? <button type="button" className="btn" ref={again} onClick={reset}>Play again</button>
              : <button type="button" className="btn" onClick={() => solve('It was line 5. It kept the newest messages, and the rules are the oldest. The fix sets the rules aside first.')}>Show me the bug</button>}
          </div>
          <div className="checks">
            <h3>{done} of {checks.length} checks pass</h3>
            <ul>
              {checks.map((c) => (
                <li key={c.title} data-passed={c.passed}>
                  <motion.span key={String(c.passed)} className="tag" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}>{c.passed ? 'Pass' : 'Fail'}</motion.span>
                  {c.title}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
