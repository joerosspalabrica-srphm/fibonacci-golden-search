const GSS_LEARN_STEPS = [
  { short: '1. Interval & Shrinkage', pill: 'Setup & Shrinkage', stage: 'STEP 1: CONSTANT RATIO <span class="math-sym">p</span> &amp; BRACKET SHRINKAGE', side: 'Formula & controls' },
  { short: '2. Derive Golden Ratio', pill: 'Deriving p', stage: 'STEP 2: DERIVING <span class="math-sym">p = (3 &minus; &radic;5)/2</span> FROM POINT REUSE', side: 'Interactive proof' },
  { short: '3. Compare & Predict', pill: 'Compare & Reuse', stage: 'STEP 3: COMPARE <span class="math-sym">f(a<sub>i+1</sub>)</span> VS. <span class="math-sym">f(b<sub>i+1</sub>)</span> &amp; REUSE', side: 'Predict & decide' },
  { short: '4. Converge & Compare', pill: 'Convergence', stage: 'STEP 4: SHRINK TO <span class="math-sym">b &minus; a &le; ε</span> &amp; GSS VS. FIBONACCI', side: 'Convergence summary' },
  { short: '5. Formula Reference', pill: 'Formula Reference', stage: 'STEP 5: GOLDEN SECTION SEARCH FORMULA REFERENCE', side: 'Quick summary' },
];

const gssLearnState = {
  step: 0,
  sourceMode: 'lecture', // 'lecture' | 'calc'
  expression: GSS_DEFAULT_DRAFT.expression,
  a: Number(GSS_DEFAULT_DRAFT.a),
  b: Number(GSS_DEFAULT_DRAFT.b),
  tolerance: Number(GSS_DEFAULT_DRAFT.tolerance),
  goal: 'min',
  testP: GOLDEN_P, // Step 2 interactive ratio tester!
  evalFn: null,
  result: null,
  progress: 1,
  playing: false,
  replayAll: false,
  rafId: 0,
  holdTimer: 0,
  startTime: 0,
  duration: 7000,
  chainIdx: 0,
  quizChoice: null, // 'left' | 'right' | 'reveal' | null
  nonUnimodal: false,
};

function computeGssLearnModel() {
  try {
    gssLearnState.evalFn = compileObjective(gssLearnState.expression).evaluate;
  } catch {
    gssLearnState.expression = GSS_DEFAULT_DRAFT.expression;
    gssLearnState.sourceMode = 'lecture';
    gssLearnState.evalFn = compileObjective(gssLearnState.expression).evaluate;
    updateGssLearnSourceBox();
  }
  if (gssLearnState.b <= gssLearnState.a) {
    gssLearnState.b = Number((gssLearnState.a + 0.5).toFixed(2));
  }
  try {
    gssLearnState.result = goldenSectionSearch(
      {
        a: gssLearnState.a,
        b: gssLearnState.b,
        tolerance: gssLearnState.tolerance,
        goal: gssLearnState.goal,
      },
      gssLearnState.evalFn,
    );
  } catch {
    gssLearnState.expression = GSS_DEFAULT_DRAFT.expression;
    gssLearnState.sourceMode = 'lecture';
    gssLearnState.a = Number(GSS_DEFAULT_DRAFT.a);
    gssLearnState.b = Number(GSS_DEFAULT_DRAFT.b);
    gssLearnState.tolerance = Number(GSS_DEFAULT_DRAFT.tolerance);
    gssLearnState.evalFn = compileObjective(gssLearnState.expression).evaluate;
    gssLearnState.result = goldenSectionSearch(
      {
        a: gssLearnState.a,
        b: gssLearnState.b,
        tolerance: gssLearnState.tolerance,
        goal: gssLearnState.goal,
      },
      gssLearnState.evalFn,
    );
    updateGssLearnSourceBox();
  }
  const maxIdx = Math.max(0, gssLearnState.result.steps.length - 1);
  if (gssLearnState.chainIdx > maxIdx) gssLearnState.chainIdx = 0;
}

function stopGssLearnAnimation() {
  cancelAnimationFrame(gssLearnState.rafId);
  clearTimeout(gssLearnState.holdTimer);
  gssLearnState.rafId = 0;
  gssLearnState.holdTimer = 0;
  gssLearnState.playing = false;
  gssLearnState.replayAll = false;
  updateGssLearnPlayButtons();
}

function updateGssLearnPlayButtons() {
  if (activeMethod !== 'gss') return;
  const playBtn = element('learn-play');
  const replayAllBtn = element('learn-replay-all');
  if (!playBtn) return;
  const isSheet = gssLearnState.step === 4;
  playBtn.hidden = isSheet;
  if (replayAllBtn) replayAllBtn.hidden = isSheet;
  if (isSheet) return;
  const active = gssLearnState.playing || gssLearnState.replayAll;
  playBtn.textContent = active
    ? '⏸ Pause'
    : (gssLearnState.progress > 0.01 && gssLearnState.progress < 0.999 ? '▶ Resume' : '↻ Replay Step');
}

function gssLearnStepDuration(idx) {
  return [6800, 7600, 7400, 6800, 1][idx] || 7000;
}

function startGssLearnStepAnimation(fromStart = true) {
  cancelAnimationFrame(gssLearnState.rafId);
  clearTimeout(gssLearnState.holdTimer);
  gssLearnState.rafId = 0;
  gssLearnState.holdTimer = 0;
  if (gssLearnState.step === 4) {
    gssLearnState.progress = 1;
    gssLearnState.playing = false;
    paintGssLearnFrame();
    updateGssLearnPlayButtons();
    return;
  }
  if (isInstantMode()) {
    gssLearnState.progress = 1;
    gssLearnState.playing = false;
    paintGssLearnFrame();
    updateGssLearnPlayButtons();
    if (gssLearnState.replayAll && gssLearnState.step < 3) {
      gssLearnState.holdTimer = setTimeout(() => {
        if (!gssLearnState.replayAll) return;
        gssLearnState.step++;
        if (gssLearnState.step === 2) gssLearnState.quizChoice = 'reveal';
        renderGssLearnStep(true, true);
      }, 900);
    } else {
      gssLearnState.replayAll = false;
      updateGssLearnPlayButtons();
    }
    return;
  }
  if (fromStart) gssLearnState.progress = 0;
  gssLearnState.playing = true;
  gssLearnState.duration = gssLearnStepDuration(gssLearnState.step) / learnSpeedScale();
  gssLearnState.startTime = performance.now() - gssLearnState.progress * gssLearnState.duration;
  updateGssLearnPlayButtons();

  const frame = now => {
    if (!gssLearnState.playing) return;
    const p = clamp01((now - gssLearnState.startTime) / gssLearnState.duration);
    gssLearnState.progress = p;
    paintGssLearnFrame();
    if (p < 1) {
      gssLearnState.rafId = requestAnimationFrame(frame);
    } else {
      gssLearnState.playing = false;
      if (gssLearnState.replayAll && gssLearnState.step < 3) {
        gssLearnState.holdTimer = setTimeout(() => {
          if (!gssLearnState.replayAll) return;
          gssLearnState.step++;
          if (gssLearnState.step === 2) gssLearnState.quizChoice = 'reveal';
          renderGssLearnStep(true, true);
        }, 700);
      } else {
        gssLearnState.replayAll = false;
        updateGssLearnPlayButtons();
      }
    }
  };
  gssLearnState.rafId = requestAnimationFrame(frame);
}

function toggleGssLearnPlay() {
  if (gssLearnState.playing || gssLearnState.replayAll) {
    stopGssLearnAnimation();
  } else {
    gssLearnState.replayAll = false;
    if (gssLearnState.step === 2 && !gssLearnState.nonUnimodal && !gssLearnState.quizChoice) {
      gssLearnState.quizChoice = 'reveal';
      renderGssLearnRightPanel();
    }
    startGssLearnStepAnimation(gssLearnState.progress >= 0.999);
  }
}

function startGssLearnReplayAll() {
  stopGssLearnAnimation();
  gssLearnState.step = 0;
  gssLearnState.nonUnimodal = false;
  gssLearnState.testP = GOLDEN_P;
  gssLearnState.quizChoice = 'reveal';
  gssLearnState.replayAll = true;
  renderGssLearnStep(true, true);
}

function updateGssLearnSourceBox() {
  const eqEl = element('learn-source-eq');
  if (eqEl) eqEl.innerHTML = formatEquationHtml(gssLearnState.expression);
  const lecBtn = element('learn-use-lecture');
  const calcBtn = element('learn-use-calc');
  if (lecBtn) lecBtn.setAttribute('aria-pressed', String(gssLearnState.sourceMode === 'lecture'));
  if (calcBtn) calcBtn.setAttribute('aria-pressed', String(gssLearnState.sourceMode === 'calc'));
}

function renderGssLearnStepper() {
  const list = element('learn-stepper');
  const hadFocus = captureLearnFocus(list);
  list.innerHTML = GSS_LEARN_STEPS.map((s, i) => {
    const done = i < gssLearnState.step;
    const active = i === gssLearnState.step;
    const icon = done ? '✓' : (active ? '●' : '○');
    return `<li><button type="button" class="stepper-btn${active ? ' is-active' : ''}${done ? ' is-done' : ''}" data-learn-step="${i}"${active ? ' aria-current="step"' : ''}><span class="stepper-mark" aria-hidden="true">${icon}</span><span>${s.short}</span></button></li>`;
  }).join('');
  restoreLearnFocus(list, `button[data-learn-step="${gssLearnState.step}"]`, hadFocus);
}

