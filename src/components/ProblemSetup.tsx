import { Calculator, ChevronDown, ListOrdered, TriangleAlert } from 'lucide-react';
import type { FormEvent } from 'react';
import { PRESETS, type Draft } from '../math/presets';
import type { SearchResult } from '../math/fibonacci';
import { format } from '../math/format';
import { MathText } from './MathText';

const fields = [
  ['a', 'Lower bound', 'a_0'],
  ['b', 'Upper bound', 'b_0'],
  ['tolerance', 'Tolerance', '\\varepsilon'],
  ['perturbation', 'Final ratio offset', '\\varepsilon_i'],
] as const;

export function ProblemSetup({ draft, preset, edit, select, calculate, result, dirty, error }: {
  draft: Draft; preset: string; edit: (key: keyof Draft, value: string) => void;
  select: (id: string) => void; calculate: () => void; result: SearchResult; dirty: boolean; error: string;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    calculate();
  };
  return <aside className="panel setup" id="setup-panel">
    <div className="panel-head">
      <span className="panel-icon"><Calculator size={17} /></span>
      <div><h2>Problem setup</h2></div>
    </div>
    <form className="setup-form" onSubmit={submit} noValidate>
      <label className="field-label" htmlFor="preset">Load an example</label>
      <div className="select-wrap">
        <select id="preset" value={preset} onChange={event => select(event.target.value)}>
          {PRESETS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          <option value="custom">Custom problem</option>
        </select>
        <ChevronDown size={15} aria-hidden="true" />
      </div>
      <label className="field-label objective-label" htmlFor="objective">Objective function <MathText tex="f(x)" /></label>
      <input id="objective" className="expression-input" type="text" maxLength={220} spellCheck={false}
        autoCapitalize="off" autoComplete="off" value={draft.expression} onChange={event => edit('expression', event.target.value)}
        aria-describedby="expression-help" />
      <p className="field-help" id="expression-help">Use <code>x</code> as the variable and <code>^</code> for powers.</p>
      <div className="field-grid">
        {fields.map(([key, label, symbol]) => <div key={key}>
          <label className="field-label" htmlFor={key}>{label} <MathText tex={symbol} /></label>
          <input id={key} type="text" inputMode="decimal" autoComplete="off" spellCheck={false} className="number-input"
            value={draft[key]} onChange={event => edit(key, event.target.value)} />
        </div>)}
      </div>
      <button className="button primary calculate" type="submit"><Calculator size={16} /> Calculate</button>
      {error ? <p className="form-error" role="alert">{error}</p>
        : dirty && <p className="field-help pending" role="status">Calculate to apply your changes.</p>}
    </form>
    <div className="sequence">
      <div className="sequence-heading"><ListOrdered size={17} /><h3>Fibonacci sequence</h3></div>
      <ol className="fib-list" aria-label="Fibonacci sequence">
        {result.plan.fib.map((value, index) => <li key={index} className={index === result.plan.count + 1 ? 'selected' : ''} title={'F' + index + ' = ' + value}>
          <span>F<sub>{index}</sub></span><strong>{format(value, 6)}</strong>
        </li>)}
      </ol>
      <div className="plan-detail"><span>Planned iterations</span><strong>N = {result.plan.count}</strong></div>
      <div className="plan-detail"><span>Theoretical width bound</span><strong>{format(result.plan.bound)}</strong></div>
    </div>
    <div className="assumption"><TriangleAlert size={17} /><p><strong>Unimodal objective required.</strong> A unique valley or monotone objective supports the interval decisions. The lab does not verify unimodality.</p></div>
  </aside>;
}
