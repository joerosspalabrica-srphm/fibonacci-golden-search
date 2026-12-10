function stepValues(row) {
  return [row.k, row.before.a, row.before.b, row.ratio, row.alpha, row.beta, row.fAlpha, row.fBeta, row.width];
}

function stepStatus(row, tolerance) {
  const stop = row.final || row.width <= tolerance + 4 * Number.EPSILON * tolerance;
  return stop ? 'STOP' : 'CONTINUE';
}

let showAllRows = false;

function populateResultStrip() {
  const approxBar = element('gss-approx-bar');
  if (!approxBar || !run) return;
  const res = run.result;
  const isGss = res.method === 'gss';
  const fin = res.finalInterval;
  const finalW = fin.b - fin.a;
  const mid = isGss ? res.approxOptimum : (fin.a + fin.b) / 2;
  let fMid = isGss ? res.approxValue : NaN;
  if (!isGss) {
    try { fMid = run.evaluate(mid); } catch {}
  }
  const isMax = isGss && res.input.goal === 'max';
  const itersLabel = isGss
    ? `Iter ${res.tableRows.at(-1)?.iteration ?? res.steps.length}`
    : `N = ${res.plan.count}`;

  element('gss-bar-bracket').textContent = `[${format(fin.a, 6)}, ${format(fin.b, 6)}]`;
  element('gss-bar-width').textContent = `${format(finalW, 6)} ≤ ε`;
  if (element('gss-bar-iters')) element('gss-bar-iters').textContent = itersLabel;
  element('gss-bar-opt-label').textContent = isMax ? 'Approx. maximizer x*' : 'Approx. minimizer x*';
  element('gss-bar-opt').textContent = format(mid, 6);
  element('gss-bar-fopt').textContent = Number.isFinite(fMid) ? format(fMid, 6) : '—';
}

function renderHistory() {
  const head = element('history-head');
  const tableScroll = element('table-scroll');
  if (tableScroll) tableScroll.scrollTop = 0;
  if (run.result.method === 'gss') {
    const { tableRows, input } = run.result;
    const tolLabel = format(input.tolerance);
    head.innerHTML = `<tr><th scope="col">Iteration</th><th scope="col">a</th><th scope="col">b</th><th scope="col">a<sub>i+1</sub></th><th scope="col">b<sub>i+1</sub></th><th scope="col">f(a<sub>i+1</sub>)</th><th scope="col">f(b<sub>i+1</sub>)</th><th scope="col">b &minus; a</th><th scope="col">Decision</th><th scope="col">Status</th></tr>`;
    element('rows').innerHTML = tableRows.map(row => {
      const stop = row.status === 'STOP';
      const title = stop
        ? `Width ${format(row.width, 6)} ≤ ε (${tolLabel}) — STOP`
        : `Width ${format(row.width, 6)} > ε (${tolLabel}) — CONTINUE`;
      const decisionHtml = row.decision === 'left' ? 'Keep [a, b<sub>i+1</sub>]' : 'Keep [a<sub>i+1</sub>, b]';
      return `<tr data-step="${row.stepIndex}" data-stop-row="${stop ? '1' : '0'}"><th scope="row"><button type="button" aria-label="Show iteration ${row.iteration}">${row.iteration}</button></th><td>${format(row.a, 6)}</td><td>${format(row.b, 6)}</td><td>${format(row.aNext, 6)}</td><td>${format(row.bNext, 6)}</td><td>${format(row.fANext, 6)}</td><td>${format(row.fBNext, 6)}</td><td>${format(row.width, 6)}</td><td><span class="interval-cell">${decisionHtml}</span></td><td><span class="status-badge ${stop ? 'is-stop' : 'is-continue'}" title="${title}">${row.status}</span></td></tr>`;
    }).join('');
    element('empty').hidden = true;
    populateResultStrip();
    if (typeof syncExportButtons === 'function') syncExportButtons();
    else if (element('export')) element('export').disabled = !tableRows.length;
    return;
  }

  const { steps, input } = run.result;
  const tolLabel = format(input.tolerance);
  head.innerHTML = `<tr><th scope="col">k</th><th scope="col">a<sub>k</sub></th><th scope="col">b<sub>k</sub></th><th scope="col">p<sub>k</sub></th><th scope="col">α<sub>k</sub></th><th scope="col">β<sub>k</sub></th><th scope="col">f(α<sub>k</sub>)</th><th scope="col">f(β<sub>k</sub>)</th><th scope="col">Width</th><th scope="col">Retained interval</th><th scope="col" id="status-col">≤ ε (${tolLabel})</th></tr>`;
  element('rows').innerHTML = steps.map(row => {
    const status = stepStatus(row, input.tolerance);
    const stop = status === 'STOP';
    const title = stop
      ? `Width ${format(row.width)} ≤ ε (${tolLabel}) — stop`
      : `Width ${format(row.width)} > ε (${tolLabel}) — continue`;
    return `<tr data-step="${row.k}"><th scope="row"><button type="button" aria-label="Show iteration ${row.k}">${row.k}</button></th>${stepValues(row).slice(1).map(value => `<td>${format(value)}</td>`).join('')}<td><span class="interval-cell">${interval(row.after)}</span>${row.decision === 'tie' ? '<span class="tie-note">Tie</span>' : ''}</td><td><span class="status-badge ${stop ? 'is-stop' : 'is-continue'}" title="${title}">${status}</span></td></tr>`;
  }).join('');
  element('empty').hidden = steps.length > 0;
  populateResultStrip();
  if (typeof syncExportButtons === 'function') syncExportButtons();
  else if (element('export')) element('export').disabled = !steps.length;
}