function renderGssLearnRightPanel() {
  const { result, a, b, tolerance, goal, step: idx } = gssLearnState;
  const body = element('learn-side-body');
  const isMax = goal === 'max';
  const optWord = isMax ? 'maximizer' : 'minimizer';
  const stopIter = result.tableRows.at(-1)?.iteration ?? 0;

  if (idx === 0) {
    const abRange = learnIntervalRange(a, b, -4, 4);
    const tolRange = learnRangeBounds(tolerance, 0.02, 0.6, 0.01, 1e-6);
    const fmtVal = v => format(v, Math.abs(v) > 0 && Math.abs(v) < 0.01 ? 6 : 2);
    body.innerHTML = `
      <div class="learn-control-group">
        <div class="learn-control-head"><span>Optimization goal</span></div>
        <div class="learn-k-btns" id="gss-learn-goal-btns" role="group" aria-label="Optimization goal">
          <button class="k-pill${goal === 'min' ? ' is-active' : ''}" type="button" data-gss-goal="min" aria-pressed="${goal === 'min'}">Minimize</button>
          <button class="k-pill${goal === 'max' ? ' is-active' : ''}" type="button" data-gss-goal="max" aria-pressed="${goal === 'max'}">Maximize</button>
        </div>
      </div>
      <div class="learn-control-group">
        <div class="learn-control-head"><span>Interval [a<sub>0</sub>, b<sub>0</sub>]</span><strong id="gss-width-out">width = ${fmtVal(b - a)}</strong></div>
        <div class="learn-dual-inputs">
          <label><span>a<sub>0</sub> = <strong id="gss-a-out">${fmtVal(a)}</strong></span><input id="gss-a" type="range" min="${abRange.min}" max="${abRange.max}" step="${abRange.step}" value="${a}"></label>
          <label><span>b<sub>0</sub> = <strong id="gss-b-out">${fmtVal(b)}</strong></span><input id="gss-b" type="range" min="${abRange.min}" max="${abRange.max}" step="${abRange.step}" value="${b}"></label>
        </div>
      </div>
      <div class="learn-control-group">
        <div class="learn-control-head"><label for="gss-tol">Tolerance &epsilon;</label><strong id="gss-tol-out">${fmtVal(tolerance)}</strong></div>
        <input id="gss-tol" type="range" min="${tolRange.min}" max="${tolRange.max}" step="${tolRange.step}" value="${tolerance}">
      </div>
      <p class="form-error" id="gss-s1-warn" role="alert" hidden></p>
      <div class="gss-compare-grid">
        <div class="gss-compare-card">
          <strong>Bisection Method</strong>
          Shrinks by <b>50%</b> each step, <em>but requires computing the derivative f&prime;(x)</em>.
        </div>
        <div class="gss-compare-card is-highlight">
          <strong>Golden Section</strong>
          Shrinks by <b>38.2%</b> each step and is completely <b>derivative-free!</b>
        </div>
      </div>`;

    const aEl = element('gss-a');
    const bEl = element('gss-b');
    const tolEl = element('gss-tol');
    const warnEl = element('gss-s1-warn');
    const syncReadouts = () => {
      element('gss-a-out').textContent = fmtVal(gssLearnState.a);
      element('gss-b-out').textContent = fmtVal(gssLearnState.b);
      element('gss-width-out').textContent = `width = ${fmtVal(gssLearnState.b - gssLearnState.a)}`;
      element('gss-tol-out').textContent = fmtVal(gssLearnState.tolerance);
    };
    const onInput = source => {
      stopGssLearnAnimation();
      let na = gssLearnState.a;
      let nb = gssLearnState.b;
      let ntol = gssLearnState.tolerance;
      if (source === 'a') na = Number(aEl.value);
      else if (source === 'b') nb = Number(bEl.value);
      else if (source === 'tol') ntol = Number(tolEl.value);

      if (source === 'a' || source === 'b') {
        const minGap = Math.min(0.2, Math.max(abRange.step, (gssLearnState.b - gssLearnState.a) * 0.25));
        if (nb <= na + minGap) {
          if (source === 'a') { na = Number((nb - minGap).toFixed(6)); aEl.value = String(na); }
          else { nb = Number((na + minGap).toFixed(6)); bEl.value = String(nb); }
        }
      }

      let candidate;
      try {
        candidate = goldenSectionSearch(
          { a: na, b: nb, tolerance: ntol, goal: gssLearnState.goal },
          gssLearnState.evalFn,
        );
      } catch (err) {
        aEl.value = String(gssLearnState.a);
        bEl.value = String(gssLearnState.b);
        tolEl.value = String(gssLearnState.tolerance);
        syncReadouts();
        if (warnEl) {
          warnEl.textContent = err?.message || 'Outside valid function domain — reverted to previous value.';
          warnEl.hidden = false;
        }
        return;
      }

      if (warnEl) { warnEl.hidden = true; warnEl.textContent = ''; }
      gssLearnState.a = na;
      gssLearnState.b = nb;
      gssLearnState.tolerance = ntol;
      gssLearnState.result = candidate;
      gssLearnState.quizChoice = null;
      const maxIdx = Math.max(0, candidate.steps.length - 1);
      if (gssLearnState.chainIdx > maxIdx) gssLearnState.chainIdx = 0;
      syncReadouts();
      gssLearnState.progress = 1;
      paintGssLearnFrame();
    };
    aEl.oninput = () => onInput('a');
    bEl.oninput = () => onInput('b');
    tolEl.oninput = () => onInput('tol');
    element('gss-learn-goal-btns').onclick = ev => {
      const btn = ev.target.closest('button[data-gss-goal]');
      if (!btn) return;
      const hadFocus = captureLearnFocus(body);
      const nextGoal = btn.dataset.gssGoal;
      stopGssLearnAnimation();
      gssLearnState.goal = nextGoal;
      gssLearnState.quizChoice = null;
      renderGssLearnStep(true);
      restoreLearnFocus(body, `[data-gss-goal="${nextGoal}"]`, hadFocus);
    };
    return;
  }

  if (idx === 1) {
    const pTest = gssLearnState.testP;
    const gapErr = Math.abs((1 - 2 * pTest) - pTest * (1 - pTest));
    const isGolden = gapErr < 0.004;
    const is25 = Math.abs(pTest - 0.25) < 0.004;
    const is45 = Math.abs(pTest - 0.45) < 0.004;
    body.innerHTML = `
      <div class="learn-control-group">
        <div class="learn-control-head"><label for="gss-p-slider">Test any ratio p</label><strong id="gss-p-out">${format(pTest, 4)}</strong></div>
        <input id="gss-p-slider" type="range" min="0.20" max="0.48" step="0.002" value="${pTest.toFixed(3)}">
        <div class="learn-k-btns" role="group" aria-label="Preset test ratios">
          <button class="k-pill${is25 ? ' is-active' : ''}" type="button" data-p-snap="0.25" aria-pressed="${is25}">p = 0.25</button>
          <button class="k-pill${isGolden ? ' is-active' : ''}" type="button" data-p-snap="golden" aria-pressed="${isGolden}">Golden p ≈ 0.382</button>
          <button class="k-pill${is45 ? ' is-active' : ''}" type="button" data-p-snap="0.45" aria-pressed="${is45}">p = 0.45</button>
        </div>
      </div>
      <div class="learn-result-box" id="gss-p-check">
        1 &minus; 2p = <strong>${format(1 - 2 * pTest, 4)}</strong> vs. p(1 &minus; p) = <strong>${format(pTest * (1 - pTest), 4)}</strong><br>
        ${isGolden ? '<strong style="color:var(--success)">✓ Exact overlap! a₁ = b₂ (1 eval saved)</strong>' : `<strong style="color:var(--danger)">× Gap mismatch = ${format(gapErr, 4)} (2 evals needed)</strong>`}
      </div>
      <p class="learn-callout-note">
        <strong>Root check:</strong> <code class="nowrap">p<sub>1</sub> &approx; 2.618</code> is rejected (outside <code class="nowrap">(0, &frac12;)</code>); only <code class="nowrap">p<sub>2</sub> &approx; 0.382</code> lies inside the bracket.
      </p>`;

    const slider = element('gss-p-slider');
    const syncP = (val, snapKey) => {
      const hadFocus = captureLearnFocus(body);
      stopGssLearnAnimation();
      gssLearnState.testP = val;
      gssLearnState.progress = 1;
      renderGssLearnRightPanel();
      if (snapKey) restoreLearnFocus(body, `[data-p-snap="${snapKey}"]`, hadFocus);
      paintGssLearnFrame();
    };
    slider.oninput = () => {
      stopGssLearnAnimation();
      let v = Number(slider.value);
      if (Math.abs(v - GOLDEN_P) < 0.005) v = GOLDEN_P;
      gssLearnState.testP = v;
      gssLearnState.progress = 1;
      const err = Math.abs((1 - 2 * v) - v * (1 - v));
      const ok = err < 0.004;
      element('gss-p-out').textContent = format(v, 4);
      element('gss-p-check').innerHTML = `1 &minus; 2p = <strong>${format(1 - 2 * v, 4)}</strong> &nbsp;vs.&nbsp; p(1 &minus; p) = <strong>${format(v * (1 - v), 4)}</strong><br>${ok ? '<strong style="color:var(--success)">✓ Exact overlap! a₁ = b₂ (1 eval saved)</strong>' : `<strong style="color:var(--danger)">× Gap mismatch = ${format(err, 4)} (2 evals needed)</strong>`}`;
      for (const bSnap of body.querySelectorAll('[data-p-snap]')) {
        const key = bSnap.dataset.pSnap;
        const active = key === 'golden' ? ok : Math.abs(v - Number(key)) < 0.004;
        bSnap.classList.toggle('is-active', active);
        bSnap.setAttribute('aria-pressed', String(active));
      }
      paintGssLearnFrame();
    };
    for (const btn of body.querySelectorAll('[data-p-snap]')) {
      btn.onclick = () => {
        const snapKey = btn.dataset.pSnap;
        syncP(snapKey === 'golden' ? GOLDEN_P : Number(snapKey), snapKey);
      };
    }
    return;
  }

  if (idx === 2) {
    const steps = result.steps;
    if (gssLearnState.nonUnimodal) {
      body.innerHTML = `
        <div class="learn-warn-card">
          <strong>⚠ Non-unimodal curve (2 ${isMax ? 'peaks' : 'valleys'}!)</strong>
          <p>Golden Section evaluates <strong>a<sub>1</sub></strong> and <strong>b<sub>1</sub></strong> and sees <code class="nowrap">f(a<sub>1</sub>) ${isMax ? '&lt;' : '&gt;'} f(b<sub>1</sub>)</code>, so it discards the left interval — accidentally throwing away the deeper global ${optWord}!</p>
        </div>
        <div class="learn-callout-note">
          <strong>Key takeaway:</strong> Unimodality (one unique ${isMax ? 'peak' : 'valley'} on <code class="nowrap">[a<sub>0</sub>, b<sub>0</sub>]</code>) guarantees the discarded wing can never hide the true global ${optWord}.
        </div>
        <button class="button primary" id="gss-nonuni-btn" type="button">← Return to unimodal example</button>`;
      element('gss-nonuni-btn').onclick = () => {
        const hadFocus = captureLearnFocus(body);
        stopGssLearnAnimation();
        gssLearnState.nonUnimodal = false;
        gssLearnState.quizChoice = null;
        renderGssLearnRightPanel();
        restoreLearnFocus(body, '#gss-nonuni-btn', hadFocus);
        startGssLearnStepAnimation(true);
      };
      return;
    }

    if (!steps.length) {
      body.innerHTML = `<div class="learn-callout-note">Starting width ${format(b - a)} already satisfies width &le; &epsilon; (${format(tolerance)}). Decrease &epsilon; in Step 1 to compare points.</div>`;
      return;
    }

    const cur = steps[gssLearnState.chainIdx] || steps[0];
    const next = steps[gssLearnState.chainIdx + 1];
    const sub = cur.iteration + 1;
    const reuseOut = reusedPoint(cur, next);
    const keepLeft = cur.decision === 'left';
    const correctSide = keepLeft ? 'left' : 'right';
    const cmpSym = cur.fAlpha < cur.fBeta ? '&lt;' : cur.fAlpha > cur.fBeta ? '&gt;' : '=';
    const answered = gssLearnState.quizChoice !== null;
    const quizCorrect = gssLearnState.quizChoice === correctSide;
    const pills = steps.slice(0, 6).map((st, i) => `
      <button class="k-pill${i === gssLearnState.chainIdx ? ' is-active' : ''}" type="button" data-chain="${i}" aria-pressed="${i === gssLearnState.chainIdx}">Iter ${st.iteration}</button>
    `).join('');

    let feedbackHtml = '';
    if (gssLearnState.quizChoice === 'reveal') {
      feedbackHtml = `<div class="quiz-feedback is-ok" role="status" aria-live="polite">f(a<sub>${sub}</sub>) ${cmpSym} f(b<sub>${sub}</sub>) &rarr; Keep <strong>${keepLeft ? `[a, b<sub>${sub}</sub>]` : `[a<sub>${sub}</sub>, b]`}</strong> = ${interval(cur.after)}.</div>`;
    } else if (answered) {
      feedbackHtml = quizCorrect
        ? `<div class="quiz-feedback is-ok" role="status" aria-live="polite">✓ Correct! For ${isMax ? 'maximization' : 'minimization'}, keep <strong>${keepLeft ? `[a, b<sub>${sub}</sub>]` : `[a<sub>${sub}</sub>, b]`}</strong> = ${interval(cur.after)}.</div>`
        : `<div class="quiz-feedback is-wrong" role="status" aria-live="polite">× Not quite — for ${isMax ? 'maximization' : 'minimization'}, we keep the side with the <strong>${isMax ? 'higher' : 'lower'}</strong> f(x), which is ${keepLeft ? `[a, b<sub>${sub}</sub>]` : `[a<sub>${sub}</sub>, b]`}.</div>`;
    }

    body.innerHTML = `
      <div class="learn-k-strip">
        <span>Pick iteration (${isMax ? 'Maximize' : 'Minimize'}):</span>
        <div class="learn-k-btns" id="gss-chain-pills" role="group" aria-label="Select iteration">${pills}</div>
      </div>
      <div class="learn-eval-grid">
        <div class="learn-eval-card${answered && keepLeft ? ' is-kept' : ''}">
          <div class="learn-eval-head"><span>f(a<sub>${sub}</sub>)</span>${answered && keepLeft && reuseOut ? '<span class="reuse-chip">reused</span>' : ''}</div>
          <div class="learn-eval-val"><strong>${format(cur.fAlpha, 4)}</strong></div>
        </div>
        <div class="learn-eval-card${answered && !keepLeft ? ' is-kept' : ''}">
          <div class="learn-eval-head"><span>f(b<sub>${sub}</sub>)</span>${answered && !keepLeft && reuseOut ? '<span class="reuse-chip">reused</span>' : ''}</div>
          <div class="learn-eval-val"><strong>${format(cur.fBeta, 4)}</strong></div>
        </div>
      </div>
      <div class="learn-quiz-card">
        <strong>Your turn: Which bracket do we keep?</strong>
        <div class="learn-quiz-btns" id="gss-quiz-btns" role="group" aria-label="Select bracket to keep">
          <button class="button secondary${gssLearnState.quizChoice === 'left' ? (correctSide === 'left' ? ' is-correct' : ' is-wrong') : ''}" type="button" data-choice="left" aria-pressed="${gssLearnState.quizChoice === 'left'}">Keep Left [a, b<sub>${sub}</sub>]</button>
          <button class="button secondary${gssLearnState.quizChoice === 'right' ? (correctSide === 'right' ? ' is-correct' : ' is-wrong') : ''}" type="button" data-choice="right" aria-pressed="${gssLearnState.quizChoice === 'right'}">Keep Right [a<sub>${sub}</sub>, b]</button>
        </div>
        ${feedbackHtml || `<p class="quiz-hint">Compare f(a<sub>${sub}</sub>) and f(b<sub>${sub}</sub>) in Step 2 above and pick the kept bracket to trigger the elimination!</p>`}
      </div>
      ${answered && reuseOut ? `<div class="learn-result-box">↻ <strong>Point Reused:</strong> ${reuseOut.from === 'alpha' ? `a<sub>${sub}</sub>` : `b<sub>${sub}</sub>`} = ${format(reuseOut.value, 4)} becomes ${reuseOut.to === 'alpha' ? `a<sub>${sub + 1}</sub>` : `b<sub>${sub + 1}</sub>`} next — only <strong>1 new f(x)</strong> needed!</div>` : ''}
      <button class="button secondary learn-fail-btn" id="gss-nonuni-btn" type="button">⚠ See when unimodality fails</button>`;

    element('gss-chain-pills').onclick = ev => {
      const btn = ev.target.closest('button[data-chain]');
      if (!btn) return;
      const hadFocus = captureLearnFocus(body);
      const nextChain = Number(btn.dataset.chain);
      stopGssLearnAnimation();
      gssLearnState.chainIdx = nextChain;
      gssLearnState.quizChoice = null;
      gssLearnState.nonUnimodal = false;
      renderGssLearnStep(true);
      restoreLearnFocus(body, `[data-chain="${nextChain}"]`, hadFocus);
    };
    element('gss-quiz-btns').onclick = ev => {
      const btn = ev.target.closest('button[data-choice]');
      if (!btn) return;
      const hadFocus = captureLearnFocus(body);
      const choice = btn.dataset.choice;
      stopGssLearnAnimation();
      gssLearnState.quizChoice = choice;
      renderGssLearnRightPanel();
      restoreLearnFocus(body, `[data-choice="${choice}"]`, hadFocus);
      if (choice === correctSide) startGssLearnStepAnimation(true);
      else paintGssLearnFrame();
    };
    element('gss-nonuni-btn').onclick = () => {
      const hadFocus = captureLearnFocus(body);
      stopGssLearnAnimation();
      gssLearnState.nonUnimodal = true;
      renderGssLearnRightPanel();
      restoreLearnFocus(body, '#gss-nonuni-btn', hadFocus);
      startGssLearnStepAnimation(true);
    };
    return;
  }

  if (idx === 3) {
    const quartic = x => (((x - 14) * x + 60) * x - 70) * x;
    const gssEx8 = goldenSectionSearch({ a: 0, b: 2, tolerance: 0.3, goal: 'min' }, quartic);
    const fibEx8 = fibonacciSearch({ a: 0, b: 2, tolerance: 0.3, perturbation: 0.1 }, quartic);

    body.innerHTML = `
      <div class="learn-result-card">
        <span class="learn-mini-kicker">STOPPING CRITERION</span>
        <div class="learn-formula-eq">b<sub>k</sub> &minus; a<sub>k</sub> &le; &epsilon; &nbsp;&rArr;&nbsp; STOP</div>
        <div class="learn-result-box">
          Final bracket <strong>${interval(result.finalInterval)}</strong> at Iter <strong>${stopIter}</strong><br>
          Width <strong>${format(result.finalWidth, 6)}</strong> &le; &epsilon; (${format(tolerance)})
        </div>
        <div class="learn-result-box">
          Midpoint estimate: <strong>${format(result.approxOptimum, 6)}</strong> &middot; f(x*) &approx; <strong>${format(result.approxValue, 6)}</strong>
        </div>
      </div>
      <div class="learn-gss-card">
        <span class="learn-mini-kicker">GSS VS. FIBONACCI (SAME QUARTIC, [0, 2], ε = 0.3)</span>
        <div class="gss-compare-grid">
          <div class="gss-compare-card is-highlight">
            <strong>Golden Section</strong>
            <b>${gssEx8.steps.length}</b> shrinks · width <b>${format(gssEx8.finalWidth, 4)}</b><br>
            Fixed p &approx; 0.382 · no N or ε<sub>1</sub> needed upfront.
          </div>
          <div class="gss-compare-card">
            <strong>Fibonacci Search</strong>
            <b>${fibEx8.steps.length}</b> steps · width <b>${format(fibEx8.finalWidth, 4)}</b><br>
            Changing p<sub>k</sub> · slightly tighter for fixed N.
          </div>
        </div>
      </div>`;
    return;
  }

  // Step 5 sidebar
  body.innerHTML = `
    <div class="learn-result-card">
      <span class="learn-mini-kicker">CURRENT WORKED EXAMPLE</span>
      <div class="learn-result-eq">${formatEquationHtml(gssLearnState.expression)}</div>
      <div class="learn-result-box">[a<sub>0</sub>, b<sub>0</sub>] = ${interval({ a, b })} &middot; &epsilon; = ${format(tolerance)} &middot; <strong>${isMax ? 'Maximize' : 'Minimize'}</strong></div>
      <div class="learn-result-box">Stop at Iter <strong>${stopIter}</strong> &rarr; <strong>${interval(result.finalInterval)}</strong> &middot; Midpoint <strong>${format(result.approxOptimum, 6)}</strong></div>
    </div>`;
}

