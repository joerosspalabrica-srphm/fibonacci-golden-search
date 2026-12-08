let formStatus = 'clean'; // 'clean' | 'dirty' | 'error'

function clearInputErrors() {
  for (const id of ['objective', 'a', 'b', 'tolerance', 'perturbation']) {
    const input = element(id);
    if (!input) continue;
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }
}

function inferErrorFields(message) {
  const msg = String(message || '').toLowerCase();
  const fields = [];
  if (msg.includes('lower bound') || msg.includes('a₀')) fields.push('a');
  if (msg.includes('upper bound') || msg.includes('b₀')) fields.push('b');
  if (msg.includes('bounds') && !fields.length) fields.push('a', 'b');
  if (msg.includes('tolerance') || msg.includes('iteration limit') || msg.includes('floating-point') || msg.includes('collapse') || msg.includes('misses')) fields.push('tolerance');
  if (msg.includes('perturbation') || msg.includes('ratio offset') || msg.includes('ε₁')) fields.push('perturbation');
  if (msg.includes('objective') || msg.includes('expected') || msg.includes('unexpected') || msg.includes('domain') || msg.includes('expression') || msg.includes('f(')) fields.push('objective');
  if (!fields.length) fields.push('objective');
  return fields;
}

function syncExportButtons() {
  const exportCsv = element('export');
  const exportExcel = element('export-excel');
  const exportPrint = element('export-print');
  const hasRows = run
    ? (run.result.method === 'gss' ? run.result.tableRows.length > 0 : run.result.steps.length > 0)
    : false;
  const staleBlocked = formStatus !== 'clean';
  const staleTitle = 'Click Calculate with valid inputs before exporting';
  if (exportCsv) {
    exportCsv.disabled = staleBlocked || !hasRows;
    if (staleBlocked) exportCsv.title = staleTitle;
    else exportCsv.removeAttribute('title');
  }
  if (exportExcel) {
    exportExcel.disabled = staleBlocked || !run;
    if (staleBlocked) exportExcel.title = staleTitle;
    else exportExcel.removeAttribute('title');
  }
  if (exportPrint) {
    exportPrint.disabled = staleBlocked || !run;
    if (staleBlocked) exportPrint.title = staleTitle;
    else exportPrint.removeAttribute('title');
  }
}

function setFormStatus(nextStatus, errorMessage = '') {
  formStatus = nextStatus;
  const ws = element('workspace');
  if (ws) ws.dataset.stale = formStatus === 'clean' ? 'false' : 'true';
  clearInputErrors();
  if (formStatus === 'error') {
    for (const id of inferErrorFields(errorMessage)) {
      const input = element(id);
      if (!input) continue;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'error');
    }
    lastCueKey = '';
    setTeacherCue('error', 'FIX INPUT', false);
    setPlotNarration('Input error — previous valid run is displayed until you fix the highlighted field and click Calculate.');
  }
  syncExportButtons();
}

function scheduleReducedStep() {
  clearTimeout(reducedTimer);
  reducedTimer = 0;
  const count = run.result.steps.length;
  if (!playing || step >= count) {
    stopPlayback();
    return;
  }
  reducedTimer = setTimeout(() => {
    reducedTimer = 0;
    if (!playing) return;
    step++;
    elapsed = getTimeline(step).total;
    syncStepUi();
    paintAt(step, elapsed);
    scheduleReducedStep();
  }, stepInterval / currentSpeed());
}

function tick(now) {
  if (!playing) return;
  const dt = Math.min(100, Math.max(0, now - lastNow)) * currentSpeed();
  lastNow = now;
  const tl = getTimeline();
  const count = run.result.steps.length;

  if (holdUntil) {
    if (now < holdUntil) {
      if (camera) paintAt(step, elapsed);
      rafId = requestAnimationFrame(tick);
      return;
    }
    holdUntil = 0;
    if (step < count) {
      step++;
      elapsed = 0;
      syncStepUi();
    } else {
      stopPlayback();
      return;
    }
  }

  elapsed += dt;
  if (elapsed >= tl.total) {
    elapsed = tl.total;
    paintAt(step, elapsed);
    if (playOnce || step >= count) {
      stopPlayback();
      return;
    }
    holdUntil = now + stepHold / currentSpeed();
    rafId = requestAnimationFrame(tick);
    return;
  }

  paintAt(step, elapsed);
  rafId = requestAnimationFrame(tick);
}

