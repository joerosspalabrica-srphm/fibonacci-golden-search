import { Check, Crosshair, MoveRight } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import type { SearchResult, SearchStep } from '../math/fibonacci';
import { format, interval, texNumber } from '../math/format';
import { MathText } from './MathText';
import { decisionDelay } from '../plot-motion';

export function StepInspector({ result, step, speed }: { result: SearchResult; step?: SearchStep; speed: number }) {
  const reduced = useReducedMotion();
  const count = result.plan.count;
  const idx = step ? count - step.k + 2 : 0;
  const op = step?.decision === 'left' ? '<' : step?.decision === 'right' ? '>' : '=';
  return <aside className="panel inspector" id="inspector-panel" aria-labelledby="inspector-title">
    <div className="panel-head">
      <span className="panel-icon"><Crosshair size={18} /></span>
      <div><h2 id="inspector-title">Step inspector</h2></div>
    </div>
    <motion.div className="inspector-body" key={step?.k ?? 0}
      initial={reduced ? false : { opacity: 0.5, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      {!step ? <div className="initial-step">
        <span className="label-chip">START</span>
        <h3>Initial interval</h3>
        <MathText tex={'[a_0,b_0]=' + interval(result.input)} display />
        <p>{count ? 'Advance to the first iteration to place two trial points and compare their objective values.' : 'The starting width is already within tolerance. No trial points are required.'}</p>
      </div> : <>
        <div className="inspector-kicker"><span className="label-chip">STEP {String(step.k).padStart(2, '0')}</span><span>{step.final ? 'Final ratio offset' : 'Fibonacci ratio'}</span></div>
        <div className="ratio-box">
          <MathText tex={step.final
            ? String.raw`p_{${step.k}}=\tfrac12-${texNumber(result.input.perturbation)} = ${texNumber(step.ratio)}`
            : String.raw`p_{${step.k}}=1-\tfrac{F_{${idx - 1}}}{F_{${idx}}} \approx ${texNumber(step.ratio)}`} />
        </div>
        <h3 className="inspector-label">Trial points</h3>
        <div className="trial-calcs">
          <div><MathText tex={String.raw`\alpha_k=a_k+p_k(b_k-a_k)`} /><strong className="accent-text">{format(step.alpha)}</strong></div>
          <small>{format(step.before.a)} + {format(step.ratio, 6)} × {format(step.before.b - step.before.a)}</small>
          <div><MathText tex={String.raw`\beta_k=b_k-p_k(b_k-a_k)`} /><strong className="beta-text">{format(step.beta)}</strong></div>
          <small>{format(step.before.b)} − {format(step.ratio, 6)} × {format(step.before.b - step.before.a)}</small>
        </div>
        <div className="trial-values">
          <div><MathText tex={String.raw`f(\alpha_k)`} /><strong>{format(step.fAlpha, 6)}</strong></div>
          <div><MathText tex={String.raw`f(\beta_k)`} /><strong>{format(step.fBeta, 6)}</strong></div>
        </div>
        <motion.div className="decision" initial={reduced ? false : { opacity: 0.3 }} animate={{ opacity: 1 }}
          transition={{ duration: reduced ? 0 : 0.24 / speed, delay: reduced ? 0 : decisionDelay / speed / 1000 }}>
          <div className="decision-title"><MoveRight size={16} /><h3>Interval decision</h3></div>
          <div className="decision-math"><MathText tex={String.raw`f(\alpha_k) ${op} f(\beta_k)`} /><strong>Keep {interval(step.after)}</strong></div>
          <p>{step.decision === 'tie'
            ? 'The values tie. Keep the left interval by convention and discard the portion to the right of β.'
            : step.decision === 'left'
              ? 'The left trial is lower. For a unimodal objective, the portion to the right of β can be discarded.'
              : 'The right trial is lower. For a unimodal objective, the portion to the left of α can be discarded.'}</p>
          <div className="step-width"><span>Updated width</span><strong>{format(step.width)}</strong></div>
        </motion.div>
        {step.final && <div className="tolerance-note"><Check size={15} /><span>Tolerance met. Width {format(result.finalWidth)} ≤ {format(result.input.tolerance)}.</span></div>}
      </>}
    </motion.div>
  </aside>;
}