function revealActiveRow() {
  const table = element('table-scroll');
  const activeRows = element('rows').querySelectorAll('.active-row');
  const row = activeRows[activeRows.length - 1];
  if (!table.clientHeight || !row) return;
  const rowBox = row.getBoundingClientRect();
  const tableBox = table.getBoundingClientRect();
  const header = table.querySelector('thead').getBoundingClientRect().height;
  if (rowBox.bottom > tableBox.bottom) table.scrollTop += rowBox.bottom - tableBox.bottom + 4;
  else if (rowBox.top < tableBox.top + header) table.scrollTop += rowBox.top - tableBox.top - header - 4;
}

function syncStepUi() {
  if (!run) {
    const timeline = element('timeline');
    if (timeline) {
      timeline.max = 1;
      timeline.value = 0;
      timeline.disabled = true;
      timeline.setAttribute('aria-valuetext', 'Awaiting input');
      timeline.style.background = 'linear-gradient(to right, var(--accent) 0%, var(--track) 0)';
    }
    if (element('progress')) element('progress').textContent = '0 / 0';
    if (element('plot-step')) element('plot-step').textContent = 'Awaiting input';
    if (element('inspector')) {
      element('inspector').innerHTML = `<div class="decision-card"><span class="decision-badge">Set-up</span><p class="decision-text">Enter <em>f(x)</em>, bounds <em>[a₀, b₀]</em>, and tolerance <em>ε</em> — or click a Quick Preset — then press <strong>Calculate</strong>.</p></div>`;
    }
    if (element('rows')) element('rows').innerHTML = '';
    const approxBar = element('gss-approx-bar');
    if (approxBar) approxBar.hidden = true;
    const emptyEl = element('empty');
    if (emptyEl) {
      emptyEl.textContent = 'Enter inputs and click Calculate to reveal iterations one at a time.';
      emptyEl.hidden = false;
    }
    updateControls();
    if (typeof syncExportButtons === 'function') syncExportButtons();
    return;
  }
  const { result } = run;
  const isGss = result.method === 'gss';
  const count = result.steps.length;
  const current = step > 0 ? result.steps[step - 1] : undefined;
  const before = current?.before ?? result.input;
  const after = current?.after ?? result.input;

  const timeline = element('timeline');
  timeline.max = count || 1;
  timeline.value = step;
  timeline.disabled = !count;
  timeline.setAttribute('aria-valuetext', step ? (isGss ? `Iteration ${step - 1} of ${count - 1}` : `Iteration ${step} of ${count}`) : 'Initial interval');
  timeline.style.background = `linear-gradient(to right, var(--accent) ${count ? (step / count) * 100 : 0}%, var(--track) 0)`;

  element('progress').textContent = `${step} / ${count}`;
  element('plot-step').textContent = step
    ? (isGss ? `Iteration ${step - 1} (${step}/${count})` : `Iteration ${step} of ${count}`)
    : 'Initial interval';

  element('chart').setAttribute('aria-label', `Objective plot. Current interval ${interval(before)}. Retained interval ${interval(after)}.`);
  element('inspector').innerHTML = inspect(current, result);
  cacheInspectorDom();
  enteredRow = 0;

  const approxBar = element('gss-approx-bar');
  if (approxBar) {
    const stepDone = count === 0 || (step >= count && elapsed >= getTimeline(step).total - 1);
    approxBar.hidden = !(showAllRows || stepDone);
  }

  let visibleRows = 0;
  for (const row of element('rows').children) {
    const rowStep = Number(row.dataset.step);
    const isStopRow = row.dataset.stopRow === '1';
    const isFuture = showAllRows ? false : (isStopRow ? step < count : rowStep > step);
    const active = isStopRow ? step === count : rowStep === step;
    row.hidden = isFuture;
    if (!isFuture) visibleRows++;
    row.classList.toggle('active-row', active);
    row.classList.toggle('future', isFuture);
    row.classList.remove('row-enter');
    if (active) row.setAttribute('aria-current', 'step');
    else row.removeAttribute('aria-current');
  }

  const emptyEl = element('empty');
  if (emptyEl) {
    if (count === 0) {
      emptyEl.textContent = 'The starting interval already meets the tolerance.';
      emptyEl.hidden = visibleRows > 0;
    } else if (visibleRows === 0) {
      emptyEl.textContent = 'Press Play or Next to reveal iterations one at a time.';
      emptyEl.hidden = false;
    } else {
      emptyEl.hidden = true;
    }
  }
  revealActiveRow();
  updateControls();
}

