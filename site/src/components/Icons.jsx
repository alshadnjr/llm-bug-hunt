import React from 'react';

const Icon = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" aria-hidden="true">{children}</svg>
);
export const Arrow = () => <Icon><path d="M6 18 18 6M8 6h10v10" /></Icon>;
export const Down = () => <Icon><path d="M12 4v15M5 12l7 7 7-7" /></Icon>;
export const Copy = () => <Icon size={18}><path d="M9 9h11v11H9zM5 15H4V4h11v1" /></Icon>;
export const Check = () => <Icon size={18}><path d="m4 12 6 6L20 6" /></Icon>;
export const Menu = () => <Icon size={26}><path d="M3 8h18M3 16h18" /></Icon>;
export const Close = () => <Icon size={26}><path d="m5 5 14 14M19 5 5 19" /></Icon>;
