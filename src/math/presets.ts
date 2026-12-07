export interface Draft {
  expression: string;
  a: string;
  b: string;
  tolerance: string;
  perturbation: string;
}

interface Preset {
  id: string;
  name: string;
  draft: Draft;
}

export const PRESETS: Preset[] = [
  {
    id: 'lecture',
    name: 'Lecture · Quartic',
    draft: { expression: 'x^4 - 14x^3 + 60x^2 - 70x', a: '0', b: '2', tolerance: '0.3', perturbation: '0.1' },
  },
  {
    id: 'worksheet',
    name: 'Excel · Exponential–cosine',
    draft: { expression: '3*x*cos(x) + exp(x) + 8', a: '0', b: '3', tolerance: '0.2', perturbation: '0.1' },
  },
  {
    id: 'quadratic',
    name: 'Practice · Symmetric quadratic',
    draft: { expression: '(x - 1)^2', a: '0', b: '2', tolerance: '0.1', perturbation: '0.1' },
  },
];
