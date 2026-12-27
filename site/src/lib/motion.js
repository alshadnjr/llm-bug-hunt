import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
export { gsap, ScrollTrigger };

export const MOTION_OK = '(prefers-reduced-motion: no-preference)';
export const EASE = [0.2, 0.8, 0.2, 1];

export function useMedia(query) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches
  );
}

let lenis = null;
function scrollToSection(target) {
  if (lenis) {
    // Start from where the page really is, even if something moved it during the last glide.
    lenis.scrollTo(window.scrollY, { immediate: true, force: true });
    lenis.scrollTo(target.getBoundingClientRect().top + window.scrollY);
  } else target.scrollIntoView({ behavior: window.matchMedia(MOTION_OK).matches ? 'smooth' : 'auto' });
}

/** Smooth wheel scrolling for mouse users. Touch keeps the phone's own scrolling. */
export function useSmoothScroll() {
  const enabled = useMedia(`${MOTION_OK} and (pointer: fine)`);

  useEffect(() => {
    if (!enabled) return undefined;
    lenis = new Lenis({ lerp: 0.12 });
    const tick = (time) => lenis?.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenis = null;
    };
  }, [enabled]);

  useEffect(() => {
    const onClick = (e) => {
      const link = e.target.closest?.('a[href^="#"]');
      if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      e.preventDefault();
      if (window.location.hash !== link.hash) history.pushState(null, '', link.hash);
      scrollToSection(target);
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Hints open and fonts load, so measure again whenever the page changes height.
  useEffect(() => {
    let timer, last = document.body.offsetHeight;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const h = document.body.offsetHeight;
        if (Math.abs(h - last) > 2) ScrollTrigger.refresh();
        last = h;
      }, 200);
    });
    ro.observe(document.body);
    return () => { clearTimeout(timer); ro.disconnect(); };
  }, []);

  // A shared link such as #document-leak arrives before the page has its full height.
  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1));
    // Titles find their line breaks when the fonts arrive, which can move everything below them.
    const go = () => target.scrollIntoView({ behavior: 'instant' });
    if (target) document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(go)));
  }, []);
}

/** The section under the top bar. The bar takes its colours. */
export function useActiveSection() {
  const [active, setActive] = useState('top');
  useEffect(() => {
    let io;
    // A one pixel line, 36px down: the middle of the bar.
    const watch = () => {
      io?.disconnect();
      io = new IntersectionObserver(
        (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); }),
        { rootMargin: `-36px 0px ${37 - window.innerHeight}px 0px` }
      );
      document.querySelectorAll('[data-section]').forEach((el) => io.observe(el));
    };
    watch();
    window.addEventListener('resize', watch);
    return () => { io.disconnect(); window.removeEventListener('resize', watch); };
  }, []);
  return active;
}

/** Runs a GSAP setup inside a scope, only when motion is welcome, and cleans up after itself. */
export function useMotion(setup, deps = []) {
  const scope = useRef(null);
  useEffect(() => {
    const mm = gsap.matchMedia(scope);
    mm.add({ ok: MOTION_OK, wide: '(min-width: 901px)' }, (context) => {
      if (context.conditions.ok) return setup(scope.current, context.conditions);
      return undefined;
    });
    return () => mm.revert();
  }, deps);
  return scope;
}
