import hunt from '../data/hunt.json';

export const REPO = 'https://github.com/alshadnjr/llm-bug-hunt';
export const CLONE = 'git clone https://github.com/alshadnjr/llm-bug-hunt';
export const PORTFOLIO = 'https://alshadh-portfolio.vercel.app';
export const folder = (slug) => `${REPO}/tree/main/challenges/${slug}`;

export const [WARMUP, ...CHALLENGES] = hunt.challenges;
export const CODE = hunt.warmup;
