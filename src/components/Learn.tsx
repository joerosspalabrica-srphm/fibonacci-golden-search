import { BookOpen, Check, CircleDot, GitFork, ListOrdered, Repeat2, ScanLine } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import type { SearchResult } from '../math/fibonacci';
import { format, interval } from '../math/format';
import { MathText } from './MathText';

const lessons = [
  {
    title: 'Build the sequence', icon: ListOrdered,
    text: 'Start the sequence at 1, 1. Add the two preceding terms to get each new term. The final denominator you need determines the number of search iterations.',
    equations: [String.raw`F_0=F_1=1,\qquad F_{j+1}=F_j+F_{j-1}\quad (j\ge 1)`],
    detail: 'The terms begin 1, 1, 2, 3, 5, 8, 13. The lecture example first meets the width bound at F₅ = 8, so it uses four iterations.',
  },
  {
    title: 'Choose the ratios', icon: Repeat2,
    text: 'Plan the total number of steps before evaluating the objective. Use the smallest positive N that meets the width inequality when the original interval is wider than the tolerance. The Fibonacci ratio then changes each iteration.',
    equations: [String.raw`(b_0-a_0)\frac{1+2\varepsilon_i}{F_{N+1}}\le \varepsilon`, String.raw`p_k=1-\frac{F_{N-k+1}}{F_{N-k+2}}\quad (1\le k<N)`],
    detail: 'The ratios are measured inward from each bound. The interval carried to the next iteration has width (1 − pₖ) times the current width.',
  },
  {
    title: 'Place the trial points', icon: CircleDot,
    text: 'Multiply the current interval width by the ratio. Add that offset to the left bound and subtract it from the right bound. Evaluate the same objective at both locations.',
    equations: [String.raw`\alpha_k=a_k+p_k(b_k-a_k)`, String.raw`\beta_k=b_k-p_k(b_k-a_k)`],
    detail: 'Both trial points are inside the current interval. The plot uses their exact coordinates and evaluated heights, while the inspector rounds displayed values for readability.',
  },
  {
    title: 'Retain one interval', icon: GitFork,
    text: 'On a unimodal objective, a lower left trial lets you discard the portion to the right of β. A lower right trial lets you discard the portion to the left of α.',
    equations: [String.raw`f(\alpha_k)<f(\beta_k)\ \Longrightarrow\ [a_{k+1},b_{k+1}]=[a_k,\beta_k]`, String.raw`f(\alpha_k)>f(\beta_k)\ \Longrightarrow\ [a_{k+1},b_{k+1}]=[\alpha_k,b_k]`],
    detail: 'Exact ties keep the left interval. On an objective that strictly decreases and then strictly increases, equal trial values bracket the minimizer. Flat areas away from a minimum or multiple valleys can invalidate the elimination logic. A finite grid cannot establish unimodality.',
  },
  {
    title: 'Set the final ratio offset', icon: ScanLine,
    text: 'At the last iteration, the unperturbed Fibonacci ratio would place both trials at the midpoint. Choose εᵢ strictly between 0 and ½ to offset the trial points to either side.',
    equations: [String.raw`p_N=\tfrac12-\varepsilon_i,\qquad \beta_N-\alpha_N=2\varepsilon_i(b_N-a_N)`],
    detail: 'The final ratio offset is dimensionless. A smaller offset yields a tighter theoretical interval but can make the two trials indistinguishable in floating-point arithmetic.',
  },
  {
    title: 'Check the stopping width', icon: Check,
    text: 'Finish after the planned final iteration and check the retained width against the requested tolerance. If the initial interval already meets the tolerance, use zero iterations.',
    equations: [String.raw`b_{N+1}-a_{N+1}\le\varepsilon`],
    detail: 'The result is a bracket for a minimizer under the method’s assumptions. The width controls uncertainty in the location. For arbitrary multimodal functions, this search offers no guarantee of a global minimum.',
  },
];

function ReductionDemo({ result }: { result: SearchResult }) {
  const [index, setIndex] = useState(0);
  const chosen = result.steps[index - 1];
  const { a, b } = result.input;
  const before = chosen?.before ?? result.input;
  const kept = chosen?.after ?? result.input;
  const map = (value: number) => 32 + 516 * ((value - a) / (b - a));
  const reduced = useReducedMotion();
  const transition = { duration: reduced ? 0 : 0.44 };
  const cutLeft = chosen?.decision === 'right';
  return <div className="lesson-demo">
    <h3>Interval reduction in the current problem</h3>
    <p>{chosen ? 'Iteration ' + index + ' · Retain ' + interval(kept) + ' · Width ' + format(chosen.width) : 'Initial interval ' + interval(kept)}</p>
    <svg viewBox="0 0 580 94" role="img" aria-label={'Retained interval ' + interval(kept)}>
      <rect x={32} y={25} width={516} height={25} rx={5} className="plot-bg" />
      <motion.rect y={25} height={25} className="discard-fill" initial={false}
        animate={{ x: map(cutLeft ? before.a : kept.b), width: cutLeft ? map(kept.a) - map(before.a) : map(before.b) - map(kept.b) }} transition={transition} />
      <motion.rect y={25} height={25} rx={4} className="keep-fill" initial={false}
        animate={{ x: map(kept.a), width: map(kept.b) - map(kept.a) }} transition={transition} />
      <motion.line y1={51} y2={51} stroke="var(--accent)" strokeWidth={3} initial={false}
        animate={{ x1: map(kept.a), x2: map(kept.b) }} transition={transition} />
      <text y={78} x={32} textAnchor="start">{format(a)}</text><text y={78} x={548} textAnchor="end">{format(b)}</text>
    </svg>
    <button type="button" className="button secondary" disabled={!result.steps.length}
      onClick={() => setIndex(i => (i + 1) % (result.steps.length + 1))}>{index === result.steps.length && index > 0 ? 'Restart demonstration' : 'Animate next reduction'}</button>
  </div>;
}

export function Learn({ result, openLab }: { result: SearchResult; openLab: () => void }) {
  const [active, setActive] = useState(0);
  const lesson = lessons[active];
  const reduced = useReducedMotion();
  return <div className="learn-grid">
    <nav className="panel lesson-nav" aria-label="Lesson topics">
      <h2>Topics</h2>
      <div>{lessons.map(({ title, icon: Icon }, index) => <button key={title} type="button" aria-pressed={active === index} onClick={() => setActive(index)}>
        <Icon size={16} />{title}
      </button>)}</div>
    </nav>
    <section className="panel lesson-panel">
      <motion.div key={active} className="lesson-content" initial={reduced ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
        <h2>{lesson.title}</h2>
        <p>{lesson.text}</p>
        <div className="lesson-equation">{lesson.equations.map(tex => <MathText key={tex} tex={tex} display />)}</div>
        <p>{lesson.detail}</p>
      </motion.div>
      <ReductionDemo result={result} />
      <div className="lesson-pager">
        <button className="button secondary" type="button" disabled={!active} onClick={() => setActive(i => i - 1)}>Previous topic</button>
        {active < lessons.length - 1
          ? <button className="button primary" type="button" onClick={() => setActive(i => i + 1)}>Next topic</button>
          : <button className="button primary" type="button" onClick={openLab}><BookOpen size={15} /> Open calculator</button>}
      </div>
    </section>
  </div>;
}
