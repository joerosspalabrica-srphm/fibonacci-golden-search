import { Activity, Focus, Minus, Plus, ScanLine } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { format, interval } from '../math/format';
import type { Interval, SearchStep } from '../math/fibonacci';
import { decisionDelay, decisionDuration, trialDuration } from '../plot-motion';
import { MathText } from './MathText';

function ticks(min: number, max: number, count: number) {
  const rough = (max - min) / count;
  if (!Number.isFinite(rough) || rough <= 0) return [min, max];
  const power = Math.pow(10, Math.floor(Math.log10(rough)));
  if (!power) return [min, max];
  const multiple = [1, 2, 2.5, 5, 10].find(candidate => candidate >= rough / power) ?? 10;
  const step = multiple * power;
  const start = Math.ceil(min / step - 1e-10);
  const end = Math.floor(max / step + 1e-10);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end - start > 16 || end <= start) return [min, max];
  return Array.from({ length: end - start + 1 }, (_, i) => (start + i) * step);
}

export function FunctionPlot({ bounds, evaluate, equation, step, count, speed }: {
  bounds: Interval; evaluate: (x: number) => number; equation: string;
  step?: SearchStep; count: number; speed: number;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const clip = useId();
  const gridPattern = useId();
  const discardPattern = useId();
  const reduceMotion = useReducedMotion();
  const [{ width, height }, setSize] = useState({ width: 700, height: 360 });
  const [zoom, setZoom] = useState(0);
  const [hover, setHover] = useState<'alpha' | 'beta' | null>(null);
  const active = step?.before ?? bounds;
  const kept = step?.after ?? bounds;
  const span = bounds.b - bounds.a;
  const visibleSpan = span / (1.6 ** zoom);
  const visibleStart = zoom === 0 ? bounds.a
    : Math.max(bounds.a, Math.min(bounds.b - visibleSpan, kept.a + (kept.b - kept.a) / 2 - visibleSpan / 2));
  const visibleEnd = zoom === 0 ? bounds.b : visibleStart + visibleSpan;
  const view = visibleEnd > visibleStart ? { a: visibleStart, b: visibleEnd } : bounds;
  const layout = { left: width < 400 ? 62 : 70, right: width - 24, top: 25, bottom: height - 43 };
  const plotW = Math.max(1, layout.right - layout.left);
  const plotH = layout.bottom - layout.top;
  const move = { duration: reduceMotion ? 0 : trialDuration / speed / 1000, ease: 'easeInOut' as const };
  const contract = {
    duration: reduceMotion ? 0 : decisionDuration / speed / 1000,
    delay: reduceMotion || !step ? 0 : decisionDelay / speed / 1000,
    ease: 'easeInOut' as const,
  };

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width && entry.contentRect.height) {
        setSize({ width: Math.max(235, entry.contentRect.width), height: Math.max(140, entry.contentRect.height) });
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const points = useMemo(() => {
    const samples = Array.from({ length: 641 }, (_, i) => i === 640 ? view.b : view.a + (view.b - view.a) * (i / 640));
    return samples.map(x => {
      try { return { x, y: evaluate(x) }; } catch { return { x, y: NaN }; }
    });
  }, [view.a, view.b, evaluate]);

  const ordinates = points.map(point => point.y).filter(Number.isFinite);
  const scale = Math.max(0, ...ordinates.map(Math.abs)) || 1;
  let low = Math.min(...ordinates) / scale;
  let high = Math.max(...ordinates) / scale;
  if (!Number.isFinite(low) || !Number.isFinite(high)) { low = -1; high = 1; }
  const padding = low === high ? 0.25 : (high - low) * 0.14;
  low -= padding;
  high += padding;

  const x = (value: number) => layout.left + (value - view.a) / (view.b - view.a) * plotW;
  const y = (value: number) => layout.bottom - (value / scale - low) / (high - low) * plotH;
  const visibleX = (value: number) => x(Math.max(view.a, Math.min(view.b, value)));
  const yMin = Math.max(-Number.MAX_VALUE, low * scale);
  const yMax = Math.min(Number.MAX_VALUE, high * scale);
  const discarded = step?.decision === 'right' ? { a: active.a, b: kept.a } : { a: kept.b, b: active.b };
  const path = points.reduce((line, point, i) => {
    if (!Number.isFinite(point.y)) return line;
    const operation = i && Number.isFinite(points[i - 1].y) ? 'L' : 'M';
    return line + operation + x(point.x).toFixed(2) + ',' + y(point.y).toFixed(2);
  }, '');

  const trials = step ? [
    { key: 'alpha' as const, label: 'α', x: step.alpha, y: step.fAlpha },
    { key: 'beta' as const, label: 'β', x: step.beta, y: step.fBeta },
  ] : [];
  const hoverPoint = trials.find(point => point.key === hover && point.x >= view.a && point.x <= view.b);
  const chosen = trials.filter(point => point.x >= view.a && point.x <= view.b);
  const crowded = chosen.length === 2 && Math.abs(x(chosen[0].x) - x(chosen[1].x)) < 42;

  return <section className="panel visualizer" id="plot-panel" aria-labelledby="plot-title">
    <div className="panel-head with-action">
      <span className="panel-icon"><Activity size={18} /></span>
      <div><h2 id="plot-title">Objective plot</h2></div>
      <span className="step-pill">{step ? 'Iteration ' + step.k + ' / ' + count : 'Initial interval'}</span>
    </div>
    <div className="plot-toolbar">
      <div className="equation"><MathText tex={'f(x) = ' + equation} /></div>
      <div className="zoom-group" aria-label="Plot zoom">
        <button type="button" className="icon-button" onClick={() => { setHover(null); setZoom(z => z - 1); }} disabled={zoom === 0} aria-label="Zoom out" title="Zoom out"><Minus size={15} /></button>
        <button type="button" className="icon-button" onClick={() => { setHover(null); setZoom(z => z + 1); }} disabled={zoom === 12} aria-label="Zoom in" title="Zoom in on retained interval"><Plus size={15} /></button>
        <button type="button" className="icon-button" onClick={() => { setHover(null); setZoom(0); }} disabled={zoom === 0} aria-label="Reset plot zoom" title="Fit full interval"><Focus size={15} /></button>
      </div>
    </div>
    <div ref={frame} className="chart-frame">
      <svg viewBox={'0 0 ' + width + ' ' + height} className="chart" role="group" aria-label={'Objective plot. Current interval ' + interval(active) + '. Retained interval ' + interval(kept)}>
        <defs>
          <clipPath id={clip}><rect x={layout.left} y={layout.top} width={plotW} height={plotH} /></clipPath>
          <pattern id={gridPattern} width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M12 0H0V12" className="plot-microgrid" />
          </pattern>
          <pattern id={discardPattern} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
            <path d="M0 0V7" className="discard-hatch" />
          </pattern>
        </defs>
        <rect className="plot-bg" x={layout.left} y={layout.top} width={plotW} height={plotH} />
        <rect x={layout.left} y={layout.top} width={plotW} height={plotH} fill={'url(#' + gridPattern + ')'} />
        {ticks(yMin, yMax, 5).map(value => <g key={value}>
          <line className={value === 0 ? 'zero-line' : 'grid-line'} x1={layout.left} x2={layout.right} y1={y(value)} y2={y(value)} />
          <text x={layout.left - 9} y={y(value)} textAnchor="end" dominantBaseline="middle">{format(value, 3)}</text>
        </g>)}
        {ticks(view.a, view.b, width < 465 ? 4 : 7).map(value => <g key={value}>
          <line className="grid-line" x1={x(value)} x2={x(value)} y1={layout.top} y2={layout.bottom} />
          <text x={x(value)} y={layout.bottom + 19} textAnchor="middle">{format(value, 5)}</text>
        </g>)}
        <g clipPath={'url(#' + clip + ')'}>
          {step && <motion.g key={step.k} initial={{ opacity: reduceMotion ? 1 : 0 }} animate={{ opacity: 1 }} transition={contract}>
            <rect className="discard-fill" x={visibleX(discarded.a)} y={layout.top} width={Math.max(0, visibleX(discarded.b) - visibleX(discarded.a))} height={plotH} />
            <rect x={visibleX(discarded.a)} y={layout.top} width={Math.max(0, visibleX(discarded.b) - visibleX(discarded.a))} height={plotH} fill={'url(#' + discardPattern + ')'} />
          </motion.g>}
          <motion.rect className="keep-fill" y={layout.top} height={plotH} initial={false}
            animate={{ x: visibleX(kept.a), width: Math.max(0, visibleX(kept.b) - visibleX(kept.a)) }} transition={contract} />
          {step && <motion.rect className="active-outline" y={layout.top + 2} height={plotH - 4} initial={false}
            animate={{ x: visibleX(active.a), width: Math.max(0, visibleX(active.b) - visibleX(active.a)) }} transition={move} />}
          <path className="objective-curve" d={path} />
          <AnimatePresence initial={false}>
            {chosen.map(point => <motion.line key={point.key} className={'guide ' + point.key}
              initial={{ x1: x(point.x), x2: x(point.x), y1: y(point.y), opacity: 0 }} exit={{ opacity: 0 }}
              y2={layout.bottom} animate={{ x1: x(point.x), x2: x(point.x), y1: y(point.y), opacity: 0.72 }} transition={move} />)}
          </AnimatePresence>
        </g>
        <path className="chart-axis" d={'M' + layout.left + ',' + layout.top + 'V' + layout.bottom + 'H' + layout.right} />
        <text className="axis-name" x={layout.left} y={15}>f(x)</text>
        <text className="axis-name" x={layout.right} y={height - 5} textAnchor="end">x</text>
        <AnimatePresence initial={false}>
          {chosen.map(point => <motion.g key={point.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={move}>
            <motion.circle className={'trial-point ' + point.key} initial={false} animate={{ cx: x(point.x), cy: y(point.y) }}
              transition={move} r={6} tabIndex={0}
              aria-label={point.label + ' = ' + format(point.x) + ', f = ' + format(point.y)}
              onFocus={() => setHover(point.key)} onBlur={() => setHover(null)}
              onPointerEnter={() => setHover(point.key)} onPointerLeave={() => setHover(null)}>
              <title>{point.label + ' = ' + format(point.x) + ' · f(' + point.label + ') = ' + format(point.y)}</title>
            </motion.circle>
            <motion.text className={'trial-label ' + point.key} initial={false} textAnchor="middle"
              animate={{ x: x(point.x) + (crowded ? (point.key === 'alpha' ? -10 : 10) : 0), y: y(point.y) - (crowded && point.key === 'alpha' ? 29 : 14) }}
              transition={move}>{point.label}{step?.k}</motion.text>
          </motion.g>)}
        </AnimatePresence>
      </svg>
      {hoverPoint && <div className="chart-tooltip" role="tooltip"
        style={{ left: Math.max(0, Math.min(width - 151, x(hoverPoint.x) - 75)), top: Math.max(0, y(hoverPoint.y) - 72) }}>
        <strong>{hoverPoint.label} = {format(hoverPoint.x)}</strong><span>f({hoverPoint.label}) = {format(hoverPoint.y)}</span>
      </div>}
    </div>
    <div className="legend">
      <span><i className="legend-solid" /> f(x)</span>
      <span><i className="legend-keep" /> Retained</span>
      <span><i className="legend-discard" /> Discarded</span>
      <span><ScanLine size={14} /> Current bounds</span>
    </div>
    <div className="interval-strip">
      <div><span>Current interval</span><strong>{interval(active)}</strong></div>
      <div><span>Retained interval</span><strong className="accent-text">{interval(kept)}</strong></div>
      <div><span>Retained width</span><strong>{format(kept.b - kept.a)}</strong></div>
    </div>
  </section>;
}
