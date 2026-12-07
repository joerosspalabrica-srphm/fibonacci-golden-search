/* ============================================================
   Head-to-Head Race Mode — Prof. Gemino (Fib) vs. Prof. Ferrariz (GSS)
   Synchronized side-by-side solver comparison on the exact same f(x)
   ============================================================ */

const RACE_PRESETS = [
  { label: 'Lecture Quartic', fx: 'x^4 - 14x^3 + 60x^2 - 70x', a: '0', b: '2', tol: '0.2', eps1: '0.05' },
  { label: 'Quadratic Valley', fx: '3x^2 - 6x + 5', a: '0.5', b: '2', tol: '0.1', eps1: '0.02' },
  { label: 'Trig Bowl', fx: 'x^2 + 4cos(x)', a: '1', b: '3', tol: '0.1', eps1: '0.02' },
];

const raceState = {
  fibRun: null,
  gssRun: null,
  step: 0,
  maxSteps: 0,
  playing: false,
  timer: 0,
};

function stopRacePlayback() {
  clearInterval(raceState.timer);
  raceState.timer = 0;
  raceState.playing = false;
  const playBtn = element('race-play-btn');
  if (playBtn) playBtn.textContent = '▶ Play Race';
}

function renderRacePresets() {
  const box = element('race-presets');
  if (!box) return;
  box.innerHTML = `<span class="field-hint" style="margin-right:2px">Quick race:</span>` +
    RACE_PRESETS.map((p, idx) => `<button type="button" class="calc-preset-chip" data-race-preset="${idx}">${p.label}</button>`).join('');
}