function renderGssFormulaReference(sub) {
  const { result } = gssLearnState;
  const isMax = gssLearnState.goal === 'max';
  sub.innerHTML = `
    <div class="cheat-grid">
      <div class="cheat-card">
        <span class="cheat-num">1</span>
        <div>
          <h3>Golden Ratio Constant</h3>
          <div class="cheat-math">p = ${learnFractionHtml('3 &minus; &radic;5', '2')} &approx; 0.381966, &nbsp;&nbsp;1 &minus; p = ${learnFractionHtml('&radic;5 &minus; 1', '2')} &approx; 0.618034</div>
          <p>Solved from <code class="nowrap">1 &minus; 2p = p(1 &minus; p)</code> &rArr; <code class="nowrap">p<sup>2</sup> &minus; 3p + 1 = 0</code> with <code class="nowrap">0 &lt; p &lt; 1/2</code>. Satisfies <code class="nowrap">p/(1 &minus; p) = (1 &minus; p)/1</code>.</p>
        </div>
      </div>
      <div class="cheat-card">
        <span class="cheat-num">2</span>
        <div>
          <h3>Interior Trial Points</h3>
          <div class="cheat-math">a<sub>i+1</sub> = a + p(b &minus; a), &nbsp;&nbsp;b<sub>i+1</sub> = a + (1 &minus; p)(b &minus; a)</div>
          <p>Both points sit at a fractional distance <code>p</code> (38.2% of the current width) inward from the endpoints <code>a</code> and <code>b</code>.</p>
        </div>
      </div>
      <div class="cheat-card">
        <span class="cheat-num">3</span>
        <div>
          <h3>Elimination Rules (Minimize &amp; Maximize)</h3>
          <div class="cheat-math">Min: f(a<sub>i+1</sub>) &lt; f(b<sub>i+1</sub>) &rArr; [a, b<sub>i+1</sub>] &nbsp;|&nbsp; Max: f(a<sub>i+1</sub>) &gt; f(b<sub>i+1</sub>) &rArr; [a, b<sub>i+1</sub>]</div>
          <p>Otherwise retain <code class="nowrap">[a<sub>i+1</sub>, b]</code>. Every iteration shrinks the bracket width by <strong>38.2%</strong> without derivatives.</p>
        </div>
      </div>
      <div class="cheat-card">
        <span class="cheat-num">4</span>
        <div>
          <h3>One-Evaluation Reuse Property</h3>
          <div class="cheat-math">Keep [a, b<sub>i+1</sub>] &rArr; a<sub>i+1</sub> &rarr; b<sub>i+2</sub> &nbsp;&nbsp;|&nbsp;&nbsp; Keep [a<sub>i+1</sub>, b] &rArr; b<sub>i+1</sub> &rarr; a<sub>i+2</sub></div>
          <p>The surviving interior point automatically lands at the exact golden ratio of the new bracket — only <strong>1 new evaluation</strong> per step.</p>
        </div>
      </div>
      <div class="cheat-card">
        <span class="cheat-num">5</span>
        <div>
          <h3>Stopping Rule &amp; Excel Implementation</h3>
          <div class="cheat-math">Stop when b &minus; a &le; &epsilon;, &nbsp;&nbsp;x* &approx; ${learnFractionHtml('a + b', '2')} = ${format(result.approxOptimum, 6)}</div>
          <p>Excel endpoints (${isMax ? 'Max' : 'Min'}): <code class="nowrap">a<sub>next</sub> = IF(f(a<sub>1</sub>)${isMax ? '&gt;' : '&lt;'}f(b<sub>1</sub>), a, a<sub>1</sub>)</code>, <code class="nowrap">b<sub>next</sub> = IF(f(a<sub>1</sub>)${isMax ? '&gt;' : '&lt;'}f(b<sub>1</sub>), b<sub>1</sub>, b)</code>, <code class="nowrap">Status = IF(b&minus;a &lt;= &epsilon;, "STOP", "CONTINUE")</code>.</p>
        </div>
      </div>
    </div>`;
}