function startPlayback(singleStep = false) {
  if (!run) return;
  const count = run.result.steps.length;
  if (!count) return;
  const tl = getTimeline();

  if (isInstantMode()) {
    stopPlayback();
    cancelCameraTransition();
    if (singleStep) {
      if (step >= count) return;
      step++;
      elapsed = getTimeline(step).total;
      syncStepUi();
      paintAt(step, elapsed);
      return;
    }
    if (step === 0 || (step === count && elapsed >= tl.total)) {
      step = 1;
    } else if (step < count) {
      step++;
    }
    elapsed = getTimeline(step).total;
    playOnce = false;
    playing = true;
    syncStepUi();
    paintAt(step, elapsed);
    scheduleReducedStep();
    return;
  }

  if (singleStep) {
    stopPlayback();
    if (step >= count) return;
    step++;
    elapsed = 0;
    playOnce = true;
    playing = true;
    syncStepUi();
    paintAt(step, elapsed);
    lastNow = performance.now();
    rafId = requestAnimationFrame(tick);
    return;
  }

  if (step === 0 || (step === count && elapsed >= tl.total)) {
    step = 1;
    elapsed = 0;
    syncStepUi();
  } else if (elapsed >= tl.total && step < count) {
    step++;
    elapsed = 0;
    syncStepUi();
  }
  playOnce = false;
  playing = true;
  updateControls();
  lastNow = performance.now();
  rafId = requestAnimationFrame(tick);
}

function togglePlay() {
  if (playing) {
    stopPlayback();
    return;
  }
  startPlayback(false);
}

function seek(index) {
  if (!run) return;
  stopPlayback();
  cancelCameraTransition();
  const count = run.result.steps.length;
  const next = Math.max(0, Math.min(index, count));
  const tl = getTimeline(next);
  step = next;
  elapsed = next > 0 ? tl.total : 0;
  syncStepUi();
  paintAt(step, elapsed);
}

function stepNext() {
  if (!run || step >= run.result.steps.length) return;
  startPlayback(true);
}

function stepPrevious() {
  if (!run || step <= 0) return;
  seek(step - 1);
}