function drawRacePlot(svgId, runObj, curStepIdx, accentColor, isGss) {
  const svg = element(svgId);
  if (!svg) return;
  const W = 540, H = 230, left = 48, right = 522, top = 22, bottom = 198;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  if (!runObj) {
    svg.innerHTML = `
      <rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" fill="var(--soft)" stroke="var(--panel-line)" stroke-dasharray="5 4"/>
      <text x="${(left + right) / 2}" y="${(top + bottom) / 2}" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--muted)">Enter f(x) above or pick a Quick Race preset</text>
    `;
    return;
  }

  const res = runObj.result;
  const fullA = res.input.a;
  const fullB = res.input.b;
  const totalSteps = res.steps.length;
  const clampedStep = Math.min(curStepIdx, totalSteps);
  const activeStepObj = clampedStep > 0 ? res.steps[clampedStep - 1] : null;
  const curBracket = activeStepObj ? activeStepObj.after : { a: fullA, b: fullB };

  const samples = [];
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i <= 110; i++) {
    const x = fullA + (fullB - fullA) * (i / 110);
    const y = runObj.evaluate(x);
    if (Number.isFinite(y)) {
      samples.push([x, y]);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const spanY = maxY - minY || 1;
  const y0 = minY - spanY * 0.16;
  const y1 = maxY + spanY * 0.16;
  const toX = x => left + ((x - fullA) / Math.max(1e-12, fullB - fullA)) * (right - left);
  const toY = y => bottom - ((y - y0) / Math.max(1e-12, y1 - y0)) * (bottom - top);

  const curveD = samples.map((p, i) => `${i === 0 ? 'M' : 'L'}${toX(p[0]).toFixed(1)} ${toY(p[1]).toFixed(1)}`).join(' ');
  const xKeepA = toX(curBracket.a);
  const xKeepB = toX(curBracket.b);

  let trialsSvg = '';
  if (activeStepObj) {
    const x1 = toX(activeStepObj.alpha);
    const y1p = toY(activeStepObj.fAlpha);
    const x2 = toX(activeStepObj.beta);
    const y2p = toY(activeStepObj.fBeta);
    trialsSvg = `
      <line x1="${x1}" y1="${y1p}" x2="${x1}" y2="${bottom}" stroke="${accentColor}" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.7"/>
      <line x1="${x2}" y1="${y2p}" x2="${x2}" y2="${bottom}" stroke="var(--beta)" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.7"/>
      <circle cx="${x1}" cy="${y1p}" r="4.5" fill="${accentColor}" stroke="var(--surface)" stroke-width="1.6"/>
      <circle cx="${x2}" cy="${y2p}" r="4.5" fill="var(--beta)" stroke="var(--surface)" stroke-width="1.6"/>
    `;
  }

  const finished = clampedStep >= totalSteps && totalSteps > 0;
  let finishStar = '';
  if (finished) {
    const mid = curBracket.a + (curBracket.b - curBracket.a) / 2;
    const midY = runObj.evaluate(mid);
    if (Number.isFinite(midY)) {
      finishStar = `<circle cx="${toX(mid)}" cy="${toY(midY)}" r="7" fill="var(--keep)" stroke="var(--surface)" stroke-width="2"/>`;
    }
  }

  svg.innerHTML = `
    <rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" fill="var(--soft)"/>
    <rect x="${left}" y="${top}" width="${Math.max(0, xKeepA - left)}" height="${bottom - top}" fill="var(--discard-fill)" opacity="0.8"/>
    <rect x="${xKeepB}" y="${top}" width="${Math.max(0, right - xKeepB)}" height="${bottom - top}" fill="var(--discard-fill)" opacity="0.8"/>
    <rect x="${xKeepA}" y="${top}" width="${Math.max(2, xKeepB - xKeepA)}" height="${bottom - top}" fill="var(--keep-fill)"/>
    <line x1="${xKeepA}" y1="${top}" x2="${xKeepA}" y2="${bottom}" stroke="${accentColor}" stroke-width="1.6"/>
    <line x1="${xKeepB}" y1="${top}" x2="${xKeepB}" y2="${bottom}" stroke="${accentColor}" stroke-width="1.6"/>
    <path d="${curveD}" fill="none" stroke="${accentColor}" stroke-width="2.6" stroke-linecap="round"/>
    ${trialsSvg}
    ${finishStar}
    <line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="var(--panel-line)" stroke-width="1.3"/>
    <line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="var(--panel-line)" stroke-width="1.3"/>
    <text x="${left}" y="${bottom + 15}" font-size="10.5" fill="var(--muted)">${format(fullA, 3)}</text>
    <text x="${right}" y="${bottom + 15}" text-anchor="end" font-size="10.5" fill="var(--muted)">${format(fullB, 3)}</text>
    <text x="${(xKeepA + xKeepB) / 2}" y="${top + 14}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${accentColor}">[${format(curBracket.a, 3)}, ${format(curBracket.b, 3)}]</text>
  `;
}

function renderRaceFrame() {
  const { fibRun, gssRun, step: k, maxSteps } = raceState;

  if (!fibRun || !gssRun) {
    if (element('race-fib-avatar')) element('race-fib-avatar').innerHTML = renderGameCharacterSvg('fib', 'idle');
    if (element('race-gss-avatar')) element('race-gss-avatar').innerHTML = renderGameCharacterSvg('gss', 'idle');
    drawRacePlot('race-fib-svg', null, 0, '#2563eb', false);
    drawRacePlot('race-gss-svg', null, 0, '#d97706', true);
    element('race-fib-step').textContent = '0 / 0';
    element('race-gss-step').textContent = '0 / 0';
    element('race-fib-width').textContent = '—';
    element('race-gss-width').textContent = '—';
    element('race-fib-evals').textContent = '0';
    element('race-gss-evals').textContent = '0';
    element('race-fib-bar').style.width = '100%';
    element('race-gss-bar').style.width = '100%';
    element('race-fib-status').textContent = 'STANDBY';
    element('race-fib-status').classList.remove('is-done');
    element('race-gss-status').textContent = 'STANDBY';
    element('race-gss-status').classList.remove('is-done');
    element('race-verdict').hidden = true;
    element('race-play-btn').disabled = true;
    element('race-step-btn').disabled = true;
    element('race-reset-btn').disabled = true;
    element('race-step-badge').textContent = 'READY · ENTER f(x) OR PICK A PRESET';
    return;
  }

  const fibTotal = fibRun.result.steps.length;
  const gssTotal = gssRun.result.steps.length;
  const fibStep = Math.min(k, fibTotal);
  const gssStep = Math.min(k, gssTotal);
  const fullW = Math.max(1e-12, fibRun.result.input.b - fibRun.result.input.a);

  const fibW = fibStep > 0 ? fibRun.result.steps[fibStep - 1].width : fullW;
  const gssW = gssStep > 0 ? gssRun.result.steps[gssStep - 1].width : fullW;
  const fibDone = fibStep >= fibTotal;
  const gssDone = gssStep >= gssTotal;

  // Function evaluations: 0 at start, 2 on step 1, +1 per subsequent step (reusing 1 point!)
  const fibEvals = fibStep === 0 ? 0 : fibStep + 1;
  const gssEvals = gssStep === 0 ? 0 : gssStep + 1;

  element('race-fib-step').textContent = `${fibStep} / ${fibTotal}`;
  element('race-gss-step').textContent = `${gssStep} / ${gssTotal}`;
  element('race-fib-width').textContent = format(fibW, 5);
  element('race-gss-width').textContent = format(gssW, 5);
  element('race-fib-evals').textContent = `${fibEvals} evals`;
  element('race-gss-evals').textContent = `${gssEvals} evals`;

  element('race-fib-bar').style.width = `${Math.max(4, Math.min(100, (fibW / fullW) * 100)).toFixed(1)}%`;
  element('race-gss-bar').style.width = `${Math.max(4, Math.min(100, (gssW / fullW) * 100)).toFixed(1)}%`;

  element('race-fib-status').textContent = fibDone ? '★ CONVERGED' : `STEP ${fibStep}`;
  element('race-fib-status').classList.toggle('is-done', fibDone);
  element('race-gss-status').textContent = gssDone ? '★ CONVERGED' : `STEP ${gssStep}`;
  element('race-gss-status').classList.toggle('is-done', gssDone);

  element('race-fib-avatar').innerHTML = renderGameCharacterSvg('fib', fibDone ? 'victory' : fibW <= gssW ? 'excited' : 'thinking');
  element('race-gss-avatar').innerHTML = renderGameCharacterSvg('gss', gssDone ? 'victory' : gssW < fibW ? 'excited' : 'thinking');

  drawRacePlot('race-fib-svg', fibRun, fibStep, '#2563eb', false);
  drawRacePlot('race-gss-svg', gssRun, gssStep, '#d97706', true);

  element('race-step-badge').textContent = `RACE STEP ${k} / ${maxSteps}`;
  element('race-play-btn').disabled = false;
  element('race-step-btn').disabled = k >= maxSteps;
  element('race-reset-btn').disabled = k === 0;
  element('race-pill').textContent = `Race · Step ${k}/${maxSteps}`;

  if (k >= maxSteps && maxSteps > 0) {
    const verdict = element('race-verdict');
    verdict.hidden = false;
    let headline = 'Photo Finish — Tie on Steps!';
    if (fibTotal < gssTotal) headline = `Prof. Gemino (Fibonacci) Finished First in ${fibTotal} Steps!`;
    else if (gssTotal < fibTotal) headline = `Prof. Ferrariz (Golden Section) Finished First in ${gssTotal} Steps!`;
    element('race-verdict-title').textContent = headline;
    element('race-verdict-detail').textContent =
      `Fibonacci: ${fibTotal} steps (${fibTotal + 1} evals, final width ${format(fibW, 5)}) vs. Golden Section: ${gssTotal} steps (${gssTotal + 1} evals, final width ${format(gssW, 5)}).`;
  } else {
    element('race-verdict').hidden = true;
  }
}

function startRaceFromForm() {
  stopRacePlayback();
  const errEl = element('race-error');
  const fx = element('race-fx').value.trim();
  const a = element('race-a').value.trim();
  const b = element('race-b').value.trim();
  const tol = element('race-tol').value.trim();
  const eps1 = element('race-eps1').value.trim() || '0.05';

  try {
    const fibRun = runSearch({ expression: fx, a, b, tolerance: tol, perturbation: eps1 });
    const gssRun = runGssSearch({ expression: fx, a, b, tolerance: tol, goal: 'min' });
    errEl.hidden = true;
    raceState.fibRun = fibRun;
    raceState.gssRun = gssRun;
    raceState.step = 0;
    raceState.maxSteps = Math.max(fibRun.result.steps.length, gssRun.result.steps.length);
    element('race-fib-sub').textContent = `Planned N = ${fibRun.result.plan.count} (F${toSubscript(fibRun.result.plan.count + 1)} = ${fibRun.result.plan.fib[fibRun.result.plan.count + 1]})`;
    element('race-gss-sub').textContent = `p ≈ 0.382 · ${gssRun.result.steps.length} shrinks to reach ε`;
    renderRaceFrame();
    toggleRacePlay();
  } catch (err) {
    errEl.textContent = err instanceof Error ? err.message : 'Check your race inputs.';
    errEl.hidden = false;
    GameAudio.sfx.wrong();
  }
}

function stepRaceOnce() {
  if (!raceState.fibRun || raceState.step >= raceState.maxSteps) {
    stopRacePlayback();
    return;
  }
  raceState.step++;
  GameAudio.sfx.fibTick(raceState.step);
  renderRaceFrame();
  if (raceState.step >= raceState.maxSteps) {
    stopRacePlayback();
    GameAudio.sfx.victory();
  }
}

function toggleRacePlay() {
  if (!raceState.fibRun) return;
  if (raceState.playing) {
    stopRacePlayback();
    return;
  }
  if (raceState.step >= raceState.maxSteps) {
    raceState.step = 0;
    renderRaceFrame();
  }
  raceState.playing = true;
  element('race-play-btn').textContent = '⏸ Pause Race';
  raceState.timer = setInterval(stepRaceOnce, isInstantMode() ? 180 : 680);
}

function clearRaceSetup() {
  stopRacePlayback();
  for (const id of ['race-fx', 'race-a', 'race-b', 'race-tol', 'race-eps1']) {
    const inp = element(id);
    if (inp) inp.value = '';
  }
  element('race-error').hidden = true;
  raceState.fibRun = null;
  raceState.gssRun = null;
  raceState.step = 0;
  raceState.maxSteps = 0;
  renderRaceFrame();
}

function openRaceView() {
  renderRacePresets();
  renderRaceFrame();
  element('race-pill').textContent = raceState.fibRun
    ? `Race · Step ${raceState.step}/${raceState.maxSteps}`
    : 'Race · Gemino vs. Ferrariz';
}

function closeRaceView() {
  stopRacePlayback();
}

// Wire Race events
if (element('race-form')) {
  element('race-form').addEventListener('submit', event => {
    event.preventDefault();
    startRaceFromForm();
  });
}
if (element('race-presets')) {
  element('race-presets').onclick = event => {
    const btn = event.target.closest('button[data-race-preset]');
    if (!btn) return;
    const p = RACE_PRESETS[Number(btn.dataset.racePreset)];
    if (!p) return;
    element('race-fx').value = p.fx;
    element('race-a').value = p.a;
    element('race-b').value = p.b;
    element('race-tol').value = p.tol;
    element('race-eps1').value = p.eps1;
    startRaceFromForm();
  };
}
if (element('race-play-btn')) element('race-play-btn').onclick = toggleRacePlay;
if (element('race-step-btn')) element('race-step-btn').onclick = () => { stopRacePlayback(); stepRaceOnce(); };
if (element('race-reset-btn')) element('race-reset-btn').onclick = () => { stopRacePlayback(); raceState.step = 0; renderRaceFrame(); };
if (element('race-replay-btn')) element('race-replay-btn').onclick = () => { stopRacePlayback(); raceState.step = 0; renderRaceFrame(); toggleRacePlay(); };
if (element('race-clear-btn')) element('race-clear-btn').onclick = clearRaceSetup;