function paintGssLearnFrame() {
  const { result, a, b, tolerance, goal, step: idx, progress } = gssLearnState;
  const svgWrap = element('learn-svg-wrap');
  const svg = element('learn-svg');
  const sub = element('learn-sub');
  const isMax = goal === 'max';
  renderGssLearnCalcBoard();

  if (idx === 4) {
    svgWrap.hidden = true;
    renderGssFormulaReference(sub);
    return;
  }
  const split = element('learn-stage-split');
  const showSvg = Boolean(svgWrap && !svgWrap.hidden && (!split || split.dataset.learnView !== 'calc'));

  // Step 2: Interactive geometric proof of p^2 - 3p + 1 = 0 with live "test any p" overlap check!
  if (idx === 1) {
    const pTest = gssLearnState.testP;
    const gapErr = Math.abs((1 - 2 * pTest) - pTest * (1 - pTest));
    const isGolden = gapErr < 0.004;
    if (showSvg) {
      svg.setAttribute('aria-label', `Golden Section Step 2: Geometric proof of p = (3 - sqrt(5))/2 testing p = ${format(pTest, 4)}`);
      const p1 = easeOutCubic(clamp01(progress / 0.35));
      const p2 = easeOutCubic(clamp01((progress - 0.30) / 0.38));
      const p3 = easeOutCubic(clamp01((progress - 0.65) / 0.35));
      const xL = 82;
      const xR = 562;
      const W = xR - xL;
      const xA1 = xL + pTest * W;
      const xB1 = xL + (1 - pTest) * W;
      const xA2 = xL + pTest * (xB1 - xL);
      const xB2 = xL + (1 - pTest) * (xB1 - xL);
      const y1 = 96;
      const y2 = 198;

      const connColor = isGolden ? 'var(--success)' : 'var(--danger)';
      const badgeLabel = isGolden
        ? '✓ Exact overlap: a₁ = b₂ (↻ 1 eval saved!)'
        : `× b₂ misses a₁ by ${format(Math.abs(xB2 - xA1) / W, 3)} — need 2 evals!`;
      const badgeW = isGolden ? 220 : 238;
      const badgeCx = Math.max(xL + badgeW / 2, Math.min(xR - badgeW / 2, (xA1 + xB2) / 2));

      svg.innerHTML = `
        <rect class="plot-bg" x="18" y="14" width="604" height="270" rx="3"/>
        <text class="learn-pill-text" x="320" y="36" text-anchor="middle">Unit Interval [a₀, b₀] of length 1 — Testing p = ${format(pTest, 4)}</text>

        <g opacity="${p1}">
          <text class="axis-name" x="30" y="${y1 + 4}">Iter 0</text>
          <rect class="keep-fill" x="${xL}" y="${y1 - 13}" width="${Math.max(0, xB1 - xL)}" height="26" rx="2"/>
          <rect class="discard-fill" x="${xB1}" y="${y1 - 13}" width="${Math.max(0, xR - xB1)}" height="26" rx="2"/>
          <line x1="${xL}" y1="${y1}" x2="${xR}" y2="${y1}" style="stroke:var(--text);stroke-width:2.2"/>
          <circle cx="${xL}" cy="${y1}" r="3.8" fill="var(--text)"/>
          <circle cx="${xR}" cy="${y1}" r="3.8" fill="var(--text)"/>
          <circle cx="${xA1}" cy="${y1}" r="5.5" class="trial-point alpha"/>
          <circle cx="${xB1}" cy="${y1}" r="5.5" class="trial-point beta"/>
          <text class="learn-axis-pt" x="${xL}" y="${y1 + 26}" text-anchor="middle">a₀</text>
          <text class="learn-axis-pt accent-fill" x="${xA1}" y="${y1 + 26}" text-anchor="middle">a₁</text>
          <text class="learn-axis-pt beta-fill" x="${xB1}" y="${y1 + 26}" text-anchor="middle">b₁</text>
          <text class="learn-axis-pt" x="${xR}" y="${y1 + 26}" text-anchor="middle">b₀</text>
          <text class="dim-label" x="${(xL + xA1) / 2}" y="${y1 - 19}" text-anchor="middle">p</text>
          <text class="dim-label" x="${(xA1 + xB1) / 2}" y="${y1 - 19}" text-anchor="middle" style="fill:var(--danger)">1 − 2p</text>
          <text class="dim-label" x="${(xB1 + xR) / 2}" y="${y1 - 19}" text-anchor="middle">p</text>
          <text class="learn-tick-text" x="${(xL + xB1) / 2}" y="${y1 - 34}" text-anchor="middle">Kept width: b₁ − a₀ = 1 − p = ${format(1 - pTest, 3)}</text>
        </g>

        <g opacity="${p2}">
          <line x1="${xA1}" y1="${y1 + 30}" x2="${xA1}" y2="${y2 - 14}" style="stroke:${connColor};stroke-width:2;stroke-dasharray:4 3"/>
          ${!isGolden ? `<line x1="${xB2}" y1="${y2 - 14}" x2="${xA1}" y2="${y2 - 14}" style="stroke:var(--danger);stroke-width:2.5"/>` : ''}
          <rect x="${badgeCx - badgeW / 2}" y="${(y1 + y2) / 2 - 10}" width="${badgeW}" height="20" rx="3" fill="var(--surface)" stroke="${connColor}" stroke-width="1.3"/>
          <text x="${badgeCx}" y="${(y1 + y2) / 2 + 4}" text-anchor="middle" style="fill:${connColor};font-size:10.5px;font-weight:700">${badgeLabel}</text>
        </g>

        <g opacity="${p2}">
          <text class="axis-name" x="30" y="${y2 + 4}">Iter 1</text>
          <rect class="keep-fill" x="${xL}" y="${y2 - 11}" width="${Math.max(0, xB1 - xL)}" height="22" rx="2"/>
          <line x1="${xL}" y1="${y2}" x2="${xB1}" y2="${y2}" style="stroke:var(--text);stroke-width:2.2"/>
          <circle cx="${xL}" cy="${y2}" r="3.8" fill="var(--text)"/>
          <circle cx="${xB1}" cy="${y2}" r="3.8" fill="var(--text)"/>
          <circle cx="${xA2}" cy="${y2}" r="5.5" class="trial-point alpha"/>
          <circle cx="${xB2}" cy="${y2}" r="5.5" class="trial-point beta${isGolden ? ' winner' : ''}"/>
          <text class="learn-axis-pt" x="${xL}" y="${y2 + 25}" text-anchor="middle">a₀</text>
          <text class="learn-axis-pt accent-fill" x="${xA2}" y="${y2 + 25}" text-anchor="middle">a₂</text>
          <text class="learn-axis-pt beta-fill" x="${xB2}" y="${y2 + 25}" text-anchor="middle">${isGolden ? 'b₂ (= a₁)' : 'b₂'}</text>
          <text class="learn-axis-pt" x="${xB1}" y="${y2 + 25}" text-anchor="middle">b₁</text>
          <text class="dim-label" x="${(xB2 + xB1) / 2}" y="${y2 - 17}" text-anchor="middle">p(1 − p)</text>
        </g>

        <g opacity="${p3}">
          <rect x="74" y="242" width="492" height="28" rx="3" fill="var(--accent-soft)" stroke="var(--accent-line)" stroke-width="1.2"/>
          <text class="learn-pill-text" x="320" y="260" text-anchor="middle">Only p = (3 − √5)/2 ≈ 0.3820 solves 1 − 2p = p(1 − p)  ⇒  p² − 3p + 1 = 0</text>
        </g>`;
    }

    sub.innerHTML = `<p class="learn-caption-bar${isGolden ? ' is-ok' : ' is-warn'}">${
      isGolden
        ? '<strong>Locked onto Golden Section!</strong> Because <strong>a<sub>1</sub> = b<sub>2</sub></strong>, the gap <code>1 &minus; 2p</code> equals <code>p(1 &minus; p)</code> — saving 1 function evaluation every single iteration.'
        : `<strong>Try dragging p to 0.382!</strong> At <code>p = ${format(pTest, 3)}</code>, <strong>b<sub>2</sub></strong> misses <strong>a<sub>1</sub></strong>, so you would waste an extra function evaluation every step.`
    }</p>`;
    return;
  }

  const activeEval = idx === 2 && gssLearnState.nonUnimodal
    ? (isMax ? NON_UNIMODAL_MAX_FN : NON_UNIMODAL_FN)
    : gssLearnState.evalFn;
  const activeA = idx === 2 && gssLearnState.nonUnimodal ? 0 : a;
  const activeB = idx === 2 && gssLearnState.nonUnimodal ? 2 : b;

  const m = showSvg ? learnPlotMetrics(activeEval, activeA, activeB) : null;
  const { left = 54, right = 608, top = 22, bottom = 248, plotW = 554, plotH = 226, toX = x => x, toY = y => y, curvePath = '' } = m || {};
  const { defs = '', baseBg = '', axes = '' } = m ? learnSvgChrome(m) : {};

  const xA = showSvg ? toX(activeA) : left;
  const xB = showSvg ? toX(activeB) : right;

  if (idx === 0) {
    if (showSvg) {
      svg.setAttribute('aria-label', `Golden Section Step 1: Constant ratio p = 38.2% on [${format(a, 2)}, ${format(b, 2)}] (${isMax ? 'Maximize' : 'Minimize'})`);
      const pBracket = easeOutCubic(clamp01(progress / 0.4));
      const pSplit = easeOutCubic(clamp01((progress - 0.35) / 0.5));
      const cx = (xA + xB) / 2;
      const curL = lerp(cx, xA, pBracket);
      const curR = lerp(cx, xB, pBracket);
      const xP1 = toX(a + GOLDEN_P * (b - a));
      const xP2 = toX(a + GOLDEN_ONE_MINUS_P * (b - a));
      const xLTip = lerp(xA, xP1, pSplit);
      const xRTip = lerp(xB, xP2, pSplit);

      const yCandTop = top + 44;
      const yCandBot = bottom - 16;
      const sampleFracs = [0.08, 0.19, 0.30, 0.70, 0.81, 0.92];
      let minDistTop = Infinity;
      let minDistBot = Infinity;
      for (const frac of sampleFracs) {
        const syVal = safeLearnEval(activeEval, a + frac * (b - a), NaN);
        if (!Number.isFinite(syVal)) continue;
        const py = toY(syVal);
        minDistTop = Math.min(minDistTop, Math.abs(py - yCandTop));
        minDistBot = Math.min(minDistBot, Math.abs(py - yCandBot));
      }
      const useTopBand = minDistTop >= minDistBot;
      const rulerY = useTopBand ? yCandTop : yCandBot;
      const labelY = rulerY - 8;

      svg.innerHTML = `${defs}${baseBg}
        <rect class="keep-fill" x="${curL}" y="${top}" width="${Math.max(0, curR - curL)}" height="${plotH}" opacity="${pBracket}"/>
        <path class="objective-curve" d="${curvePath}" clip-path="url(#learn-clip)"/>
        <line class="bound-tick" x1="${curL}" x2="${curL}" y1="${top}" y2="${bottom}" opacity="${pBracket}"/>
        <line class="bound-tick" x1="${curR}" x2="${curR}" y1="${top}" y2="${bottom}" opacity="${pBracket}"/>
        <g opacity="${pSplit}">
          <g class="ruler alpha">
            <line x1="${xA}" y1="${rulerY}" x2="${xLTip}" y2="${rulerY}" class="ruler-line" style="stroke:var(--accent)"/>
            <path class="ruler-ticks" d="M${xA} ${rulerY - 4}V${rulerY + 4} M${xLTip} ${rulerY - 4}V${rulerY + 4}" style="stroke:var(--accent)"/>
            <text class="ruler-label" x="${(xA + xP1) / 2}" y="${labelY}" text-anchor="middle" style="fill:var(--accent-ink);paint-order:stroke;stroke:var(--surface);stroke-width:3px">p = 38.2%</text>
          </g>
          <g class="ruler beta">
            <line x1="${xB}" y1="${rulerY}" x2="${xRTip}" y2="${rulerY}" class="ruler-line" style="stroke:var(--beta)"/>
            <path class="ruler-ticks" d="M${xB} ${rulerY - 4}V${rulerY + 4} M${xRTip} ${rulerY - 4}V${rulerY + 4}" style="stroke:var(--beta)"/>
            <text class="ruler-label" x="${(xB + xP2) / 2}" y="${labelY}" text-anchor="middle" style="fill:var(--beta);paint-order:stroke;stroke:var(--surface);stroke-width:3px">p = 38.2%</text>
          </g>
        </g>
        <g opacity="${pBracket}">
          <line class="learn-callout-arrow" x1="${curL + 5}" y1="${top + 16}" x2="${curR - 5}" y2="${top + 16}" marker-start="url(#learn-arrow)" marker-end="url(#learn-arrow)"/>
          <text class="dim-label" x="${cx}" y="${top + 11}" text-anchor="middle">b₀ − a₀ = ${format(b - a, 2)}</text>
          <text class="learn-axis-pt" x="${curL}" y="${bottom + 18}" text-anchor="middle">a₀ = ${format(a, 2)}</text>
          <text class="learn-axis-pt" x="${curR}" y="${bottom + 18}" text-anchor="middle">b₀ = ${format(b, 2)}</text>
        </g>
        ${axes}`;
    }

    const rowsPreview = result.tableRows.slice(0, 8);
    sub.innerHTML = `<div class="learn-fib-strip">${rowsPreview.map((r, i) => {
        const thresholdP = 0.3 + (i / Math.max(1, rowsPreview.length)) * 0.6;
        const lit = progress >= thresholdP;
        const isStop = r.status === 'STOP';
        return `<div class="learn-fib-card${isStop && lit ? ' is-winner' : lit ? ' is-scanning' : ''}">
          <span>Iter ${r.iteration}</span>
          <strong>${format(r.width, 3)}</strong>
          ${isStop ? '<span class="learn-stop-tag">STOP</span>' : ''}
        </div>`;
      }).join('')}</div>`;
    return;
  }

  if (idx === 2) {
    if (gssLearnState.nonUnimodal) {
      if (showSvg) {
        svg.setAttribute('aria-label', `Golden Section Step 3: Non-unimodal curve showing missed global ${isMax ? 'maximum' : 'minimum'}`);
        const a1 = 0 + GOLDEN_P * 2;
        const b1 = 0 + GOLDEN_ONE_MINUS_P * 2;
        const fa1 = safeLearnEval(activeEval, a1, 0);
        const fb1 = safeLearnEval(activeEval, b1, 0);
        const xAl = toX(a1);
        const xBe = toX(b1);
        const yAl = toY(fa1);
        const yBe = toY(fb1);
        const keepLeft = isMax ? fa1 > fb1 : fa1 < fb1;
        const pWipe = easeInOutCubic(clamp01((progress - 0.3) / 0.45));
        const keepL = keepLeft ? xA : lerp(xA, xAl, pWipe);
        const keepR = keepLeft ? lerp(xB, xBe, pWipe) : xB;
        const discL = keepLeft ? xBe : lerp(xAl, xA, pWipe);
        const discR = keepLeft ? lerp(xBe, xB, pWipe) : xAl;
        const xMiss = toX(0.28);
        const yMiss = toY(safeLearnEval(activeEval, 0.28, 0));

        svg.innerHTML = `${defs}
          <clipPath id="learn-keep-clip"><rect x="${keepL}" y="${top}" width="${Math.max(0, keepR - keepL)}" height="${plotH}"/></clipPath>
          ${baseBg}
          <rect class="keep-fill" x="${keepL}" y="${top}" width="${Math.max(0, keepR - keepL)}" height="${plotH}"/>
          <g opacity="${pWipe > 0 ? 1 : 0}">
            <rect class="discard-fill" x="${discL}" y="${top}" width="${Math.max(0, discR - discL)}" height="${plotH}"/>
            <rect x="${discL}" y="${top}" width="${Math.max(0, discR - discL)}" height="${plotH}" fill="url(#learn-discard-hatch)"/>
          </g>
          <path class="objective-curve-dim" d="${curvePath}" clip-path="url(#learn-clip)" opacity="${lerp(1, 0.28, pWipe)}"/>
          <path class="objective-curve" d="${curvePath}" clip-path="url(#learn-keep-clip)"/>
          ${axes}
          <circle class="trial-point alpha" cx="${xAl}" cy="${yAl}" r="5.5"/>
          <circle class="trial-point beta" cx="${xBe}" cy="${yBe}" r="5.5"/>
          <g opacity="${easeOutCubic(clamp01((progress - 0.6) / 0.35))}">
            <circle class="miss-dot" cx="${xMiss}" cy="${yMiss}" r="6.5"/>
            <rect class="miss-pill-bg" x="${Math.min(right - 134, Math.max(left + 4, xMiss - 18))}" y="${Math.max(top + 8, Math.min(bottom - 28, yMiss + (isMax ? 14 : -32)))}" width="130" height="20" rx="3"/>
            <text class="miss-pill-text" x="${Math.min(right - 69, Math.max(left + 69, xMiss + 47))}" y="${Math.max(top + 22, Math.min(bottom - 14, yMiss + (isMax ? 28 : -18)))}" text-anchor="middle">⚠ Missed global ${isMax ? 'max' : 'min'}!</text>
          </g>
          <text class="learn-axis-pt" x="${xA}" y="${bottom + 18}" text-anchor="middle">a₀</text>
          <text class="learn-axis-pt accent-fill" x="${xAl}" y="${bottom + 18}" text-anchor="middle">a₁</text>
          <text class="learn-axis-pt beta-fill" x="${xBe}" y="${bottom + 18}" text-anchor="middle">b₁</text>
          <text class="learn-axis-pt" x="${xB}" y="${bottom + 18}" text-anchor="middle">b₀</text>`;
      }

      sub.innerHTML = `<p class="learn-caption-bar is-warn">Because f(a<sub>1</sub>) ${isMax ? '&lt;' : '&gt;'} f(b<sub>1</sub>), Golden Section discards [0, a<sub>1</sub>] — throwing away the true global ${isMax ? 'peak' : 'valley'} at x = 0.28!</p>`;
      return;
    }

    const cur = result.steps[gssLearnState.chainIdx] || result.steps[0];
    if (!cur) {
      if (showSvg) {
        svg.setAttribute('aria-label', `Golden Section Step 3: Compare trial points and point reuse (${isMax ? 'Maximize' : 'Minimize'})`);
        svg.innerHTML = `${defs}${baseBg}<path class="objective-curve" d="${curvePath}" clip-path="url(#learn-clip)"/>${axes}`;
      }
      sub.innerHTML = `<p class="learn-caption-bar">Starting width ${format(b - a)} already meets tolerance &epsilon; = ${format(tolerance)}.</p>`;
      return;
    }
    const prev = result.steps[gssLearnState.chainIdx - 1];
    const next = result.steps[gssLearnState.chainIdx + 1];
    const reuseIn = reusedPoint(prev, cur);
    const reuseOut = reusedPoint(cur, next);
    const subN = cur.iteration + 1;
    const keepLeft = cur.decision === 'left';
    const correctSide = keepLeft ? 'left' : 'right';
    const showElim = gssLearnState.quizChoice === correctSide || gssLearnState.quizChoice === 'reveal';
    const cmpSym = cur.fAlpha < cur.fBeta ? '<' : cur.fAlpha > cur.fBeta ? '>' : '=';

    if (showSvg) {
      svg.setAttribute('aria-label', `Golden Section Step 3: Compare trial points and point reuse (${isMax ? 'Maximize' : 'Minimize'})`);
      const xBeforeA = toX(cur.before.a);
      const xBeforeB = toX(cur.before.b);
      const xAl = toX(cur.alpha);
      const xBe = toX(cur.beta);
      const yAl = toY(cur.fAlpha);
      const yBe = toY(cur.fBeta);

      const slideA = reuseIn?.to === 'alpha' ? 1 : easeInOutCubic(clamp01(progress / 0.40));
      const slideB = reuseIn?.to === 'beta' ? 1 : easeInOutCubic(clamp01((progress - (reuseIn ? 0 : 0.08)) / 0.40));
      const curAVal = lerp(cur.before.a, cur.alpha, slideA);
      const curBVal = lerp(cur.before.b, cur.beta, slideB);
      const curAX = toX(curAVal);
      const curBX = toX(curBVal);
      const safeY = (xv, fb) => {
        const y = safeLearnEval(activeEval, xv, NaN);
        return Number.isFinite(y) ? Math.max(top - 12, Math.min(bottom + 12, toY(y))) : fb;
      };
      const curAY = slideA >= 0.999 ? yAl : safeY(curAVal, yAl);
      const curBY = slideB >= 0.999 ? yBe : safeY(curBVal, yBe);

      const pBadge = easeOutCubic(clamp01((progress - 0.34) / 0.24));
      const pWipe = showElim ? easeInOutCubic(clamp01((progress - 0.52) / 0.38)) : 0;
      const pReuse = showElim ? easeOutCubic(clamp01((progress - 0.80) / 0.20)) : 0;

      const kL = keepLeft ? xBeforeA : lerp(xBeforeA, xAl, pWipe);
      const kR = keepLeft ? lerp(xBeforeB, xBe, pWipe) : xBeforeB;
      const dL = keepLeft ? xBe : lerp(xAl, xBeforeA, pWipe);
      const dR = keepLeft ? lerp(xBe, xBeforeB, pWipe) : xAl;
      const badgeStr = `${format(cur.fAlpha, 4)} ${cmpSym} ${format(cur.fBeta, 4)}`;
      const badgeW = Math.max(106, Math.round(badgeStr.length * 7.2 + 20));
      const badgeX = Math.max(left + badgeW / 2 + 4, Math.min(right - badgeW / 2 - 4, (xAl + xBe) / 2));
      const badgeY = Math.max(top + 12, Math.min(bottom - 72, Math.min(yAl, yBe) - 40));

      const [pyA, pyB] = decollideLearnYPills(yAl, yBe);

      const glideA = reuseIn?.to === 'alpha' ? '' : `<path class="glide-trail alpha" d="${learnCurveSegment(activeEval, cur.before.a, curAVal, toX, toY, top, bottom)}" clip-path="url(#learn-clip)" opacity="${(1 - pBadge) * 0.6}"/>`;
      const glideB = reuseIn?.to === 'beta' ? '' : `<path class="glide-trail beta" d="${learnCurveSegment(activeEval, cur.before.b, curBVal, toX, toY, top, bottom)}" clip-path="url(#learn-clip)" opacity="${(1 - pBadge) * 0.6}"/>`;

      svg.innerHTML = `${defs}
        <clipPath id="learn-keep-clip"><rect x="${kL}" y="${top}" width="${Math.max(0, kR - kL)}" height="${plotH}"/></clipPath>
        ${baseBg}
        <rect class="keep-fill" x="${kL}" y="${top}" width="${Math.max(0, kR - kL)}" height="${plotH}"/>
        <g opacity="${pWipe > 0 ? 1 : 0}">
          <rect class="discard-fill" x="${dL}" y="${top}" width="${Math.max(0, dR - dL)}" height="${plotH}"/>
          <rect x="${dL}" y="${top}" width="${Math.max(0, dR - dL)}" height="${plotH}" fill="url(#learn-discard-hatch)"/>
        </g>
        <line class="bound-tick" x1="${xBeforeA}" x2="${xBeforeA}" y1="${top}" y2="${bottom}"/>
        <line class="bound-tick" x1="${xBeforeB}" x2="${xBeforeB}" y1="${top}" y2="${bottom}"/>
        <line class="guide alpha" x1="${curAX}" x2="${curAX}" y1="${curAY}" y2="${bottom}" opacity="${keepLeft ? 0.72 : lerp(0.72, 0.22, pWipe)}"/>
        <line class="guide beta" x1="${curBX}" x2="${curBX}" y1="${curBY}" y2="${bottom}" opacity="${!keepLeft ? 0.72 : lerp(0.72, 0.22, pWipe)}"/>
        <line class="y-guide alpha" x1="${xAl}" x2="${left}" y1="${yAl}" y2="${yAl}" opacity="${pBadge * 0.65}"/>
        <line class="y-guide beta" x1="${xBe}" x2="${left}" y1="${yBe}" y2="${yBe}" opacity="${pBadge * 0.65}"/>
        <path class="objective-curve-dim" d="${curvePath}" clip-path="url(#learn-clip)" opacity="${pWipe > 0 ? lerp(0.95, 0.25, pWipe) : 0}"/>
        <path class="objective-curve" d="${curvePath}" clip-path="url(#learn-keep-clip)"/>
        ${glideA}${glideB}
        ${axes}
        ${learnYPillMarkup('alpha', pyA, cur.fAlpha, pBadge, left, top, bottom, 3)}
        ${learnYPillMarkup('beta', pyB, cur.fBeta, pBadge, left, top, bottom, 3)}
        <circle class="trial-point alpha${showElim && keepLeft ? ' winner' : ''}" cx="${curAX}" cy="${curAY}" r="5.5" opacity="${keepLeft ? 1 : lerp(1, 0.32, pWipe)}"/>
        <circle class="trial-point beta${showElim && !keepLeft ? ' winner' : ''}" cx="${curBX}" cy="${curBY}" r="5.5" opacity="${!keepLeft ? 1 : lerp(1, 0.32, pWipe)}"/>
        <g opacity="${pBadge}" transform="translate(${badgeX} ${badgeY})">
          <rect class="badge-bg" x="${-badgeW / 2}" y="0" width="${badgeW}" height="24" rx="3"/>
          <text class="badge-text" x="0" y="16" text-anchor="middle">${badgeStr}</text>
        </g>
        ${reuseOut && showElim ? `<g opacity="${pReuse}">
          <rect class="learn-pill-bg" x="${Math.max(left + 6, Math.min(right - 122, (keepLeft ? xAl : xBe) - 58))}" y="${bottom - 38}" width="116" height="20" rx="3"/>
          <text class="learn-pill-text" x="${Math.max(left + 64, Math.min(right - 64, (keepLeft ? xAl : xBe)))}" y="${bottom - 24}" text-anchor="middle">↻ reused as ${keepLeft ? `b${toSubscript(subN + 1)}` : `a${toSubscript(subN + 1)}`}</text>
        </g>` : ''}
        <text class="learn-axis-pt" x="${xBeforeA}" y="${bottom + 18}" text-anchor="middle">a</text>
        <text class="learn-axis-pt accent-fill" x="${xAl}" y="${bottom + 18}" text-anchor="middle">a${toSubscript(subN)}</text>
        <text class="learn-axis-pt beta-fill" x="${xBe}" y="${bottom + 18}" text-anchor="middle">b${toSubscript(subN)}</text>
        <text class="learn-axis-pt" x="${xBeforeB}" y="${bottom + 18}" text-anchor="middle">b</text>`;
    }

    const capText = showElim
      ? `${format(cur.fAlpha, 4)} ${cmpSym} ${format(cur.fBeta, 4)} — <strong>${keepLeft ? `Keep [a, b<sub>${subN}</sub>]` : `Keep [a<sub>${subN}</sub>, b]`}</strong> = ${interval(cur.after)}. Discard everything to the ${keepLeft ? `right of b<sub>${subN}</sub>` : `left of a<sub>${subN}</sub>`}.`
      : `Compare f(a<sub>${subN}</sub>) and f(b<sub>${subN}</sub>) in Step 2 above: f(a<sub>${subN}</sub>) = ${format(cur.fAlpha, 4)} vs. f(b<sub>${subN}</sub>) = ${format(cur.fBeta, 4)}. Pick which bracket to keep on the right!`;
    sub.innerHTML = `<p class="learn-caption-bar">${capText}</p>`;
    return;
  }

  // Step 4: Animated full shrinkage down to convergence star + real shrinking width strip
  const intervals = [{ a, b }, ...result.steps.map(s => s.after)];
  const totalSegs = Math.max(1, intervals.length - 1);
  const raw = progress * totalSegs;
  const segIdx = Math.min(totalSegs - 1, Math.floor(raw));
  const segT = easeInOutCubic(raw - segIdx);
  const curA = lerp(intervals[segIdx].a, intervals[Math.min(intervals.length - 1, segIdx + 1)].a, segT);
  const curB = lerp(intervals[segIdx].b, intervals[Math.min(intervals.length - 1, segIdx + 1)].b, segT);

  if (showSvg) {
    svg.setAttribute('aria-label', `Golden Section Step 4: Bracket convergence to final width ${format(result.finalWidth, 4)}`);
    const curL = toX(curA);
    const curR = toX(curB);
    const starP = clamp01((progress - 0.80) / 0.20);
    const sx = toX(result.approxOptimum);
    const sy = Number.isFinite(result.approxValue) ? Math.max(top + 22, Math.min(bottom - 16, toY(result.approxValue))) : (top + bottom) / 2;
    const pillLeft = sx > (left + right) / 2;
    const pillX = pillLeft ? Math.max(left + 84, sx - 96) : Math.min(right - 84, sx + 96);
    const pillY = Math.max(top + 26, Math.min(bottom - 40, sy - 14));

    svg.innerHTML = `${defs}
      <clipPath id="learn-keep-clip"><rect x="${curL}" y="${top}" width="${Math.max(0, curR - curL)}" height="${plotH}"/></clipPath>
      ${baseBg}
      <rect class="discard-fill" x="${xA}" y="${top}" width="${Math.max(0, curL - xA)}" height="${plotH}"/>
      <rect x="${xA}" y="${top}" width="${Math.max(0, curL - xA)}" height="${plotH}" fill="url(#learn-discard-hatch)"/>
      <rect class="discard-fill" x="${curR}" y="${top}" width="${Math.max(0, xB - curR)}" height="${plotH}"/>
      <rect x="${curR}" y="${top}" width="${Math.max(0, xB - curR)}" height="${plotH}" fill="url(#learn-discard-hatch)"/>
      <rect class="keep-fill" x="${curL}" y="${top}" width="${Math.max(0, curR - curL)}" height="${plotH}"/>
      <path class="objective-curve-dim" d="${curvePath}" clip-path="url(#learn-clip)" opacity="${lerp(1, 0.25, progress)}"/>
      <path class="objective-curve" d="${curvePath}" clip-path="url(#learn-keep-clip)"/>
      <line class="bound-tick" x1="${curL}" x2="${curL}" y1="${top}" y2="${bottom}"/>
      <line class="bound-tick" x1="${curR}" x2="${curR}" y1="${top}" y2="${bottom}"/>
      <g opacity="${easeOutCubic(starP)}">
        <circle class="learn-star-halo" cx="${sx}" cy="${sy}" r="${lerp(6, 16, starP)}"/>
        <circle class="learn-star-dot" cx="${sx}" cy="${sy}" r="6"/>
        <rect class="learn-pill-bg" x="${pillX - 80}" y="${pillY - 12}" width="160" height="24" rx="3"/>
        <text class="learn-pill-text" x="${pillX}" y="${pillY + 4}" text-anchor="middle">Midpoint estimate: ${format(result.approxOptimum, 4)}</text>
        <path class="learn-callout-arrow" d="M${pillLeft ? pillX + 80 : pillX - 80} ${pillY} Q${((pillLeft ? pillX + 80 : pillX - 80) + sx) / 2} ${pillY} ${sx + (pillLeft ? -9 : 9)} ${sy}" marker-end="url(#learn-arrow)"/>
      </g>
      <text class="dim-label" x="${(curL + curR) / 2}" y="${top + 14}" text-anchor="middle">width = ${format(curB - curA, 4)}</text>
      <text class="learn-axis-pt" x="${curL - 4}" y="${bottom + 18}" text-anchor="end">[${format(curA, 3)}</text>
      <text class="learn-axis-pt" x="${curR + 4}" y="${bottom + 18}" text-anchor="start">${format(curB, 3)}]</text>
      ${axes}`;
  }

  const widths = result.tableRows.slice(0, 8);
  const activeCount = Math.max(1, Math.ceil(widths.length * clamp01(progress * 1.1)));
  const reached = progress >= 0.78;
  const capHtml = reached
    ? `<p class="learn-caption-bar is-ok">Tolerance reached. Width ${format(result.finalWidth, 4)} &le; &epsilon; (${format(tolerance)}) at Iter ${result.tableRows.at(-1)?.iteration ?? 0}. Midpoint estimate: ${format(result.approxOptimum, 4)}.</p>`
    : `<p class="learn-caption-bar">Shrinking bracket: width = ${format(curB - curA, 4)} &rarr; target &le; &epsilon; (${format(tolerance)})&hellip;</p>`;
  sub.innerHTML = `<div class="learn-telescope">${widths.map((r, i) => {
      const isLast = r.status === 'STOP';
      const lit = i < activeCount;
      return `<div class="tele-seg${isLast ? ' is-stop' : ''}${lit ? ' is-lit' : ''}">${format(r.width, 3)}${isLast ? ' (STOP)' : ''}</div>`;
    }).join('')}</div>
    ${capHtml}`;
}

