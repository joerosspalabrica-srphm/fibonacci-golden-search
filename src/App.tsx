import { Activity, BookOpen, Crosshair, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PRESETS, type Draft } from './math/presets';
import { runSearch } from './math/run';
import { ProblemSetup } from './components/ProblemSetup';
import { FunctionPlot } from './components/FunctionPlot';
import { StepInspector } from './components/StepInspector';
import { IterationLog, Playback, type Speed } from './components/IterationLog';
import { Learn } from './components/Learn';
import { interval } from './math/format';
import { stepInterval } from './plot-motion';

const defaultPreset = PRESETS[0];
const firstRun = runSearch(defaultPreset.draft);
type View = 'lab' | 'learn';
const panels = [['plot', 'Plot'], ['setup', 'Setup'], ['inspector', 'Steps'], ['history', 'History']] as const;
type Panel = typeof panels[number][0];

function loadTheme() {
  try { return localStorage.getItem('fibonacci-theme') === 'dark'; }
  catch { return false; }
}

export function App() {
  const [view, setView] = useState<View>(location.hash === '#learn' ? 'learn' : 'lab');
  const [panel, setPanel] = useState<Panel>('plot');
  const [dark, setDark] = useState(loadTheme);
  const [draft, setDraft] = useState(defaultPreset.draft);
  const [preset, setPreset] = useState(defaultPreset.id);
  const [run, setRun] = useState(firstRun);
  const [runId, setRunId] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const { result } = run;
  const count = result.steps.length;
  const currentStep = result.steps[step - 1];

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem('fibonacci-theme', dark ? 'dark' : 'light'); } catch { /* Theme still applies to this page. */ }
  }, [dark]);

  useEffect(() => {
    const syncView = () => {
      setView(location.hash === '#learn' ? 'learn' : 'lab');
      setPlaying(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', syncView);
    return () => window.removeEventListener('hashchange', syncView);
  }, []);

  useEffect(() => {
    if (!playing || step >= count) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step + 1 >= count) setPlaying(false);
    }, stepInterval / speed);
    return () => window.clearTimeout(timer);
  }, [playing, count, step, speed]);

  const navigate = (page: View) => {
    if (page !== view) location.hash = page === 'learn' ? 'learn' : 'lab';
  };

  const recalculate = (next: Draft) => {
    setPlaying(false);
    try {
      const calculated = runSearch(next);
      setRun(calculated);
      setRunId(id => id + 1);
      setStep(calculated.result.steps.length ? 1 : 0);
      setError('');
      setDirty(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The search could not be calculated. Check the inputs.');
    }
  };

  const edit = (key: keyof Draft, value: string) => {
    setDraft(previous => ({ ...previous, [key]: value }));
    setPreset('custom');
    setDirty(true);
    setError('');
    setPlaying(false);
  };

  const select = (id: string) => {
    setPreset(id);
    const example = PRESETS.find(item => item.id === id);
    if (example) {
      setDraft(example.draft);
      recalculate(example.draft);
    }
  };

  const seek = (index: number) => {
    setPlaying(false);
    setStep(Math.max(0, Math.min(index, count)));
  };

  const togglePlayback = () => {
    if (!count) return;
    if (playing) {
      setPlaying(false);
      return;
    }
    if (step >= count) setStep(0);
    setPlaying(true);
  };

  return <div className="app-shell" data-view={view}>
    <header className="app-header">
      <div className="header-inner">
        <button className="brand" onClick={() => navigate('lab')} type="button">
          <span className="brand-logo" aria-hidden="true">ƒ</span>
          <span className="brand-name">Fibonacci Search Lab</span>
        </button>
        {view === 'lab' && <div className="run-summary"><Crosshair size={15} aria-hidden="true" /> Final bracket <strong>{interval(result.finalInterval)}</strong></div>}
        <nav aria-label="Main navigation" className="header-actions">
          <button type="button" className="nav-button" onClick={() => navigate('lab')} aria-current={view === 'lab' ? 'page' : undefined}><Activity size={16} /> Calculator</button>
          <button type="button" className="nav-button" onClick={() => navigate('learn')} aria-current={view === 'learn' ? 'page' : undefined}><BookOpen size={16} /> Learn the method</button>
          <button type="button" className="icon-button" onClick={() => setDark(value => !value)} aria-label={dark ? 'Use light theme' : 'Use dark theme'} title={dark ? 'Use light theme' : 'Use dark theme'}>
            {dark ? <Sun size={18} /> : <Moon size={17} />}
          </button>
        </nav>
      </div>
    </header>
    <main className="app-main">
      {view === 'learn' ? <>
        <div className="page-intro"><h1>Learn the method</h1></div>
        <Learn result={result} openLab={() => navigate('lab')} />
      </> : <div className="workspace" data-panel={panel}>
          <nav className="workspace-nav" aria-label="Calculator panels">
            {panels.map(([key, label]) => <button className="nav-button" type="button" key={key} aria-pressed={panel === key}
              aria-controls={key + '-panel'} onClick={() => setPanel(key)}>{label}</button>)}
          </nav>
          <span className="sr-only" role="status">
            {currentStep ? 'Iteration ' + currentStep.k + ' of ' + count + '. Retained interval ' + interval(currentStep.after) : 'Initial interval ' + interval(result.input)}
          </span>
          <ProblemSetup draft={draft} preset={preset} edit={edit} select={select} calculate={() => recalculate(draft)} result={result} dirty={dirty} error={error} />
          <FunctionPlot key={runId} bounds={result.input} evaluate={run.evaluate} equation={run.tex} step={currentStep} count={count} speed={speed} />
          <StepInspector result={result} step={currentStep} speed={speed} />
          <Playback count={count} step={step} seek={seek} playback={togglePlayback} playing={playing} speed={speed} setSpeed={setSpeed} />
          <IterationLog result={result} expression={run.expression} step={step} seek={seek} panel={panel} />
        </div>}
    </main>
  </div>;
}
