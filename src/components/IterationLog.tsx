import { ChevronDown, Download, List, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { SearchResult, SearchStep } from '../math/fibonacci';
import { format, interval } from '../math/format';
import { downloadExcel } from '../excel-export';
import { MathText } from './MathText';

export type Speed = 0.5 | 1 | 2;

const headerMath = ['k', 'a_k', 'b_k', 'p_k', '\\alpha_k', '\\beta_k', 'f(\\alpha_k)', 'f(\\beta_k)', 'b_{k+1}-a_{k+1}'];

function values(step: SearchStep) {
  return [step.k, step.before.a, step.before.b, step.ratio, step.alpha, step.beta, step.fAlpha, step.fBeta, step.width, step.after.a, step.after.b];
}

function exportCsv(result: SearchResult) {
  const headings = 'k,a_k,b_k,p_k,alpha_k,beta_k,f(alpha_k),f(beta_k),updated_width,a_next,b_next,decision,final_perturbation';
  const rows = result.steps.map(step => [...values(step), step.decision, step.final].join(','));
  const url = URL.createObjectURL(new Blob([headings, '\r\n', rows.join('\r\n'), '\r\n'], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'fibonacci-search-iterations.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Playback({ count, step, seek, playing, playback, speed, setSpeed }: {
  count: number; step: number; seek: (step: number) => void; playing: boolean;
  playback: () => void; speed: Speed; setSpeed: (speed: Speed) => void;
}) {
  return <section className="panel transport" aria-label="Iteration playback">
    <div className="playback-bar">
      <div className="playback-buttons">
        <button className="button secondary control" type="button" onClick={() => seek(step - 1)} disabled={!step} title="Previous step" aria-label="Previous step">
          <SkipBack size={16} /><span>Previous</span>
        </button>
        <button className="button primary play" type="button" onClick={playback} disabled={!count} title={playing ? 'Pause' : 'Play'}>
          {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          {playing ? 'Pause' : 'Play'}
        </button>
        <button className="button secondary control" type="button" onClick={() => seek(step + 1)} disabled={step === count} title="Next step" aria-label="Next step">
          <SkipForward size={16} /><span>Next</span>
        </button>
        <button className="button icon-button reset" type="button" onClick={() => seek(0)} disabled={!step && !playing} title="Reset to start" aria-label="Reset to start">
          <RotateCcw size={17} />
        </button>
      </div>
      <div className="speed-control"><label htmlFor="speed">Speed</label><div className="select-wrap">
        <select id="speed" value={speed} onChange={event => setSpeed(Number(event.target.value) as Speed)}>
          <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
        </select><ChevronDown size={14} aria-hidden="true" />
      </div></div>
    </div>
    <div className="timeline">
      <label htmlFor="timeline">Timeline</label>
        <input id="timeline" type="range" min={0} max={count || 1} step={1} value={step} disabled={!count}
          aria-valuetext={step ? 'Iteration ' + step + ' of ' + count : 'Initial interval'}
          onChange={event => seek(Number(event.target.value))}
          style={{ background: 'linear-gradient(to right, var(--accent) ' + (count ? step / count * 100 : 0) + '%, var(--track) 0)' }} />
      <output htmlFor="timeline">{step} / {count}</output>
    </div>
  </section>;
}

export function IterationLog({ result, expression, step, seek, panel }: {
  result: SearchResult; expression: string; step: number; seek: (step: number) => void; panel: string;
}) {
  const count = result.steps.length;
  const tableViewport = useRef<HTMLDivElement>(null);
  const activeRow = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    const viewport = tableViewport.current;
    const row = activeRow.current;
    if (!viewport?.clientHeight || !row) return;
    const { top, bottom } = viewport.getBoundingClientRect();
    const headHeight = viewport.querySelector('thead')?.getBoundingClientRect().height ?? 0;
    const rowBounds = row.getBoundingClientRect();
    if (rowBounds.bottom > bottom) viewport.scrollTop += rowBounds.bottom - bottom;
    else if (rowBounds.top < top + headHeight) viewport.scrollTop += rowBounds.top - top - headHeight;
  }, [result, step, panel]);

  return <section className="panel history" id="history-panel" aria-labelledby="history-heading">
    <div className="history-toolbar">
      <div className="history-heading"><List size={17} /><h2 id="history-heading">Iteration history</h2></div>
      <div className="export-actions">
        <button type="button" className="button secondary export" onClick={() => exportCsv(result)} disabled={!count}>CSV</button>
        <button type="button" className="button primary export" onClick={() => downloadExcel(result, expression)}><Download size={15} /> Export Excel</button>
      </div>
    </div>
    <div className="table-scroll" ref={tableViewport} tabIndex={0} aria-label="Scrollable iteration history">
      <table>
        <thead><tr>{headerMath.map(tex => <th key={tex} scope="col"><MathText tex={tex} /></th>)}<th scope="col">Retained interval</th></tr></thead>
        <tbody>{result.steps.map(row => <tr key={row.k} ref={row.k === step ? activeRow : undefined} onClick={() => seek(row.k)} className={row.k === step ? 'active-row' : ''} aria-current={row.k === step ? 'step' : undefined}>
          <th scope="row"><button type="button" aria-label={'Show iteration ' + row.k}>{row.k}</button></th>
          {values(row).slice(1, 9).map((value, index) => <td key={index}>{format(value)}</td>)}
          <td><span className="interval-cell">{interval(row.after)}</span>{row.decision === 'tie' && <span className="tie-note">Tie</span>}</td>
        </tr>)}</tbody>
      </table>
      {!count && <p className="empty-table">The initial interval already meets the tolerance.</p>}
    </div>
  </section>;
}