let gssLcbKey = '';
let gssLcbCoachLines = [];

function renderGssLearnCalcBoard() {
  const board = element('learn-calc-board');
  const split = element('learn-stage-split');
  const sw = element('learn-view-switch');
  if (!board || !gssLearnState.result) return;

  const isSheet = gssLearnState.step === 4;
  if (split) split.classList.toggle('is-ref-sheet', isSheet);
  if (sw) sw.hidden = isSheet;
  if (isSheet) {
    if (gssLcbKey !== 'sheet') {
      gssLcbKey = 'sheet';
      gssLcbCoachLines = [];
      board.innerHTML = '';
    }
    return;
  }

  const { result, a, b, tolerance, goal, progress, step: idx, testP, chainIdx, quizChoice, nonUnimodal } = gssLearnState;
  const p = progress;
  const isMax = goal === 'max';
  const stateKey = `gss:${idx}:${a}:${b}:${tolerance}:${goal}:${result.steps.length}:${testP.toFixed(4)}:${chainIdx}:${quizChoice ?? 'none'}:${nonUnimodal ? 1 : 0}`;

  if (gssLcbKey !== stateKey) {
    gssLcbKey = stateKey;
    let bodyHtml = '';
    let pillLabels = [];
    let coachLines = [];

    if (idx === 0) {
      pillLabels = ['1. Ratio p', '2. Width Decay', '3. Shrinks'];
      coachLines = [
        'Golden Section locks onto one universal constant: p = (3 − √5)/2 ≈ 0.381966 on every iteration.',
        `Multiply the starting width (${format(b - a, 3)}) by 0.618034 repeatedly until width ≤ ε (${format(tolerance, 3)}).`,
        `No upfront N or final ε₁ split needed — your bracket converges in ${result.steps.length} shrink${result.steps.length === 1 ? '' : 's'}!`,
      ];
      bodyHtml = `
        <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.05" data-lcb-hot="0.38" data-lcb-seek="0.37">
          <span class="lcb-tag">Step 1 · Constant Golden Ratio (<span class="math-sym">p</span>)</span>
          <div class="lcb-math lcb-eq-row">
            <span class="lcb-eq-clause">p = ${learnFractionHtml('3 &minus; &radic;5', '2')} <span class="lcb-part" data-part-at="0.12">&approx; ${lcbNum(GOLDEN_P, 0.12, 0.28, 6)}</span></span>
            <span class="lcb-eq-clause lcb-part" data-part-at="0.20">1 &minus; p &approx; ${lcbNum(1 - GOLDEN_P, 0.20, 0.36, 6, 1)}</span>
          </div>
          <div class="lcb-note">Unlike Fibonacci Search, Golden Section uses the exact same ratio on every single iteration.</div>
        </div>
        <div class="lcb-step" data-lcb-jump="1" tabindex="0" data-lcb-on="0.38" data-lcb-hot="0.72" data-lcb-seek="0.71">
          <span class="lcb-tag">Step 2 · Bracket Width After <span class="math-sym">k</span> Shrinks</span>
          <div class="lcb-math">w<sub>k</sub> = (0.618034)<sup>k</sup> &middot; (${format(b - a, 4)}) <span class="lcb-part" data-part-at="0.46">&rarr; ${lcbNum(result.finalWidth, 0.46, 0.68, 5, b - a)} &le; ${format(tolerance, 4)}</span></div>
          <div class="lcb-note">Each iteration trims 38.2% off the bracket and keeps 61.8%.</div>
        </div>
        <div class="lcb-step is-ok" data-lcb-jump="2" tabindex="0" data-lcb-on="0.72" data-lcb-hot="2" data-lcb-seek="1">
          <span class="lcb-tag">Step 3 · No Upfront <span class="math-sym">N</span> Required</span>
          <div class="lcb-math">Your interval [${format(a, 4)}, ${format(b, 4)}] converges in <strong>${lcbNum(result.steps.length, 0.74, 0.90, 0)} shrink${result.steps.length === 1 ? '' : 's'}</strong> (${isMax ? 'Maximize' : 'Minimize'})!</div>
        </div>`;
    } else if (idx === 1) {
      const lhs = 1 - 2 * testP;
      const rhs = testP * (1 - testP);
      const rawGap = Math.abs(lhs - rhs);
      const gapErr = rawGap < 1e-12 ? 0 : rawGap;
      const isGolden = gapErr < 0.004;
      pillLabels = ['1. Reuse Rule', `2. Test p=${format(testP, 3)}`, '3. Exact Root'];
      coachLines = [
        'For an interior point to reuse automatically, the inner gap (1 − 2p) must match the next sub-step p(1 − p).',
        isGolden
          ? `At p ≈ 0.3820, 1 − 2p and p(1 − p) match to ${format(gapErr, 4)} — exact overlap saves 1 f(x) evaluation every step!`
          : `At p = ${format(testP, 4)}, 1 − 2p (${format(lhs, 4)}) ≠ p(1 − p) (${format(rhs, 4)}) — drag the slider toward 0.382 to close the gap!`,
        'Solving p² − 3p + 1 = 0 inside (0, 1/2) gives the unique Golden Section constant p = (3 − √5)/2 ≈ 0.381966.',
      ];
      bodyHtml = `
        <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.05" data-lcb-hot="0.36" data-lcb-seek="0.35">
          <span class="lcb-tag">Step 1 · Require One Interior Point to Reuse</span>
          <div class="lcb-math">1 &minus; 2p = p(1 &minus; p) &nbsp;&hArr;&nbsp; ${learnFractionHtml('p', '1 &minus; p')} = ${learnFractionHtml('1 &minus; p', '1')}</div>
          <div class="lcb-note">Matching the sub-segment ratio guarantees a₁ of Iter 0 lands directly on b₂ of Iter 1!</div>
        </div>
        <div class="lcb-step" data-lcb-jump="1" tabindex="0" data-lcb-on="0.36" data-lcb-hot="0.68" data-lcb-seek="0.67">
          <span class="lcb-tag">Step 2 · Live Overlap Check at <span class="math-sym">p = ${format(testP, 4)}</span></span>
          <div class="lcb-math lcb-eq-row">
            <span class="lcb-eq-clause">1 &minus; 2p = ${lcbNum(lhs, 0.40, 0.54, 4)}</span>
            <span class="lcb-eq-clause lcb-part" data-part-at="0.46">p(1 &minus; p) = ${lcbNum(rhs, 0.48, 0.62, 4)}</span>
            <span class="lcb-eq-clause lcb-part" data-part-at="0.56">gap = <strong>${format(gapErr, 4)}</strong></span>
          </div>
          <div class="lcb-note">${isGolden ? '✓ Exact overlap (a₁ = b₂)! Only 1 new evaluation needed per iteration.' : '× Points miss each other — adjust p in the right panel to 0.382 to make the gap vanish!'}</div>
        </div>
        <div class="lcb-step is-ok" data-lcb-jump="2" tabindex="0" data-lcb-on="0.68" data-lcb-hot="2" data-lcb-seek="1">
          <span class="lcb-tag">Step 3 · Solve <span class="math-sym">p<sup>2</sup> &minus; 3p + 1 = 0</span></span>
          <div class="lcb-math lcb-eq-row">
            <span class="lcb-eq-clause">p = ${learnFractionHtml('3 &minus; &radic;5', '2')} <span class="lcb-part" data-part-at="0.74">&approx; ${lcbNum(GOLDEN_P, 0.74, 0.90, 6)}</span></span>
            <span class="lcb-eq-clause lcb-part" data-part-at="0.82">1 &minus; p &approx; ${lcbNum(1 - GOLDEN_P, 0.82, 0.96, 6, 1)}</span>
          </div>
        </div>`;
    } else if (idx === 2) {
      if (nonUnimodal) {
        const activeNu = isMax ? NON_UNIMODAL_MAX_FN : NON_UNIMODAL_FN;
        const a1 = GOLDEN_P * 2;
        const b1 = GOLDEN_ONE_MINUS_P * 2;
        const fa1 = safeLearnEval(activeNu, a1, 0);
        const fb1 = safeLearnEval(activeNu, b1, 0);
        const fGlobal = safeLearnEval(activeNu, 0.28, isMax ? 1.25 : -1.25);
        pillLabels = ['1. Evaluate', '2. Mislead', `3. Global ${isMax ? 'Max' : 'Min'} Lost`];
        coachLines = [
          `On this 2-${isMax ? 'peak' : 'valley'} curve, a₁ = ${format(a1, 3)} and b₁ = ${format(b1, 3)} miss the sharper optimum at x = 0.28.`,
          `Because f(a₁) ${isMax ? '<' : '>'} f(b₁), Golden Section assumes the left wing is worse and discards [0, a₁].`,
          `Unimodality is non-negotiable! Discarding [0, ${format(a1, 3)}] throws away f(0.28) = ${format(fGlobal, 3)}.`,
        ];
        bodyHtml = `
          <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.05" data-lcb-hot="0.38" data-lcb-seek="0.37">
            <span class="lcb-tag">Step 1 · Evaluate 2-${isMax ? 'Peak' : 'Valley'} Curve at <span class="math-sym">a<sub>1</sub></span> &amp; <span class="math-sym">b<sub>1</sub></span></span>
            <div class="lcb-math">f(a<sub>1</sub>) = f(${format(a1, 4)}) <span class="lcb-part" data-part-at="0.14">= ${lcbNum(fa1, 0.14, 0.26, 4)}</span></div>
            <div class="lcb-math">f(b<sub>1</sub>) = f(${format(b1, 4)}) <span class="lcb-part" data-part-at="0.24">= ${lcbNum(fb1, 0.24, 0.36, 4)}</span></div>
          </div>
          <div class="lcb-step" data-lcb-jump="1" tabindex="0" data-lcb-on="0.38" data-lcb-hot="0.70" data-lcb-seek="0.69">
            <span class="lcb-tag">Step 2 · Compare <span class="math-sym">f(a<sub>1</sub>) ${isMax ? '&lt;' : '&gt;'} f(b<sub>1</sub>)</span></span>
            <div class="lcb-math">${lcbNum(fa1, 0.40, 0.52, 4)} &nbsp;<strong>${isMax ? '&lt;' : '&gt;'}</strong>&nbsp; ${lcbNum(fb1, 0.46, 0.58, 4)}</div>
            <div class="lcb-note">Golden Section assumes the ${isMax ? 'maximum' : 'minimum'} lies to the right and discards [0, a₁].</div>
          </div>
          <div class="lcb-step" data-lcb-jump="2" tabindex="0" data-lcb-on="0.70" data-lcb-hot="2" data-lcb-seek="1">
            <span class="lcb-tag">Step 3 · Global ${isMax ? 'Max' : 'Min'} at <span class="math-sym">x = 0.28</span> Discarded!</span>
            <div class="lcb-math">Discarded [0, ${format(a1, 3)}] hides <strong>f(0.28) = ${lcbNum(fGlobal, 0.74, 0.92, 4)}</strong>!</div>
            <div class="lcb-note">Without unimodality (one single ${isMax ? 'peak' : 'valley'}), discarding a wing can erase the true global optimum.</div>
          </div>`;
      } else {
        const cur = result.steps[chainIdx] || result.steps[0];
        if (cur) {
          const next = result.steps[chainIdx + 1];
          const reuseOut = reusedPoint(cur, next);
          const subN = cur.iteration + 1;
          const wCur = cur.before.b - cur.before.a;
          const cmp = cur.fAlpha < cur.fBeta ? '&lt;' : cur.fAlpha > cur.fBeta ? '&gt;' : '=';
          const keepLeft = cur.decision === 'left';
          const unlocked = quizChoice !== null;
          pillLabels = unlocked ? ['1. Place Points', '2. Compare', '3. Eliminate & Reuse'] : ['1. Place Points', '2. Compare'];
          coachLines = unlocked
            ? [
                `Iter ${cur.iteration}: place a${toSubscript(subN)} and b${toSubscript(subN)} at 38.2% and 61.8% across [${format(cur.before.a, 4)}, ${format(cur.before.b, 4)}].`,
                `Compare f(a${toSubscript(subN)}) ${cmp} f(b${toSubscript(subN)}) under ${isMax ? 'maximization' : 'minimization'} to pick the winning side.`,
                reuseOut
                  ? `Retain [${format(cur.after.a, 4)}, ${format(cur.after.b, 4)}] — and reuse x = ${format(reuseOut.value, 4)} in the next step for free!`
                  : `Retain [${format(cur.after.a, 4)}, ${format(cur.after.b, 4)}] — width shrinks by 38.2% down to ${format(cur.width, 4)}!`,
              ]
            : [
                `Iter ${cur.iteration}: place a${toSubscript(subN)} and b${toSubscript(subN)} symmetrically inside [${format(cur.before.a, 4)}, ${format(cur.before.b, 4)}].`,
                `Compare f(a${toSubscript(subN)}) vs. f(b${toSubscript(subN)}) above — then pick which bracket to keep in the right panel to unlock Step 3!`,
              ];
          const step3Html = unlocked
            ? `<div class="lcb-step is-ok" data-lcb-jump="2" tabindex="0" data-lcb-on="0.72" data-lcb-hot="2" data-lcb-seek="1">
                <span class="lcb-tag">Step 3 · Narrow Bracket &amp; Reuse 1 Eval</span>
                <div class="lcb-math">Keep <strong>${keepLeft ? `[a, b<sub>${subN}</sub>]` : `[a<sub>${subN}</sub>, b]`} = [${format(cur.after.a, 5)}, ${format(cur.after.b, 5)}]</strong> (width &rarr; ${lcbNum(cur.width, 0.76, 0.94, 5, wCur)})</div>
                ${reuseOut ? `<div class="lcb-note">↻ Reused: x = <strong>${format(reuseOut.value, 5)}</strong> carries into Iter ${cur.iteration + 1} with zero extra evaluation!</div>` : ''}
              </div>`
            : `<div class="lcb-quiz-gate">
                <strong>Step 3 · Predict Which Bracket to Keep</strong>
                <span>Compare f(a<sub>${subN}</sub>) and f(b<sub>${subN}</sub>) above, then pick a bracket to unlock Step 3:</span>
                <div class="lcb-quiz-actions">
                  <button type="button" class="button secondary" data-lcb-quiz="left">Keep Left [a, b<sub>${subN}</sub>]</button>
                  <button type="button" class="button secondary" data-lcb-quiz="right">Keep Right [a<sub>${subN}</sub>, b]</button>
                  <button type="button" class="button primary" data-lcb-quiz="reveal">Reveal Answer &rarr;</button>
                </div>
              </div>`;
          bodyHtml = `
            <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.05" data-lcb-hot="0.38" data-lcb-seek="0.37">
              <span class="lcb-tag">Step 1 · Place Iter ${cur.iteration} Trial Points (<span class="math-sym">a<sub>${subN}</sub></span>, <span class="math-sym">b<sub>${subN}</sub></span>)</span>
              <div class="lcb-math">a<sub>${subN}</sub> <span class="lcb-part" data-part-at="0.10">= ${format(cur.before.a, 4)} + 0.381966(${format(wCur, 4)})</span> <span class="lcb-part" data-part-at="0.15">= ${lcbNum(cur.alpha, 0.15, 0.27, 5, cur.before.a)}</span></div>
              <div class="lcb-math">b<sub>${subN}</sub> <span class="lcb-part" data-part-at="0.22">= ${format(cur.before.a, 4)} + 0.618034(${format(wCur, 4)})</span> <span class="lcb-part" data-part-at="0.26">= ${lcbNum(cur.beta, 0.26, 0.37, 5, cur.before.b)}</span></div>
            </div>
            <div class="lcb-step" data-lcb-jump="1" tabindex="0" data-lcb-on="0.38" data-lcb-hot="${unlocked ? '0.72' : '2'}" data-lcb-seek="${unlocked ? '0.71' : '1'}">
              <span class="lcb-tag">Step 2 · Evaluate &amp; Compare (<span class="math-sym">f(a<sub>${subN}</sub>)</span> vs. <span class="math-sym">f(b<sub>${subN}</sub>)</span>)</span>
              <div class="lcb-math">f(a<sub>${subN}</sub>) = ${lcbNum(cur.fAlpha, 0.42, 0.56, 5)} &nbsp;<strong>${cmp}</strong>&nbsp; f(b<sub>${subN}</sub>) = ${lcbNum(cur.fBeta, 0.50, 0.66, 5)}</div>
              ${!unlocked ? `<div class="lcb-note">For ${isMax ? 'maximization' : 'minimization'}, pick the side containing the ${isMax ? 'higher' : 'lower'} value in the right panel!</div>` : ''}
            </div>
            ${step3Html}`;
        } else {
          pillLabels = ['1. Converged'];
          coachLines = ['Starting width already meets tolerance ε — decrease ε in Step 1 to practice elimination.'];
          bodyHtml = `<div class="lcb-step is-ok" data-lcb-jump="0" tabindex="0" data-lcb-on="0" data-lcb-hot="2" data-lcb-seek="1"><span class="lcb-tag">Already Converged</span><div class="lcb-math">Width ${format(b - a, 4)} &le; &epsilon; (${format(tolerance, 4)}).</div></div>`;
        }
      }
    } else if (idx === 3) {
      const fin = result.finalInterval;
      pillLabels = ['1. Stop Check', '2. Estimate x*'];
      coachLines = [
        `Once bracket width (${format(result.finalWidth, 5)}) reaches width ≤ ε (${format(tolerance, 4)}), Golden Section stops immediately!`,
        `Midpoint x* ≈ ${format(result.approxOptimum, 5)} with f(x*) ≈ ${format(result.approxValue, 5)} bounds error to ±${format(result.finalWidth / 2, 5)}.`,
      ];
      bodyHtml = `
        <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.05" data-lcb-hot="0.48" data-lcb-seek="0.47">
          <span class="lcb-tag">Step 1 · Stopping Condition Met (<span class="math-sym">b &minus; a &le; &epsilon;</span>)</span>
          <div class="lcb-math">Final Bracket: <strong>[${format(fin.a, 5)}, ${format(fin.b, 5)}]</strong></div>
          <div class="lcb-math">Width = ${lcbNum(result.finalWidth, 0.14, 0.44, 5, b - a)} &le; &epsilon; (${format(tolerance, 4)}) &rarr; <strong>STOP</strong></div>
        </div>
        <div class="lcb-step is-ok" data-lcb-jump="1" tabindex="0" data-lcb-on="0.48" data-lcb-hot="2" data-lcb-seek="1">
          <span class="lcb-tag">Step 2 · Approximate ${isMax ? 'Maximizer' : 'Minimizer'} <span class="math-sym">x*</span> &amp; <span class="math-sym">f(x*)</span></span>
          <div class="lcb-math lcb-eq-row">
            <span class="lcb-eq-clause">x* = ${learnFractionHtml(`${format(fin.a, 4)} + ${format(fin.b, 4)}`, '2')} <span class="lcb-part" data-part-at="0.54">= ${lcbNum(result.approxOptimum, 0.54, 0.78, 6, fin.a)}</span></span>
            <span class="lcb-eq-clause lcb-part" data-part-at="0.70">f(x*) = ${lcbNum(result.approxValue, 0.70, 0.94, 6)}</span>
          </div>
        </div>`;
    }

    gssLcbCoachLines = coachLines;
    board.innerHTML = `<div class="lcb-progress-bar"><div class="lcb-progress-fill" id="lcb-progress-fill"></div></div>${lcbPillsHtml(pillLabels)}${bodyHtml}${lcbCoachHtml('gss', coachLines[0] || '')}`;
  }

  const bar = element('lcb-progress-fill');
  if (bar) bar.style.width = `${(clamp01(p) * 100).toFixed(1)}%`;

  for (const el of board.querySelectorAll('.lcb-step[data-lcb-on]')) {
    const tOn = Number(el.dataset.lcbOn);
    const tHot = Number(el.dataset.lcbHot);
    el.classList.toggle('is-on', p >= tOn);
    el.classList.toggle('is-hot', p >= tOn && p < tHot);
  }
  updateLcbLiveMotion(board, p, gssLcbCoachLines);
}