function resetSearch() {
  if (!run) return;
  cancelCameraTransition();
  seek(0);
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

function formatEquationHtml(raw) {
  let s = escapeHtml(normalizeExcelExpression(raw));
  // Convert exp(...) to e^(...) so superscripts render cleanly
  s = s.replace(/\bexp\(([^()]+)\)/gi, 'e^($1)');
  // Remove explicit * before variables, functions, or opening parens (keep · between digits)
  s = s.replace(/(\d)\s*\*\s*(\d)/g, '$1 · $2');
  s = s.replace(/(\d)\s*\*\s*([a-zA-Z])/g, '$1$2');
  s = s.replace(/\s*\*\s*/g, ' ');
  // Superscripts: ^(...) or ^token
  s = s.replace(/\^\(([^()]+)\)/g, '<sup>$1</sup>');
  s = s.replace(/\^([+-]?\d+(?:\.\d+)?|[a-zA-Z])/g, '<sup>$1</sup>');
  // Greek constants
  s = s.replace(/\bpi\b/gi, 'π').replace(/\btau\b/gi, 'τ');
  // Clean minus sign & operator spacing BEFORE inserting class="fn-name" tags (and skip existing tags)
  s = s.replace(/(<[^>]+>)|(\d[eE][+-]\d+)|(\s*-\s*)|(\s*\+\s*)/g, (match, tag, sci, minus, plus) => {
    if (tag) return tag;
    if (sci) return sci.replace('-', '−');
    if (minus) return ' − ';
    if (plus) return ' + ';
    return match;
  }).replace(/\(\s*−\s*/g, '(−').replace(/<sup>\s*−\s*/g, '<sup>−');
  // Format variable x, Euler's e, and upright function names (case-insensitive), skipping tags & HTML entities
  const fns = new Set(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'ln', 'log', 'log10', 'log2', 'sqrt', 'cbrt', 'abs', 'pow', 'min', 'max']);
  s = s.replace(/(<[^>]+>|&[a-zA-Z0-9#]+;)|(\b[a-zA-Z][a-zA-Z0-9]*\b)/g, (match, skip, word) => {
    if (skip) return skip;
    const lower = word.toLowerCase();
    if (lower === 'sqrt') return '√';
    if (fns.has(lower)) return `<span class="fn-name">${lower}</span>`;
    if (lower === 'x' || lower === 'e') return `<i>${lower}</i>`;
    return word;
  });
  // Handle coefficient immediately before x or e (e.g. 14x -> 14<i>x</i>, 2e -> 2<i>e</i>), skipping tags
  s = s.replace(/(<[^>]+>)|(\d)(x|e)\b/gi, (match, tag, d, v) => tag || `${d}<i>${v.toLowerCase()}</i>`);
  return `<i>f</i>(<i>x</i>) = ${s}`;
}

function currentFormDraft() {
  const draft = Object.fromEntries(new FormData(form));
  if (activeMethod === 'gss') draft.goal = gssGoal;
  return draft;
}

function fillFormFromDraft(draft) {
  for (const [field, value] of Object.entries(draft)) {
    if (field === 'goal') {
      gssGoal = value === 'max' ? 'max' : 'min';
      for (const btn of element('goal-toggle').querySelectorAll('button[data-goal]')) {
        btn.setAttribute('aria-pressed', String(btn.dataset.goal === gssGoal));
      }
      continue;
    }
    const input = form.elements.namedItem(field);
    if (input) input.value = String(value);
  }
  if (typeof updateMathLivePreview === 'function') {
    updateMathLivePreview('objective', 'calc-math-preview');
  }
}

const CALC_PRESETS = {
  fib: [
    { label: 'Lecture', draft: { expression: 'x^4 - 14x^3 + 60x^2 - 70x', a: '0', b: '2', tolerance: '0.3', perturbation: '0.05' } },
    { label: 'Excel', draft: { expression: 'x^2 - 4x + 5', a: '0', b: '5', tolerance: '0.25', perturbation: '0.01' } },
    { label: 'Trig', draft: { expression: 'x^2 + 4cos(x)', a: '1', b: '3', tolerance: '0.1', perturbation: '0.01' } },
  ],
  gss: [
    { label: 'Example 9', draft: { expression: '3x^2 - 6x + 5', a: '0.5', b: '2', tolerance: '0.1', goal: 'min' } },
    { label: 'Excel Formula', draft: { expression: 'x^4 - 14x^3 + 60x^2 - 70x', a: '0', b: '2', tolerance: '0.1', goal: 'min' } },
    { label: 'Maximize', draft: { expression: '-x^2 + 6x - 4', a: '0', b: '6', tolerance: '0.15', goal: 'max' } },
  ],
};

function renderCalcPresets() {
  const box = element('calc-presets');
  if (!box) return;
  const list = CALC_PRESETS[activeMethod] || [];
  const saved = typeof getSavedCalcPresets === 'function' ? getSavedCalcPresets(activeMethod) : [];
  const builtInHtml = list.map((p, idx) =>
    `<button type="button" class="calc-preset-chip" data-calc-preset="${idx}">${p.label}</button>`
  ).join('');
  const savedHtml = saved.map((p, idx) =>
    `<span class="calc-preset-chip is-saved"><button type="button" data-saved-preset="${idx}">${escapeHtml(p.label)}</button><button type="button" class="preset-del" data-del-preset="${idx}" aria-label="Delete saved preset ${escapeHtml(p.label)}" title="Delete preset">×</button></span>`
  ).join('');
  box.innerHTML = `<span class="field-hint" style="margin-right:2px">Quick load:</span>${builtInHtml}${savedHtml}`;
}

function clearCalculatorSetup() {
  stopPlayback();
  cancelCameraTransition();
  yCache.clear();
  lastCueKey = '';
  const blank = activeMethod === 'gss' ? { ...BLANK_GSS_DRAFT } : { ...BLANK_FIB_DRAFT };
  fillFormFromDraft(blank);
  run = null;
  step = 0;
  elapsed = 0;
  follow = true;
  methodState[activeMethod] = {
    draft: { ...blank },
    run: null,
    step: 0,
    elapsed: 0,
    follow: true,
  };
  element('error').hidden = true;
  element('pending').hidden = true;
  setFormStatus('clean');
  syncStepUi();
  paintAt(0, 0);
}

function syncMethodChrome() {
  const isGss = activeMethod === 'gss';
  document.documentElement.dataset.method = activeMethod;
  element('app-shell').dataset.method = activeMethod;
  document.title = isGss ? 'Golden Section Search' : 'Fibonacci Search Method';
  element('brand-name').textContent = isGss ? 'Golden Section Search' : 'Fibonacci Search Method';
  element('brand-logo').textContent = isGss ? 'φ' : 'ƒ';
  for (const btn of element('method-switch').querySelectorAll('button[data-method]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.method === activeMethod));
  }
  element('goal-field').hidden = !isGss;
  element('perturbation-field').hidden = isGss;
  element('fib-sequence-box').hidden = isGss;
  element('gss-summary-box').hidden = !isGss;
  renderCalcPresets();
}

function renderMethodSummary() {
  if (!run) return;
  element('equation').innerHTML = formatEquationHtml(run.expression);
  if (run.result.method === 'gss') {
    const { p, oneMinusP, tableRows } = run.result;
    const stopIter = tableRows.at(-1)?.iteration ?? 0;
    element('gss-p-val').textContent = format(p, 6);
    element('gss-1mp-val').textContent = format(oneMinusP, 6);
    element('gss-count').textContent = `Iter ${stopIter} (${run.result.steps.length} shrinks)`;
  } else {
    const { plan } = run.result;
    element('sequence').innerHTML = plan.fib.map((value, i) =>
      `<li class="${i === plan.count + 1 ? 'selected' : ''}"><span>F<sub>${i}</sub></span><strong>${format(value, 6)}</strong></li>`
    ).join('');
    element('count').textContent = 'N = ' + plan.count;
    element('bound').textContent = format(plan.bound);
  }
}

function calculate(restoreState = null) {
  stopPlayback();
  cancelCameraTransition();
  yCache.clear();
  lastCueKey = '';
  const draft = currentFormDraft();
  let nextRun;
  try {
    nextRun = activeMethod === 'gss' ? runGssSearch(draft) : runSearch(draft);
  } catch (error) {
    element('error').textContent = error.message;
    element('error').hidden = false;
    element('pending').hidden = true;
    setFormStatus('error', error.message);
    return false;
  }
  run = nextRun;
  methodState[activeMethod].draft = { ...draft };
  methodState[activeMethod].run = run;
  element('error').hidden = true;
  element('pending').hidden = true;
  setFormStatus('clean');

  const count = run.result.steps.length;
  if (restoreState) {
    step = Math.max(0, Math.min(restoreState.step || 0, count));
    elapsed = step > 0 ? Math.min(restoreState.elapsed || 0, getTimeline(step).total) : 0;
    follow = restoreState.follow !== undefined ? Boolean(restoreState.follow) : true;
  } else {
    step = 0;
    elapsed = 0;
    follow = true;
  }
  lastModeScale = currentModeScale();

  renderMethodSummary();
  renderHistory();
  buildChart();
  syncStepUi();
  paintAt(step, elapsed);
  return true;
}

function switchMethod(nextMethod, withTransition = true) {
  if (nextMethod !== 'fib' && nextMethod !== 'gss') return;
  if (nextMethod === activeMethod) return;

  const doSwitch = () => {
    stopPlayback();
    cancelCameraTransition();
    if (typeof stopLearnAnimation === 'function') stopLearnAnimation();
    if (typeof stopGssLearnAnimation === 'function') stopGssLearnAnimation();

    methodState[activeMethod] = {
      draft: currentFormDraft(),
      run: methodState[activeMethod].run || run,
      step,
      elapsed,
      follow,
    };

    activeMethod = nextMethod;
    syncMethodChrome();
    const saved = methodState[activeMethod];
    fillFormFromDraft(saved.draft);
    run = saved.run;
    const hasDraftInput = Boolean(String(saved.draft.expression || '').trim() || String(saved.draft.a || '').trim() || String(saved.draft.b || '').trim());

    if (!hasDraftInput && !run) {
      step = 0;
      elapsed = 0;
      follow = true;
      element('error').hidden = true;
      element('pending').hidden = true;
      setFormStatus('clean');
      syncStepUi();
      paintAt(0, 0);
    } else if (hasDraftInput) {
      const ok = calculate({ step: saved.step, elapsed: saved.elapsed, follow: saved.follow });
      if (!ok) {
        if (run) {
          const count = run.result.steps.length;
          step = Math.max(0, Math.min(saved.step || 0, count));
          elapsed = step > 0 ? Math.min(saved.elapsed || 0, getTimeline(step).total) : 0;
          follow = saved.follow !== undefined ? Boolean(saved.follow) : true;
          renderMethodSummary();
          renderHistory();
          buildChart();
          syncStepUi();
          paintAt(step, elapsed);
        } else {
          syncStepUi();
          paintAt(0, 0);
        }
        setFormStatus('error', element('error').textContent);
      }
    } else {
      const count = run.result.steps.length;
      step = Math.max(0, Math.min(saved.step || 0, count));
      elapsed = step > 0 ? Math.min(saved.elapsed || 0, getTimeline(step).total) : 0;
      follow = saved.follow !== undefined ? Boolean(saved.follow) : true;
      renderMethodSummary();
      renderHistory();
      buildChart();
      syncStepUi();
      paintAt(step, elapsed);
    }

    if (!element('learn').hidden) {
      if (activeMethod === 'gss' && typeof openGssLearnView === 'function') openGssLearnView();
      else if (activeMethod === 'fib' && typeof openLearnView === 'function') openLearnView();
    }
    if (!element('game').hidden && typeof onGameMethodChanged === 'function') {
      onGameMethodChanged();
    }
  };

  if (withTransition && typeof playModeTransition === 'function') {
    playModeTransition(nextMethod === 'gss' ? 'method-gss' : 'method-fib', doSwitch);
  } else {
    doSwitch();
  }
}

function setGssGoal(nextGoal) {
  const goal = nextGoal === 'max' ? 'max' : 'min';
  if (goal === gssGoal && activeMethod === 'gss') return;
  gssGoal = goal;
  for (const btn of element('goal-toggle').querySelectorAll('button[data-goal]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.goal === gssGoal));
  }
  if (activeMethod === 'gss' && run) calculate();
}

function applyDraftAndOpenLab(draft, targetMethod) {
  if (targetMethod && targetMethod !== activeMethod) {
    switchMethod(targetMethod, false);
  }
  fillFormFromDraft(draft);
  showLearn(false);
  calculate();
}

function showView(viewName, withTransition = false) {
  const currentActiveView = element('app-shell').dataset.view || 'lab';
  if (viewName === currentActiveView && !element(viewName === 'lab' ? 'workspace' : viewName).hidden) return;
  stopPlayback();
  cancelCameraTransition();
  if (viewName !== 'learn') {
    if (typeof stopLearnAnimation === 'function') stopLearnAnimation();
    if (typeof stopGssLearnAnimation === 'function') stopGssLearnAnimation();
  }
  if (viewName !== 'game' && typeof closeGameView === 'function') {
    closeGameView();
  }
  if (viewName !== 'race' && typeof closeRaceView === 'function') {
    closeRaceView();
  }

  const applyView = () => {
    element('app-shell').dataset.view = viewName;
    element('workspace').hidden = viewName !== 'lab';
    element('summary').hidden = viewName !== 'lab';
    element('learn-pill').hidden = viewName !== 'learn';
    element('learn').hidden = viewName !== 'learn';
    element('game-pill').hidden = viewName !== 'game';
    element('game').hidden = viewName !== 'game';
    if (element('race-pill')) element('race-pill').hidden = viewName !== 'race';
    if (element('race')) element('race').hidden = viewName !== 'race';
    window.scrollTo(0, 0);
    for (const [id, active] of [['lab-nav', viewName === 'lab'], ['learn-nav', viewName === 'learn'], ['game-nav', viewName === 'game'], ['race-nav', viewName === 'race']]) {
      const btn = element(id);
      if (!btn) continue;
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    }
    if (viewName === 'learn') {
      if (activeMethod === 'gss' && typeof openGssLearnView === 'function') openGssLearnView();
      else if (typeof openLearnView === 'function') openLearnView();
    } else if (viewName === 'game') {
      if (typeof openGameView === 'function') openGameView(false);
    } else if (viewName === 'race') {
      if (typeof openRaceView === 'function') openRaceView();
    } else {
      if (run) buildChart();
      paintAt(step, elapsed);
    }
  };

  if (withTransition && typeof playModeTransition === 'function') {
    playModeTransition(viewName, applyView);
  } else if (viewName === 'game' && withTransition && typeof playGameTransition === 'function') {
    playGameTransition(applyView);
  } else {
    applyView();
  }
}

function showLearn(learn) {
  showView(learn ? 'learn' : 'lab');
}

element('method-switch').onclick = event => {
  const btn = event.target.closest('button[data-method]');
  if (btn) switchMethod(btn.dataset.method);
};
element('goal-toggle').onclick = event => {
  const btn = event.target.closest('button[data-goal]');
  if (btn) setGssGoal(btn.dataset.goal);
};

form.addEventListener('submit', event => { event.preventDefault(); calculate(); });
form.addEventListener('input', () => {
  stopPlayback();
  element('error').hidden = true;
  element('pending').hidden = false;
  setFormStatus('dirty');
});

element('previous').onclick = stepPrevious;
element('next').onclick = stepNext;
element('reset').onclick = resetSearch;
element('play').onclick = togglePlay;
element('timeline').oninput = event => {
  if (!run) return;
  stopPlayback();
  cancelCameraTransition();
  const count = run.result.steps.length;
  const raw = Math.max(0, Math.min(Number(event.currentTarget.value), count));
  if (raw <= 0) {
    const changed = step !== 0;
    step = 0;
    elapsed = 0;
    if (changed) syncStepUi();
    paintAt(0, 0);
    updateControls();
    return;
  }
  const targetStep = Math.min(count, Math.ceil(raw));
  const tl = getTimeline(targetStep);
  const frac = raw - (targetStep - 1);
  const changed = step !== targetStep;
  step = targetStep;
  elapsed = clamp01(frac) * tl.total;
  if (changed) syncStepUi();
  paintAt(step, elapsed);
  updateControls();
};
element('rows').onclick = event => {
  const target = event.target.closest('[data-step]');
  if (target) seek(Number(target.dataset.step));
};
function jumpToBeat(beatId) {
  if (!run) return;
  stopPlayback();
  cancelCameraTransition();
  const tl = getTimeline();
  const idx = tl.beats.findIndex(b => b.id === beatId);
  if (idx < 0) return;
  const slice = tl.beats[idx];
  elapsed = idx === tl.beats.length - 1 ? tl.total : slice.start + Math.max(0, slice.duration - 1);
  paintAt(step, elapsed);
  updateControls();
}

element('inspector').onclick = event => {
  const btn = event.target.closest('button[data-stage-jump]');
  if (!btn || step <= 0) return;
  jumpToBeat(btn.dataset.stageJump);
};

element('workspace-nav').onclick = event => {
  const button = event.target.closest('button[data-panel]');
  if (!button) return;
  element('workspace').dataset.panel = button.dataset.panel;
  for (const option of element('workspace-nav').children) {
    option.setAttribute('aria-pressed', String(option === button));
  }
  if (button.dataset.panel === 'history') revealActiveRow();
  if (button.dataset.panel === 'plot') {
    buildChart();
    paintAt(step, elapsed);
  }
};

element('speed').onchange = () => {
  clearTimeout(reducedTimer);
  reducedTimer = 0;
  if (playing && isInstantMode()) {
    scheduleReducedStep();
  }
};

element('mode').onchange = () => {
  const instant = isInstantMode();
  document.documentElement.dataset.motion = instant ? 'instant' : 'normal';
  const wasPlaying = playing;
  if (wasPlaying) stopPlayback();
  const count = run ? run.result.steps.length : 0;
  const oldTotal = buildStepTimeline(step || 1, count, lastModeScale).total;
  const newScale = currentModeScale();
  const newTotal = buildStepTimeline(step || 1, count, newScale).total;
  elapsed = instant ? newTotal : (oldTotal > 0 ? (elapsed / oldTotal) * newTotal : 0);
  lastModeScale = newScale;
  paintAt(step, elapsed);
  updateControls();
  if (wasPlaying) startPlayback(false);
};

element('zoom').onclick = () => {
  if (!run) return;
  follow = !follow;
  updateControls();
  startCameraTransition();
};
element('zoom-reset').onclick = () => {
  if (!run || !follow) return;
  follow = false;
  updateControls();
  startCameraTransition();
};

function downloadCsv(filename, lines) {
  const url = URL.createObjectURL(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

element('export-excel').onclick = () => {
  if (!run || formStatus !== 'clean') return;
  if (run.result.method === 'gss') downloadGssExcel(run.result, run.expression);
  else downloadExcel(run.result, run.expression);
};
if (element('export')) element('export').onclick = () => {
  if (!run || formStatus !== 'clean') return;
  if (run.result.method === 'gss') {
    const heading = 'Iteration,a,b,a_{i+1},b_{i+1},f(a_{i+1}),f(b_{i+1}),b-a,Decision,Status';
    const rows = run.result.tableRows.map(r => [r.iteration, r.a, r.b, r.aNext, r.bNext, r.fANext, r.fBNext, r.width, `"${r.decisionLabel}"`, r.status].join(','));
    downloadCsv(`golden-section-${run.result.input.goal}-iterations.csv`, [heading, ...rows]);
    return;
  }
  const tol = run.result.input.tolerance;
  const eps1 = run.result.input.perturbation;
  const heading = 'k,a_k,b_k,p_k,alpha_k,beta_k,f(alpha_k),f(beta_k),updated_width,a_next,b_next,decision,status,is_final,epsilon_1';
  const rows = run.result.steps.map(row => [
    ...stepValues(row),
    row.after.a,
    row.after.b,
    row.decision,
    stepStatus(row, tol),
    row.final,
    row.final ? eps1 : 0,
  ].join(','));
  downloadCsv('fibonacci-search-iterations.csv', [heading, ...rows]);
};

function syncThemeButton() {
  const btn = element('theme');
  if (!btn) return;
  const isDark = document.documentElement.dataset.theme === 'dark';
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
  btn.setAttribute('aria-pressed', String(isDark));
  btn.setAttribute('aria-label', label);
  btn.title = label;
}

element('lab-nav').onclick = () => showView('lab', true);
element('learn-nav').onclick = () => showView('learn', true);
if (element('game-nav')) element('game-nav').onclick = () => showView('game', true);
if (element('race-nav')) element('race-nav').onclick = () => showView('race', true);
if (element('calc-clear-btn')) element('calc-clear-btn').onclick = clearCalculatorSetup;
if (element('learn-view-switch')) {
  element('learn-view-switch').onclick = event => {
    const btn = event.target.closest('button[data-learn-view]');
    if (!btn) return;
    const nextView = btn.dataset.learnView;
    const split = element('learn-stage-split');
    if (split) split.dataset.learnView = nextView;
    for (const b of element('learn-view-switch').querySelectorAll('button[data-learn-view]')) {
      b.setAttribute('aria-pressed', String(b === btn));
    }
  };
}
if (element('show-all-rows')) {
  element('show-all-rows').onclick = () => {
    showAllRows = !showAllRows;
    element('show-all-rows').setAttribute('aria-pressed', String(showAllRows));
    if (run) syncStepUi();
  };
}
if (element('calc-presets')) {
  element('calc-presets').onclick = event => {
    const delBtn = event.target.closest('button[data-del-preset]');
    if (delBtn && typeof deleteSavedCalcPreset === 'function') {
      deleteSavedCalcPreset(Number(delBtn.dataset.delPreset));
      return;
    }
    const savedBtn = event.target.closest('button[data-saved-preset]');
    if (savedBtn && typeof getSavedCalcPresets === 'function') {
      const saved = getSavedCalcPresets(activeMethod);
      const item = saved[Number(savedBtn.dataset.savedPreset)];
      if (item && item.draft) {
        fillFormFromDraft(item.draft);
        calculate();
      }
      return;
    }
    const btn = event.target.closest('button[data-calc-preset]');
    if (!btn) return;
    const list = CALC_PRESETS[activeMethod] || [];
    const preset = list[Number(btn.dataset.calcPreset)];
    if (!preset) return;
    fillFormFromDraft(preset.draft);
    calculate();
  };
}
element('theme').onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  syncThemeButton();
};

syncMethodChrome();
syncThemeButton();

document.addEventListener('keydown', event => {
  if (!element('learn').hidden || !element('game').hidden || (element('race') && !element('race').hidden)) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target?.closest?.('#table-scroll')) return;
  const tag = event.target?.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  if (event.code === 'Space') {
    if (tag === 'BUTTON' || tag === 'A') return;
    event.preventDefault();
    togglePlay();
  } else if (event.code === 'ArrowRight') {
    event.preventDefault();
    stepNext();
  } else if (event.code === 'ArrowLeft') {
    event.preventDefault();
    stepPrevious();
  } else if (event.code === 'Home') {
    event.preventDefault();
    resetSearch();
  }
});

fillFormFromDraft(methodState.fib.draft);
syncStepUi();
paintAt(0, 0);
let resizeRafId = 0;
new ResizeObserver(() => {
  if (resizeRafId) return;
  resizeRafId = requestAnimationFrame(() => {
    resizeRafId = 0;
    if (!element('workspace').hidden) {
      buildChart();
      paintAt(step, elapsed);
    }
  });
}).observe(element('chart-frame'));

