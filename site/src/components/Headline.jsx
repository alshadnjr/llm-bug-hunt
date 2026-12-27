import React, { useLayoutEffect, useState } from 'react';
import { gsap, useMotion } from '../lib/motion';

/** Finds where the text breaks at full width, so lines can't jump while the letters stretch. */
function breakLines(el, words) {
  const ruler = el.cloneNode(false);
  ruler.removeAttribute('id');
  ruler.style.cssText = `--w: 125; position: absolute; visibility: hidden; width: ${el.clientWidth}px`;
  words.forEach((word, i) => {
    const span = document.createElement('span');
    span.textContent = word;
    ruler.append(i ? ' ' : '', span);
  });
  el.parentElement.append(ruler);
  const lines = [];
  let top = null;
  [...ruler.children].forEach((span, i) => {
    if (span.offsetTop !== top) { lines.push([]); top = span.offsetTop; }
    lines.at(-1).push(words[i]);
  });
  ruler.remove();
  return lines.map((line) => line.join(' '));
}

/** A headline whose letters widen as it scrolls in. */
export default function Headline({ id, children, as: Tag = 'h2', className = '' }) {
  const [lines, setLines] = useState([children]);
  const ref = useMotion((el) => {
    gsap.fromTo(el, { '--w': 75 }, { '--w': 125, ease: 'none', scrollTrigger: { trigger: el, start: 'top 96%', end: 'top 45%', scrub: 0.5 } });
  });
  useLayoutEffect(() => {
    let width = 0;
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      width = el.clientWidth;
      const next = breakLines(el, children.split(' '));
      setLines((now) => (now.join('|') === next.join('|') ? now : next));
    };
    measure();
    document.fonts.ready.then(measure);
    const ro = new ResizeObserver(() => { if (ref.current && ref.current.clientWidth !== width) measure(); });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [children]);
  return (
    <Tag id={id} ref={ref} className={`headline ${className}`}>
      {lines.map((line, i) => <span key={line} className="line">{line}{i < lines.length - 1 ? ' ' : ''}</span>)}
    </Tag>
  );
}