function renderGssLearnStep(animate, keepReplayAll = false) {
  if (!keepReplayAll) {
    gssLearnState.replayAll = false;
    clearTimeout(gssLearnState.holdTimer);
    gssLearnState.holdTimer = 0;
  }
  computeGssLearnModel();
  updateGssLearnSourceBox();
  const meta = GSS_LEARN_STEPS[gssLearnState.step];
  element('learn-pill').textContent = `Step ${gssLearnState.step + 1} of 5 · ${meta.pill}`;
  element('learn-stage-title').innerHTML = meta.stage;
  element('learn-side-title').textContent = meta.side;
  element('learn-prev').disabled = gssLearnState.step === 0;
  element('learn-next').textContent = gssLearnState.step === GSS_LEARN_STEPS.length - 1 ? 'Open Calculator →' : 'Next Step →';

  renderGssLearnStepper();
  renderGssLearnRightPanel();

  if (animate && gssLearnState.step < 4) startGssLearnStepAnimation(true);
  else {
    gssLearnState.progress = 1;
    paintGssLearnFrame();
    updateGssLearnPlayButtons();
  }
}

function goToGssLearnStep(target) {
  stopGssLearnAnimation();
  if (target >= GSS_LEARN_STEPS.length) {
    applyDraftAndOpenLab({
      expression: gssLearnState.expression,
      a: String(gssLearnState.a),
      b: String(gssLearnState.b),
      tolerance: String(gssLearnState.tolerance),
      goal: gssLearnState.goal,
    }, 'gss');
    return;
  }
  gssLearnState.step = Math.max(0, Math.min(GSS_LEARN_STEPS.length - 1, target));
  if (gssLearnState.step !== 2) gssLearnState.nonUnimodal = false;
  renderGssLearnStep(true);
}

