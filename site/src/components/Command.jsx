import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy } from './Icons';

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, and pages opened without https.
    const box = document.createElement('textarea');
    box.value = text;
    box.style.cssText = 'position:fixed;opacity:0';
    document.body.append(box);
    box.select();
    const ok = document.execCommand('copy');
    box.remove();
    return ok;
  }
}

/** A command that copies itself when pressed. */
export default function Command({ text, label = text }) {
  const [state, setState] = useState('ready');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    setState((await copyText(text)) ? 'copied' : 'failed');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('ready'), 2000);
  };
  const word = { ready: 'Copy', copied: 'Copied', failed: 'Select it by hand' }[state];
  return (
    <button type="button" className="command" onClick={copy}>
      <code>{label.match(/[^/]*\/+|[^/]+$/g).map((part) => <React.Fragment key={part}>{part}<wbr /></React.Fragment>)}</code>
      <span className="command-state">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={state} initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }} transition={{ duration: 0.22 }}>
            {state === 'copied' ? <Check /> : <Copy />}{word}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="sr-only" role="status">{state === 'copied' ? 'Copied' : ''}</span>
    </button>
  );
}
