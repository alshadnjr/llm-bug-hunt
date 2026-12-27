import React, { useState } from 'react';
import { MotionConfig } from 'motion/react';
import Sheet from './components/Sheet';
import { useActiveSection, useSmoothScroll } from './lib/motion';
import Nav from './components/Nav';
import Hero from './components/Hero';
import Statement from './components/Statement';
import Warmup from './components/Warmup';
import Challenges from './components/Challenges';
import HowItWorks from './components/HowItWorks';
import Start from './components/Start';

export default function App() {
  const active = useActiveSection();
  const [caught, setCaught] = useState(false);
  useSmoothScroll();
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#warm-up">Skip to the first bug</a>
      <Nav active={active} />
      <main>
        <Hero />
        <Sheet over="marigold"><Statement /></Sheet>
        <Sheet over="pine"><Warmup onCaught={() => setCaught(true)} /></Sheet>
        <Challenges caught={caught} />
        <Sheet over="lime"><HowItWorks /></Sheet>
      </main>
      <Sheet over="pine"><Start /></Sheet>
    </MotionConfig>
  );
}