function setGssLearnSource(mode) {
  stopGssLearnAnimation();
  if (mode === 'calc') {
    if (!run || run.result.method !== 'gss') return;
    gssLearnState.sourceMode = 'calc';
    gssLearnState.expression = run.expression;
    gssLearnState.a = run.result.input.a;
    gssLearnState.b = run.result.input.b;
    gssLearnState.tolerance = run.result.input.tolerance;
    gssLearnState.goal = run.result.input.goal;
  } else {
    gssLearnState.sourceMode = 'lecture';
    gssLearnState.expression = GSS_DEFAULT_DRAFT.expression;
    gssLearnState.a = Number(GSS_DEFAULT_DRAFT.a);
    gssLearnState.b = Number(GSS_DEFAULT_DRAFT.b);
    gssLearnState.tolerance = Number(GSS_DEFAULT_DRAFT.tolerance);
    gssLearnState.goal = 'min';
  }
  gssLearnState.chainIdx = 0;
  gssLearnState.quizChoice = null;
  gssLearnState.nonUnimodal = false;
  renderGssLearnStep(true);
}

function openGssLearnView() {
  stopGssLearnAnimation();
  renderGssLearnStep(true);
}

function handleGssLcbJump(jumpIdx) {
  if (activeMethod !== 'gss' || !Number.isFinite(jumpIdx)) return;
  stopGssLearnAnimation();
  const board = element('learn-calc-board');
  gssLearnState.progress = lcbSeekProgressForStep(board, jumpIdx);
  paintGssLearnFrame();
  updateGssLearnPlayButtons();
}

element('learn-speed')?.addEventListener('change', () => {
  if (activeMethod !== 'gss') return;
  gssLearnState.duration = gssLearnStepDuration(gssLearnState.step) / learnSpeedScale();
  if (gssLearnState.playing) {
    gssLearnState.startTime = performance.now() - gssLearnState.progress * gssLearnState.duration;
  }
});

element('learn-calc-board')?.addEventListener('click', ev => {
  if (activeMethod !== 'gss') return;
  const quizBtn = ev.target.closest('[data-lcb-quiz]');
  if (quizBtn) {
    stopGssLearnAnimation();
    gssLearnState.quizChoice = quizBtn.dataset.lcbQuiz;
    renderGssLearnRightPanel();
    gssLearnState.progress = Math.max(gssLearnState.progress, 0.74);
    startGssLearnStepAnimation(false);
    return;
  }
  const target = ev.target.closest('[data-lcb-jump]');
  if (!target) return;
  handleGssLcbJump(Number(target.dataset.lcbJump));
});

element('learn-calc-board')?.addEventListener('keydown', ev => {
  if (activeMethod !== 'gss') return;
  if (ev.key !== 'Enter' && ev.key !== ' ') return;
  const target = ev.target.closest('.lcb-step[data-lcb-jump]');
  if (!target) return;
  ev.preventDefault();
  handleGssLcbJump(Number(target.dataset.lcbJump));
});

