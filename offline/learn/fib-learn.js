const LEARN_STEPS = [
  { short: '1. Interval & F<sub>N+1</sub>', pill: 'Setup & Sequence', stage: 'STEP 1: PICK THE INTERVAL & FIBONACCI TERM', side: 'Formula & controls' },
  { short: '2. Ratios & Reuse Chain', pill: 'Fibonacci Ratios', stage: 'STEP 2: SPLIT & REUSE USING FIBONACCI RATIOS', side: 'Ratio inspector' },
  { short: '3. Compare & Predict', pill: 'Compare & Predict', stage: 'STEP 3: COMPARE <span class="math-sym">f(α)</span> VS. <span class="math-sym">f(β)</span> &amp; ELIMINATE', side: 'Predict & decide' },
  { short: '4. ε₁ Split & Converge', pill: 'Shrink & Converge', stage: 'STEP 4: FINAL <span class="math-sym">ε₁</span> SPLIT &amp; CONVERGENCE', side: 'Convergence summary' },
  { short: '5. Formula Reference', pill: 'Formula Reference', stage: 'STEP 5: FIBONACCI SEARCH METHOD FORMULA REFERENCE', side: 'Quick summary' },
];


const FIB_LEARN_BASE_DURATION = 7600;

const learnState = {
  step: 0,
  sourceMode: 'lecture', // 'lecture' | 'calc'
  expression: PRESETS[0].draft.expression,
  a: Number(PRESETS[0].draft.a),
  b: Number(PRESETS[0].draft.b),
  tolerance: Number(PRESETS[0].draft.tolerance),
  perturbation: Number(PRESETS[0].draft.perturbation),
  chainK: 1,            // Step 2 active iteration in reuse chain
  quizChoice: null,     // Step 3 'left' | 'right' | 'reveal' | null
  nonUnimodal: false,   // Step 3 "When does unimodality fail?" toggle
  epsDemoMode: 'converge', // Step 4 'converge' | 'collide0' | 'split'
  progress: 1,
  playing: false,
  replayAll: false,
  rafId: 0,
  holdTimer: 0,
  startedAt: 0,
  duration: 7600,
  evalFn: null,
  compiledExpr: '',
  result: null,
};

function computeLearnModel() {
  try {
    if (learnState.compiledExpr !== learnState.expression || !learnState.evalFn) {
      learnState.evalFn = compileObjective(learnState.expression).evaluate;
      learnState.compiledExpr = learnState.expression;
    }
    const input = {
      a: learnState.a,
      b: learnState.b,
      tolerance: learnState.tolerance,
      perturbation: learnState.perturbation,
    };
    learnState.result = fibonacciSearch(input, learnState.evalFn);
  } catch {
    learnState.expression = PRESETS[0].draft.expression;
    learnState.a = Number(PRESETS[0].draft.a);
    learnState.b = Number(PRESETS[0].draft.b);
    learnState.tolerance = Number(PRESETS[0].draft.tolerance);
    learnState.perturbation = Number(PRESETS[0].draft.perturbation);
    learnState.sourceMode = 'lecture';
    learnState.evalFn = compileObjective(learnState.expression).evaluate;
    learnState.compiledExpr = learnState.expression;
    learnState.result = fibonacciSearch(
      {
        a: learnState.a,
        b: learnState.b,
        tolerance: learnState.tolerance,
        perturbation: learnState.perturbation,
      },
      learnState.evalFn,
    );
    updateSourceBox();
  }
  const maxK = Math.max(1, learnState.result.steps.length);
  if (learnState.chainK > maxK) learnState.chainK = 1;
}

function stopLearnAnimation() {
  cancelAnimationFrame(learnState.rafId);
  clearTimeout(learnState.holdTimer);
  learnState.rafId = 0;
  learnState.holdTimer = 0;
  learnState.playing = false;
  learnState.replayAll = false;
  updateLearnPlayButtons();
}

function updateLearnPlayButtons() {
  if (activeMethod !== 'fib') return;
  const playBtn = element('learn-play');
  const replayAllBtn = element('learn-replay-all');
  if (!playBtn) return;
  const isSheet = learnState.step === 4;
  playBtn.hidden = isSheet;
  if (replayAllBtn) replayAllBtn.hidden = isSheet;
  if (isSheet) return;
  const active = learnState.playing || learnState.replayAll;
  playBtn.textContent = active
    ? '⏸ Pause'
    : (learnState.progress > 0.01 && learnState.progress < 0.999 ? '▶ Resume' : '↻ Replay Step');
}

function updateSourceBox() {
  const eq = element('learn-source-eq');
  if (eq) eq.innerHTML = formatEquationHtml(learnState.expression);
  element('learn-use-lecture')?.setAttribute('aria-pressed', String(learnState.sourceMode === 'lecture'));
  element('learn-use-calc')?.setAttribute('aria-pressed', String(learnState.sourceMode === 'calc'));
}

function renderLearnStepper() {
  const list = element('learn-stepper');
  const hadFocus = captureLearnFocus(list);
  list.innerHTML = LEARN_STEPS.map((item, idx) => {
    const done = idx < learnState.step;
    const active = idx === learnState.step;
    const icon = done ? '✓' : (active ? '●' : '○');
    return `<li><button type="button" class="stepper-btn${active ? ' is-active' : ''}${done ? ' is-done' : ''}" data-learn-step="${idx}"${active ? ' aria-current="step"' : ''}><span class="stepper-mark" aria-hidden="true">${icon}</span><span>${item.short}</span></button></li>`;
  }).join('');
  restoreLearnFocus(list, `button[data-learn-step="${learnState.step}"]`, hadFocus);
}


function buildTelescopingHtml(N, perturbation, progress) {
  if (N === 0) {
    return `<div class="tele-proof">
      <div class="tele-proof-title">Telescoping Reduction Factor</div>
      <div class="tele-proof-eq">N = 0 &mdash; initial width already &le; &epsilon; (no shrink steps needed)</div>
    </div>`;
  }
  // Slide 16 telescoping cancellation: F_N/F_{N+1} · F_{N-1}/F_N · ... · F_2/F_3 · (1+2ε₁)/2 = (1+2ε₁)/F_{N+1}
  const factors = [];
  if (N >= 2 && N <= 4) {
    for (let k = N; k >= 2; k--) {
      const idx = N - k;
      factors.push({
        num: `F<sub>${k}</sub>`,
        den: `F<sub>${k + 1}</sub>`,
        slashNum: progress > 0.3 + idx * 0.16,
        slashDen: k < N && progress > 0.3 + (idx - 1) * 0.16,
      });
    }
  } else if (N > 4) {
    factors.push({ num: `F<sub>${N}</sub>`, den: `F<sub>${N + 1}</sub>`, slashNum: progress > 0.3, slashDen: false });
    factors.push({ num: `F<sub>${N - 1}</sub>`, den: `F<sub>${N}</sub>`, slashNum: progress > 0.48, slashDen: progress > 0.3 });
    factors.push({ dots: true });
    factors.push({ num: 'F<sub>2</sub>', den: 'F<sub>3</sub>', slashNum: progress > 0.68, slashDen: progress > 0.56 });
  }
  const pCancelFinal = N >= 2 && progress > 0.78;
  const pResult = progress > 0.85;
  const chainHtml = factors.map(item =>
    item.dots
      ? `<span class="tele-dots">&hellip;</span>`
      : learnFractionHtml(item.num, item.den, item.slashNum, item.slashDen)
  ).join('<span class="tele-mul">&middot;</span>');

  return `<div class="tele-proof">
    <div class="tele-proof-title">Telescoping Reduction Factor</div>
    <div class="tele-proof-eq">
      ${chainHtml}${factors.length ? '<span class="tele-mul">&middot;</span>' : ''}${learnFractionHtml('1 + 2&epsilon;<sub>1</sub>', '2', false, pCancelFinal)}
      <span class="tele-eq-res${pResult ? ' is-lit' : ''}">= ${learnFractionHtml('1 + 2&epsilon;<sub>1</sub>', `F<sub>${N + 1}</sub>`)}</span>
    </div>
  </div>`;
}

function renderLearnRightPanel() {
  const { result, a, b, tolerance, perturbation, step: idx } = learnState;
  const { plan, steps, finalInterval, finalWidth } = result;
  const N = plan.count;
  const fTarget = plan.fib[N + 1] ?? 1;
  const threshold = ((b - a) * (1 + 2 * perturbation)) / tolerance;
  const body = element('learn-side-body');

  if (idx === 0) {
    const abRange = learnIntervalRange(a, b, -2, 4);
    const tolRange = learnRangeBounds(tolerance, 0.05, 0.8, 0.01, 1e-6);
    const pertRange = learnRangeBounds(perturbation, 0.01, 0.25, 0.01, 1e-6, 0.49);
    const fmtBound = v => format(v, Math.abs(v) > 0 && Math.abs(v) < 0.01 ? 6 : 2);
    const fmtParam = v => format(v, Math.abs(v) > 0 && Math.abs(v) < 0.01 ? 6 : 2);
    body.innerHTML = `
      <div class="learn-result-box" id="learn-s1-live">
        Target &ge; <strong>${format(threshold, 3)}</strong> &rarr; <span class="nowrap">F<sub>${N + 1}</sub> = <strong>${fTarget}</strong></span> <span class="nowrap">(N = ${N})</span>
      </div>
      <div class="learn-control-group">
        <div class="learn-control-head"><span>Interval [a<sub>0</sub>, b<sub>0</sub>]</span><strong id="learn-ab-val">[${fmtBound(a)}, ${fmtBound(b)}]</strong></div>
        <div class="learn-dual-inputs">
          <label><span>a<sub>0</sub> = <strong id="learn-a-out">${fmtBound(a)}</strong></span><input id="learn-a" type="range" min="${abRange.min}" max="${abRange.max}" step="${abRange.step}" value="${a}"></label>
          <label><span>b<sub>0</sub> = <strong id="learn-b-out">${fmtBound(b)}</strong></span><input id="learn-b" type="range" min="${abRange.min}" max="${abRange.max}" step="${abRange.step}" value="${b}"></label>
        </div>
      </div>
      <div class="learn-control-group">
        <div class="learn-control-head"><label for="learn-tol">Tolerance &epsilon;</label><strong id="learn-tol-out">${fmtParam(tolerance)}</strong></div>
        <input id="learn-tol" type="range" min="${tolRange.min}" max="${tolRange.max}" step="${tolRange.step}" value="${tolerance}">
      </div>
      <div class="learn-control-group">
        <div class="learn-control-head"><label for="learn-pert">&epsilon;<sub>1</sub></label><strong id="learn-pert-out">${fmtParam(perturbation)}</strong></div>
        <input id="learn-pert" type="range" min="${pertRange.min}" max="${pertRange.max}" step="${pertRange.step}" value="${perturbation}">
      </div>
      <p class="form-error" id="learn-s1-warn" role="alert" hidden></p>`;

    const aEl = element('learn-a');
    const bEl = element('learn-b');
    const tolEl = element('learn-tol');
    const pertEl = element('learn-pert');
    const warnEl = element('learn-s1-warn');
    const syncReadouts = () => {
      const r = learnState.result;
      const n = r.plan.count;
      const ft = r.plan.fib[n + 1] ?? 1;
      const th = ((learnState.b - learnState.a) * (1 + 2 * learnState.perturbation)) / learnState.tolerance;
      element('learn-ab-val').textContent = `[${fmtBound(learnState.a)}, ${fmtBound(learnState.b)}]`;
      element('learn-a-out').textContent = fmtBound(learnState.a);
      element('learn-b-out').textContent = fmtBound(learnState.b);
      element('learn-tol-out').textContent = fmtParam(learnState.tolerance);
      element('learn-pert-out').textContent = fmtParam(learnState.perturbation);
      element('learn-s1-live').innerHTML = `Target &ge; <strong>${format(th, 3)}</strong> &rarr; <span class="nowrap">F<sub>${n + 1}</sub> = <strong>${ft}</strong></span> <span class="nowrap">(N = ${n})</span>`;
      if (element('learn-tele-host')) element('learn-tele-host').innerHTML = buildTelescopingHtml(n, learnState.perturbation, 1);
    };
    const onChange = source => {
      stopLearnAnimation();
      let nextA = learnState.a;
      let nextB = learnState.b;
      let nextTol = learnState.tolerance;
      let nextPert = learnState.perturbation;
      if (source === 'a') nextA = Number(aEl.value);
      else if (source === 'b') nextB = Number(bEl.value);
      else if (source === 'tol') nextTol = Number(tolEl.value);
      else if (source === 'pert') nextPert = Number(pertEl.value);

      if (source === 'a' || source === 'b') {
        const minGap = Math.min(0.2, Math.max(abRange.step, (learnState.b - learnState.a) * 0.25));
        if (nextA >= nextB - minGap) {
          if (source === 'a') { nextA = Number((nextB - minGap).toFixed(6)); aEl.value = String(nextA); }
          else { nextB = Number((nextA + minGap).toFixed(6)); bEl.value = String(nextB); }
        }
      }

      let candidate;
      try {
        candidate = fibonacciSearch(
          { a: nextA, b: nextB, tolerance: nextTol, perturbation: nextPert },
          learnState.evalFn,
        );
      } catch (err) {
        aEl.value = String(learnState.a);
        bEl.value = String(learnState.b);
        tolEl.value = String(learnState.tolerance);
        pertEl.value = String(learnState.perturbation);
        syncReadouts();
        if (warnEl) {
          warnEl.textContent = err?.message || 'Outside valid function domain — reverted to previous value.';
          warnEl.hidden = false;
        }
        return;
      }

      if (warnEl) { warnEl.hidden = true; warnEl.textContent = ''; }
      learnState.a = nextA;
      learnState.b = nextB;
      learnState.tolerance = nextTol;
      learnState.perturbation = nextPert;
      learnState.result = candidate;
      learnState.quizChoice = null;
      const maxK = Math.max(1, candidate.steps.length);
      if (learnState.chainK > maxK) learnState.chainK = 1;
      syncReadouts();
      learnState.progress = 1;
      paintLearnFrame();
    };
    aEl.oninput = () => onChange('a');
    bEl.oninput = () => onChange('b');
    tolEl.oninput = () => onChange('tol');
    pertEl.oninput = () => onChange('pert');
  } else if (idx === 1) {
    if (!steps.length) {
      body.innerHTML = `<div class="learn-callout-note">
        <strong>No iterations needed (N = 0)</strong>
        <p>Initial width ${format(b - a)} already satisfies width &le; &epsilon; (${format(tolerance)}) &mdash; lower &epsilon; in Step 1 to inspect Fibonacci ratios.</p>
      </div>`;
      return;
    }
    const k = Math.min(Math.max(1, learnState.chainK), steps.length);
    const sk = steps[k - 1];
    const prevSk = steps[k - 2];
    const reuseIn = reusedPoint(prevSk, sk);
    const chainCount = Math.min(steps.length, 6);

    const kButtons = chainCount > 0
      ? `<div class="learn-k-strip"><span>Watch reuse chain:</span><div class="learn-k-btns" role="group" aria-label="Select iteration in reuse chain">${Array.from({ length: chainCount }, (_, i) =>
          `<button type="button" class="k-pill${i + 1 === k ? ' is-active' : ''}" data-chain-k="${i + 1}" aria-pressed="${i + 1 === k}">k=${i + 1}</button>`
        ).join('')}</div></div>`
      : '';

    body.innerHTML = `
      ${kButtons}
      <div class="learn-callout-note">
        <strong>Sequence generator (0 &le; p<sub>k</sub> &le; 1/2)</strong>
        <div class="learn-gen-eq">p<sub>k+1</sub> = 1 &minus; ${learnFractionHtml('p<sub>k</sub>', '1 &minus; p<sub>k</sub>')}</div>
        <p>${reuseIn
          ? `Notice <strong>x = ${format(reuseIn.value)}</strong> stayed fixed on the curve and became step ${k}'s <strong>${reuseIn.to === 'alpha' ? 'α' : 'β'}</strong> — zero extra evaluation!`
          : 'Click k = 1, 2, 3 above to watch a kept interior point carry over without moving.'}</p>
      </div>
      <div class="learn-gss-card">
        <strong>Fibonacci vs. Golden Section (GSS)</strong>
        <div class="learn-gss-row"><span>GSS (constant)</span><code>0.382 → 0.382 → 0.382</code></div>
        <div class="learn-gss-row is-fib"><span>Fibonacci (adaptive)</span><code>${steps.slice(0, 4).map(s => format(s.ratio, 3)).join(' → ')}</code></div>
      </div>`;

    for (const btn of body.querySelectorAll('[data-chain-k]')) {
      btn.onclick = () => {
        const hadFocus = captureLearnFocus(body);
        const nextK = Number(btn.dataset.chainK);
        stopLearnAnimation();
        learnState.chainK = nextK;
        renderLearnRightPanel();
        restoreLearnFocus(body, `[data-chain-k="${nextK}"]`, hadFocus);
        startLearnStepAnimation(true);
      };
    }
  } else if (idx === 2) {
    const s1 = steps[0];
    if (learnState.nonUnimodal) {
      body.innerHTML = `
        <div class="learn-warn-card">
          <strong>⚠ Non-unimodal curve (2 valleys!)</strong>
          <p>Fibonacci Search evaluates <strong>α</strong> and <strong>β</strong> and sees <code class="nowrap">f(α) &gt; f(β)</code>, so it discards the left interval — accidentally throwing away the deeper global minimum!</p>
        </div>
        <div class="learn-callout-note">
          <strong>Key takeaway:</strong> Unimodality (one single valley on <code class="nowrap">[a<sub>0</sub>, b<sub>0</sub>]</code>) guarantees the discarded wing can never hide the true minimizer.
        </div>
        <button class="button primary" id="learn-toggle-unimodal" type="button">← Return to unimodal example</button>`;
      element('learn-toggle-unimodal').onclick = () => {
        const hadFocus = captureLearnFocus(body);
        stopLearnAnimation();
        learnState.nonUnimodal = false;
        learnState.quizChoice = null;
        renderLearnRightPanel();
        restoreLearnFocus(body, '#learn-toggle-unimodal', hadFocus);
        startLearnStepAnimation(true);
      };
    } else if (!s1) {
      body.innerHTML = `<div class="learn-callout-note">Starting width ${format(b - a)} already satisfies width &le; &epsilon; (${format(tolerance)}). Decrease &epsilon; in Step 1 to compare points.</div>`;
    } else {
      const reuse12 = reusedPoint(s1, steps[1]);
      const keepLeft = s1.decision !== 'right';
      const correctSide = keepLeft ? 'right' : 'left';
      const answered = learnState.quizChoice !== null;
      const isRight = learnState.quizChoice === correctSide;
      const cmp = { left: '<', right: '>', tie: '=' }[s1.decision];

      let feedbackHtml = '';
      if (learnState.quizChoice === 'reveal') {
        feedbackHtml = `<div class="quiz-feedback is-ok" role="status" aria-live="polite">f(&alpha;) ${cmp} f(&beta;) &rarr; Discard <strong>${keepLeft ? '[&beta;, b<sub>0</sub>]' : '[a<sub>0</sub>, &alpha;]'}</strong>, keep <strong>${interval(s1.after)}</strong>${reuse12 ? `, reuse ${keepLeft ? 'α as new β' : 'β as new α'}` : ''}.</div>`;
      } else if (answered) {
        feedbackHtml = isRight
          ? `<div class="quiz-feedback is-ok" role="status" aria-live="polite">✓ Correct! Since f(&alpha;) ${cmp} f(&beta;), the minimizer cannot lie ${keepLeft ? 'right of β' : 'left of α'}. Keep ${interval(s1.after)}.</div>`
          : `<div class="quiz-feedback is-wrong" role="status" aria-live="polite">× Not quite — compare the heights: <strong>${keepLeft ? 'f(α)' : 'f(β)'}</strong> is lower, so we keep the side containing ${keepLeft ? 'α' : 'β'} and discard the other side.</div>`;
      }

      body.innerHTML = `
        <div class="learn-eval-grid">
          <div class="learn-eval-card${answered && keepLeft ? ' is-kept' : ''}">
            <div class="learn-eval-head"><span>f(&alpha;)</span>${answered && keepLeft && reuse12 ? '<span class="reuse-chip">reused</span>' : ''}</div>
            <div class="learn-eval-val"><strong>${format(s1.fAlpha, 4)}</strong></div>
          </div>
          <div class="learn-eval-card${answered && !keepLeft ? ' is-kept' : ''}">
            <div class="learn-eval-head"><span>f(&beta;)</span>${answered && !keepLeft && reuse12 ? '<span class="reuse-chip">reused</span>' : ''}</div>
            <div class="learn-eval-val"><strong>${format(s1.fBeta, 4)}</strong></div>
          </div>
        </div>
        <div class="learn-quiz-card">
          <strong>Your turn: Which side do we discard?</strong>
          <div class="learn-quiz-btns" role="group" aria-label="Select interval to discard">
            <button class="button secondary${learnState.quizChoice === 'left' ? (correctSide === 'left' ? ' is-correct' : ' is-wrong') : ''}" type="button" data-quiz="left" aria-pressed="${learnState.quizChoice === 'left'}">Discard Left [a₀, α]</button>
            <button class="button secondary${learnState.quizChoice === 'right' ? (correctSide === 'right' ? ' is-correct' : ' is-wrong') : ''}" type="button" data-quiz="right" aria-pressed="${learnState.quizChoice === 'right'}">Discard Right [β, b₀]</button>
          </div>
          ${feedbackHtml || '<p class="quiz-hint">Click a side above to test your intuition — then watch the elimination wipe!</p>'}
        </div>
        <button class="button secondary learn-fail-btn" id="learn-toggle-unimodal" type="button">⚠ See when unimodality fails</button>`;

      for (const btn of body.querySelectorAll('[data-quiz]')) {
        btn.onclick = () => {
          const hadFocus = captureLearnFocus(body);
          const choice = btn.dataset.quiz;
          stopLearnAnimation();
          learnState.quizChoice = choice;
          renderLearnRightPanel();
          restoreLearnFocus(body, `[data-quiz="${choice}"]`, hadFocus);
          learnState.progress = Math.max(learnState.progress, 0.72);
          startLearnStepAnimation(false);
        };
      }
      element('learn-toggle-unimodal').onclick = () => {
        const hadFocus = captureLearnFocus(body);
        stopLearnAnimation();
        learnState.nonUnimodal = true;
        renderLearnRightPanel();
        restoreLearnFocus(body, '#learn-toggle-unimodal', hadFocus);
        startLearnStepAnimation(true);
      };
    }
  } else if (idx === 3) {
    const mid = finalInterval.a + (finalInterval.b - finalInterval.a) / 2;
    const width0 = b - a;
    const mode = learnState.epsDemoMode;

    body.innerHTML = `
      <div class="learn-eps-card">
        <strong>Interactive ε₁ Playground</strong>
        <div class="learn-eps-btns" role="group" aria-label="Epsilon-1 demonstration mode">
          <button class="k-pill${mode === 'converge' ? ' is-active' : ''}" type="button" data-eps-mode="converge" aria-pressed="${mode === 'converge'}">Full Shrink</button>
          <button class="k-pill${mode === 'collide0' ? ' is-active' : ''}" type="button" data-eps-mode="collide0" aria-pressed="${mode === 'collide0'}">ε₁ = 0 (Collides!)</button>
          <button class="k-pill${mode === 'split' ? ' is-active' : ''}" type="button" data-eps-mode="split" aria-pressed="${mode === 'split'}">ε₁ = ${format(perturbation)} (Split)</button>
        </div>
        <p class="learn-pert-note">${mode === 'collide0'
          ? 'At iteration N, p<sub>N</sub> = 1 − F<sub>1</sub>/F<sub>2</sub> = <strong>1/2</strong>. Both points land at the exact same midpoint — impossible to compare!'
          : mode === 'split'
            ? `Using p<sub>N</sub> = 1/2 − ε<sub>1</sub> = <strong>${format(0.5 - perturbation, 3)}</strong> moves α<sub>N</sub> and β<sub>N</sub> apart by ε<sub>1</sub> to each side so we can compare them.`
            : `Width shrinks from ${format(width0)} down to <strong>${format(finalWidth, 4)} ≤ ε (${format(tolerance)})</strong> in N = ${N} iterations.`}</p>
      </div>
      <div class="learn-result-card">
        <span class="learn-mini-kicker">RESULT</span>
        <div class="learn-result-box">Minimizer x* &approx; (a + b) / 2 = <strong>${format(mid, 4)}</strong></div>
        <div class="learn-result-box">Final bracket <strong>${interval(finalInterval)}</strong> &middot; width ${format(finalWidth, 4)} &le; &epsilon;</div>
      </div>`;

    for (const btn of body.querySelectorAll('[data-eps-mode]')) {
      btn.onclick = () => {
        const hadFocus = captureLearnFocus(body);
        const nextMode = btn.dataset.epsMode;
        stopLearnAnimation();
        learnState.epsDemoMode = nextMode;
        renderLearnRightPanel();
        restoreLearnFocus(body, `[data-eps-mode="${nextMode}"]`, hadFocus);
        startLearnStepAnimation(true);
      };
    }
  } else {
    // Step 5: Exam Cheat Sheet sidebar
    const mid = finalInterval.a + (finalInterval.b - finalInterval.a) / 2;
    body.innerHTML = `
      <div class="learn-result-card">
        <span class="learn-mini-kicker">CURRENT WORKED EXAMPLE</span>
        <div class="learn-result-eq">${formatEquationHtml(learnState.expression)}</div>
        <div class="learn-result-box">[a<sub>0</sub>, b<sub>0</sub>] = ${interval({ a, b })} &middot; &epsilon; = ${format(tolerance)} &middot; &epsilon;<sub>1</sub> = ${format(perturbation)}</div>
        <div class="learn-result-box">F<sub>${N + 1}</sub> = <strong>${fTarget}</strong> &rarr; N = <strong>${N}</strong> &middot; Final <strong>${interval(finalInterval)}</strong></div>
        <div class="learn-result-box">Minimizer x* &approx; <strong>${format(mid, 4)}</strong></div>
      </div>`;
  }
}

function paintLearnFrame() {
  const { result, a, b, tolerance, perturbation, step: idx, progress } = learnState;
  const { plan, steps, finalInterval, finalWidth } = result;
  const N = plan.count;
  const svgWrap = element('learn-svg-wrap');
  const svg = element('learn-svg');
  const sub = element('learn-sub');
  renderFibLearnCalcBoard();

  // Step 5: Exam Cheat Sheet view (replaces SVG with crisp Cambria Math reference cards)
  if (idx === 4) {
    svgWrap.hidden = true;
    const fTarget = plan.fib[N + 1] ?? 1;
    const mid = finalInterval.a + (finalInterval.b - finalInterval.a) / 2;
    sub.innerHTML = `<div class="cheat-grid">
      <div class="cheat-card">
        <span class="cheat-num">1</span>
        <div>
          <h3>Fibonacci Sequence</h3>
          <div class="cheat-math">F<sub>0</sub> = 1, &nbsp;F<sub>1</sub> = 1, &nbsp;F<sub>n</sub> = F<sub>n&minus;1</sub> + F<sub>n&minus;2</sub></div>
          <p>Start at <code class="nowrap">F<sub>0</sub> = F<sub>1</sub> = 1</code>: ${plan.fib.slice(0, 7).join(', ')}${plan.fib.length > 7 ? ', …' : ''}.</p>
        </div>
      </div>
      <div class="cheat-card">
        <span class="cheat-num">2</span>
        <div>
          <h3>Plan Iteration Count N</h3>
          <div class="cheat-math">(b<sub>0</sub> &minus; a<sub>0</sub>)${learnFractionHtml('1 + 2&epsilon;<sub>1</sub>', 'F<sub>N+1</sub>')} &le; &epsilon; &nbsp;&hArr;&nbsp; F<sub>N+1</sub> &ge; ${learnFractionHtml('(b<sub>0</sub> &minus; a<sub>0</sub>)(1 + 2&epsilon;<sub>1</sub>)', '&epsilon;')}</div>
          <p>Pick the smallest index <code class="nowrap">N + 1</code> meeting the bound (here <code class="nowrap">F<sub>${N + 1}</sub> = ${fTarget} &rarr; N = ${N}</code>).</p>
        </div>
      </div>
      <div class="cheat-card">
        <span class="cheat-num">3</span>
        <div>
          <h3>Ratio Schedule &amp; Sequence Generator</h3>
          <div class="cheat-math">p<sub>k</sub> = 1 &minus; ${learnFractionHtml('F<sub>N&minus;(k&minus;1)</sub>', 'F<sub>N&minus;(k&minus;2)</sub>')} &nbsp;&nbsp;(0 &le; p<sub>k</sub> &le; ${learnFractionHtml('1', '2')}), &nbsp;&nbsp;p<sub>k+1</sub> = 1 &minus; ${learnFractionHtml('p<sub>k</sub>', '1 &minus; p<sub>k</sub>')}</div>
          <p>Guarantees one interior point carries over into the next iteration — only <strong>1 new evaluation</strong> per step.</p>
        </div>
      </div>
      <div class="cheat-card">
        <span class="cheat-num">4</span>
        <div>
          <h3>Final Iteration &epsilon;<sub>1</sub></h3>
          <div class="cheat-math">p<sub>N</sub> = ${learnFractionHtml('1', '2')} &minus; &epsilon;<sub>1</sub> &nbsp;&nbsp;(&epsilon;<sub>1</sub> &gt; 0 small)</div>
          <p>Without <code class="nowrap">&epsilon;<sub>1</sub></code>, <code class="nowrap">1 &minus; F<sub>1</sub>/F<sub>2</sub> = 1/2</code> makes &alpha;<sub>N</sub> and &beta;<sub>N</sub> coincide at a single midpoint.</p>
        </div>
      </div>
      <div class="cheat-card">
        <span class="cheat-num">5</span>
        <div>
          <h3>Trial Points, Elimination &amp; Stopping Rule</h3>
          <div class="cheat-math">&alpha;<sub>k</sub> = a + p<sub>k</sub>(b &minus; a), &nbsp;&nbsp;&beta;<sub>k</sub> = b &minus; p<sub>k</sub>(b &minus; a)</div>
          <p>If <code class="nowrap">f(&alpha;) &lt; f(&beta;)</code> retain <code class="nowrap">[a, &beta;]</code>; else retain <code class="nowrap">[&alpha;, b]</code>. Check <code class="nowrap">Width &le; &epsilon;</code> (<strong>STOP</strong> vs <strong>CONTINUE</strong>). Estimate <code class="nowrap">x* &approx; (a+b)/2 = ${format(mid, 4)}</code>.</p>
        </div>
      </div>
    </div>`;
    return;
  }

  const split = element('learn-stage-split');
  const showSvg = Boolean(svgWrap && !svgWrap.hidden && (!split || split.dataset.learnView !== 'calc'));

  const isEpsZoom = idx === 3 && (learnState.epsDemoMode === 'collide0' || learnState.epsDemoMode === 'split');
  const activeEval = idx === 2 && learnState.nonUnimodal ? NON_UNIMODAL_FN : learnState.evalFn;
  const lastStepZoom = isEpsZoom ? steps.at(-1) : null;
  const activeA = idx === 2 && learnState.nonUnimodal
    ? 0
    : isEpsZoom
      ? (lastStepZoom ? lastStepZoom.before.a : a)
      : a;
  const activeB = idx === 2 && learnState.nonUnimodal
    ? 2
    : isEpsZoom
      ? (lastStepZoom ? lastStepZoom.before.b : b)
      : b;

  const m = showSvg ? learnPlotMetrics(activeEval, activeA, activeB) : null;
  const { left = 54, right = 608, top = 22, bottom = 248, plotW = 554, plotH = 226, toX = x => x, toY = y => y, curvePath = '' } = m || {};
  const { defs = '', baseBg = '', axes = '' } = m ? learnSvgChrome(m) : {};

  const xA = showSvg ? toX(activeA) : left;
  const xB = showSvg ? toX(activeB) : right;

  if (idx === 0) {
    if (showSvg) {
      const fTarget = plan.fib[N + 1] ?? 1;
      svg.setAttribute('aria-label', `Fibonacci Search Step 1: Initial interval [${format(a, 2)}, ${format(b, 2)}] and planned F_${N + 1} = ${fTarget} for N = ${N} iterations`);
      const pBracket = easeOutCubic(clamp01(progress / 0.4));
      const cx = (xA + xB) / 2;
      const curL = lerp(cx, xA, pBracket);
      const curR = lerp(cx, xB, pBracket);

      svg.innerHTML = `${defs}${baseBg}
        <rect class="keep-fill" x="${curL}" y="${top}" width="${Math.max(0, curR - curL)}" height="${plotH}" opacity="${pBracket}"/>
        <line class="bound-tick" x1="${xA}" x2="${xA}" y1="${top}" y2="${bottom}" opacity="${pBracket}"/>
        <line class="bound-tick" x1="${xB}" x2="${xB}" y1="${top}" y2="${bottom}" opacity="${pBracket}"/>
        <path class="objective-curve" d="${curvePath}" clip-path="url(#learn-clip)"/>
        ${axes}
        <text class="learn-axis-pt" x="${xA}" y="${bottom + 18}" text-anchor="middle" opacity="${pBracket}">a₀ = ${format(a, 2)}</text>
        <text class="learn-axis-pt" x="${xB}" y="${bottom + 18}" text-anchor="middle" opacity="${pBracket}">b₀ = ${format(b, 2)}</text>`;
    }
    sub.innerHTML = '';
  } else if (idx === 1) {
    if (!steps.length) {
      if (showSvg) {
        svg.setAttribute('aria-label', `Fibonacci Search Step 2: Initial interval [${format(a, 2)}, ${format(b, 2)}] already satisfies width <= epsilon (N = 0)`);
        svg.innerHTML = `${defs}${baseBg}
          <rect class="keep-fill" x="${xA}" y="${top}" width="${Math.max(0, xB - xA)}" height="${plotH}"/>
          <line class="bound-tick" x1="${xA}" x2="${xA}" y1="${top}" y2="${bottom}"/>
          <line class="bound-tick" x1="${xB}" x2="${xB}" y1="${top}" y2="${bottom}"/>
          <path class="objective-curve" d="${curvePath}" clip-path="url(#learn-clip)"/>
          ${axes}
          <text class="learn-axis-pt" x="${xA}" y="${bottom + 18}" text-anchor="middle">a₀ = ${format(a, 2)}</text>
          <text class="learn-axis-pt" x="${xB}" y="${bottom + 18}" text-anchor="middle">b₀ = ${format(b, 2)}</text>`;
      }
      sub.innerHTML = `<p class="learn-caption-bar">Initial width already satisfies width &le; &epsilon; &mdash; lower &epsilon; in Step 1 to inspect Fibonacci ratios.</p>`;
      return;
    }
    const k = Math.min(Math.max(1, learnState.chainK), steps.length);
    const sk = steps[k - 1];
    const prevSk = steps[k - 2];
    const reuseIn = reusedPoint(prevSk, sk);
    const curBefore = sk.before;
    const pBars = easeOutCubic(clamp01((progress - 0.45) / 0.55));
    let xCurA = left;
    let xCurB = right;
    let alphaX = left + sk.ratio * (right - left);
    let betaX = right - sk.ratio * (right - left);

    if (showSvg) {
      svg.setAttribute('aria-label', `Fibonacci Search Step 2: Ratio split and point reuse at iteration k = ${k}`);
      xCurA = toX(curBefore.a);
      xCurB = toX(curBefore.b);
      const alphaVal = sk.alpha;
      const betaVal = sk.beta;
      alphaX = toX(alphaVal);
      betaX = toX(betaVal);
      const alphaY = toY(sk.fAlpha);
      const betaY = toY(sk.fBeta);

      const slideA = reuseIn?.to === 'alpha' ? 1 : easeInOutCubic(clamp01(progress / 0.52));
      const slideB = reuseIn?.to === 'beta' ? 1 : easeInOutCubic(clamp01((progress - (reuseIn ? 0 : 0.1)) / 0.52));
      const curAVal = lerp(curBefore.a, alphaVal, slideA);
      const curBVal = lerp(curBefore.b, betaVal, slideB);
      const curAX = toX(curAVal);
      const curBX = toX(curBVal);
      const safeY = (xv, fb) => {
        const y = safeLearnEval(activeEval, xv, NaN);
        return Number.isFinite(y) ? Math.max(top - 12, Math.min(bottom + 12, toY(y))) : fb;
      };
      const curAY = slideA >= 0.999 ? alphaY : safeY(curAVal, alphaY);
      const curBY = slideB >= 0.999 ? betaY : safeY(curBVal, betaY);
      const glideA = reuseIn?.to === 'alpha' ? '' : `<path class="glide-trail alpha" d="${learnCurveSegment(activeEval, curBefore.a, curAVal, toX, toY, top, bottom)}" clip-path="url(#learn-clip)" opacity="${(1 - pBars * 0.7) * 0.65}"/>`;
      const glideB = reuseIn?.to === 'beta' ? '' : `<path class="glide-trail beta" d="${learnCurveSegment(activeEval, curBefore.b, curBVal, toX, toY, top, bottom)}" clip-path="url(#learn-clip)" opacity="${(1 - pBars * 0.7) * 0.65}"/>`;

      const reuseTag = reuseIn
        ? `<g opacity="${clamp01(progress * 2 + 0.3)}">
            <rect class="learn-pill-bg" x="${Math.max(left + 4, Math.min(right - 102, (reuseIn.to === 'alpha' ? alphaX : betaX) - 49))}" y="${Math.max(top + 6, (reuseIn.to === 'alpha' ? alphaY : betaY) - 34)}" width="98" height="20" rx="3"/>
            <text class="learn-pill-text" x="${Math.max(left + 53, Math.min(right - 53, (reuseIn.to === 'alpha' ? alphaX : betaX)))}" y="${Math.max(top + 20, (reuseIn.to === 'alpha' ? alphaY : betaY) - 20)}" text-anchor="middle">↻ pinned x=${format(reuseIn.value)}</text>
          </g>`
        : '';

      svg.innerHTML = `${defs}${baseBg}
        <rect class="keep-fill" x="${xCurA}" y="${top}" width="${Math.max(0, xCurB - xCurA)}" height="${plotH}"/>
        <line class="bound-tick" x1="${xCurA}" x2="${xCurA}" y1="${top}" y2="${bottom}"/>
        <line class="bound-tick" x1="${xCurB}" x2="${xCurB}" y1="${top}" y2="${bottom}"/>
        <line class="guide alpha" x1="${curAX}" x2="${curAX}" y1="${curAY}" y2="${bottom}" opacity="${reuseIn?.to === 'alpha' ? 0.85 : clamp01(slideA * 2) * 0.72}"/>
        <line class="guide beta" x1="${curBX}" x2="${curBX}" y1="${curBY}" y2="${bottom}" opacity="${reuseIn?.to === 'beta' ? 0.85 : clamp01(slideB * 2) * 0.72}"/>
        <path class="objective-curve" d="${curvePath}" clip-path="url(#learn-clip)"/>
        ${glideA}${glideB}
        ${axes}
        <circle class="trial-point alpha${reuseIn?.to === 'alpha' ? ' winner' : ''}" cx="${curAX}" cy="${curAY}" r="5.5" opacity="${reuseIn?.to === 'alpha' ? 1 : clamp01(slideA * 4)}"/>
        <circle class="trial-point beta${reuseIn?.to === 'beta' ? ' winner' : ''}" cx="${curBX}" cy="${curBY}" r="5.5" opacity="${reuseIn?.to === 'beta' ? 1 : clamp01(slideB * 4)}"/>
        ${reuseTag}
        <text class="learn-axis-pt" x="${xCurA}" y="${bottom + 18}" text-anchor="middle">a</text>
        <text class="learn-axis-pt accent-fill" x="${alphaX}" y="${bottom + 18}" text-anchor="middle" opacity="${clamp01(slideA * 1.4)}">α</text>
        <text class="learn-axis-pt beta-fill" x="${betaX}" y="${bottom + 18}" text-anchor="middle" opacity="${clamp01(slideB * 1.4)}">β</text>
        <text class="learn-axis-pt" x="${xCurB}" y="${bottom + 18}" text-anchor="middle">b</text>`;
    }

    const j = N - k + 2;
    const isFinal = sk.final;
    const fTotal = !isFinal && j >= 2 ? plan.fib[j] : 2;
    const fBig = !isFinal && j >= 2 ? plan.fib[j - 1] : 1;
    const fSmall = !isFinal && j >= 2 ? plan.fib[j - 2] : 1;
    const fNextSmall = !isFinal && j >= 3 ? plan.fib[j - 3] : 1;
    const brace = (x1, x2, y, down) => {
      const mx = (x1 + x2) / 2;
      const d = down ? 5 : -5;
      if (x2 - x1 < 16) return `M${x1} ${y}H${x2}`;
      return `M${x1} ${y - d} Q${x1} ${y} ${x1 + 5} ${y} H${mx - 5} Q${mx} ${y} ${mx} ${y + d} Q${mx} ${y} ${mx + 5} ${y} H${x2 - 5} Q${x2} ${y} ${x2} ${y - d}`;
    };
    const barW1 = Math.max(0, (alphaX - xCurA) * pBars);
    const barW2 = Math.max(0, (xCurB - alphaX) * pBars);
    const midInnerW = Math.max(0, (betaX - alphaX) * pBars);
    const rightInnerW = Math.max(0, (xCurB - betaX) * pBars);

    sub.innerHTML = `<svg class="learn-ratio-svg" viewBox="0 0 640 100" role="img" aria-label="Proportional Fibonacci interval split">
      <g opacity="${pBars}">
        <rect class="ratio-bar-soft" x="${xCurA}" y="12" width="${barW1}" height="26"/>
        <rect class="ratio-bar-mid" x="${alphaX}" y="12" width="${barW2}" height="26"/>
        <path class="ratio-brace" d="${brace(xCurA, alphaX, 10, false)}"/>
        <path class="ratio-brace" d="${brace(alphaX, xCurB, 10, false)}"/>
        <text class="ratio-num" x="${(xCurA + alphaX) / 2}" y="29" text-anchor="middle">${isFinal ? '0.5−ε₁' : fSmall}</text>
        <text class="ratio-num" x="${(alphaX + xCurB) / 2}" y="29" text-anchor="middle">${isFinal ? '0.5+ε₁' : fBig}</text>

        <rect class="ratio-bar-soft" x="${xCurA}" y="42" width="${Math.max(0, (betaX - xCurA) * pBars)}" height="22"/>
        <rect class="ratio-bar-strong" x="${alphaX}" y="42" width="${midInnerW}" height="22"/>
        <rect class="ratio-bar-soft" x="${betaX}" y="42" width="${rightInnerW}" height="22"/>
        <text class="ratio-num small" x="${(alphaX + betaX) / 2}" y="57" text-anchor="middle">${isFinal ? '2ε₁' : fNextSmall}</text>
        <text class="ratio-num small" x="${(betaX + xCurB) / 2}" y="57" text-anchor="middle">${isFinal ? '0.5−ε₁' : fSmall}</text>

        <path class="ratio-brace" d="${brace(xCurA, xCurB, 74, true)}"/>
        <text class="ratio-num" x="${(xCurA + xCurB) / 2}" y="93" text-anchor="middle">${isFinal ? `Iteration ${k} (final ε₁ split)` : `Iteration ${k}: F${toSubscript(j)} = ${fTotal}`}</text>
      </g>
    </svg>`;
  } else if (idx === 2) {
    if (learnState.nonUnimodal) {
      const nuAlpha = 0.75;
      const nuBeta = 1.25;
      const fA = safeLearnEval(activeEval, nuAlpha, 0);
      const fB = safeLearnEval(activeEval, nuBeta, 0);
      const keepLeft = fA <= fB;
      let missX = keepLeft ? 1.85 : 0.28;
      if (showSvg) {
        svg.setAttribute('aria-label', 'Fibonacci Search Step 3: Non-unimodal two-valley curve showing how discarding [0, alpha] misses the global minimum');
        const xAl = toX(nuAlpha);
        const xBe = toX(nuBeta);
        const yAl = toY(fA);
        const yBe = toY(fB);
        const pWipe = easeInOutCubic(clamp01((progress - 0.3) / 0.45));
        const keepL = keepLeft ? xA : lerp(xA, xAl, pWipe);
        const keepR = keepLeft ? lerp(xB, xBe, pWipe) : xB;
        const discL = keepLeft ? xBe : lerp(xAl, xA, pWipe);
        const discR = keepLeft ? lerp(xBe, xB, pWipe) : xAl;
        let missY = safeLearnEval(activeEval, missX, 0);
        const sStart = keepLeft ? nuBeta : activeA;
        const sEnd = keepLeft ? activeB : nuAlpha;
        for (let i = 0; i <= 80; i++) {
          const tx = sStart + ((sEnd - sStart) * i) / 80;
          const ty = safeLearnEval(activeEval, tx, Infinity);
          if (ty < missY) { missY = ty; missX = tx; }
        }
        const xMiss = toX(missX);
        const yMiss = toY(missY);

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
          <circle class="trial-point alpha" cx="${xAl}" cy="${yAl}" r="5"/>
          <circle class="trial-point beta" cx="${xBe}" cy="${yBe}" r="5"/>
          <g opacity="${easeOutCubic(clamp01((progress - 0.65) / 0.35))}">
            <circle class="miss-dot" cx="${xMiss}" cy="${yMiss}" r="6.5"/>
            <rect class="miss-pill-bg" x="${Math.min(right - 134, Math.max(left + 4, xMiss - 18))}" y="${Math.max(top + 8, yMiss - 32)}" width="130" height="20" rx="3"/>
            <text class="miss-pill-text" x="${Math.min(right - 69, Math.max(left + 69, xMiss + 47))}" y="${Math.max(top + 22, yMiss - 18)}" text-anchor="middle">⚠ Missed global min!</text>
          </g>
          <text class="learn-axis-pt" x="${xA}" y="${bottom + 18}" text-anchor="middle">a₀</text>
          <text class="learn-axis-pt accent-fill" x="${xAl}" y="${bottom + 18}" text-anchor="middle">α</text>
          <text class="learn-axis-pt beta-fill" x="${xBe}" y="${bottom + 18}" text-anchor="middle">β</text>
          <text class="learn-axis-pt" x="${xB}" y="${bottom + 18}" text-anchor="middle">b₀</text>`;
      }

      sub.innerHTML = `<p class="learn-caption-bar is-warn">Because f(α) = ${format(fA, 3)} &gt; f(β) = ${format(fB, 3)}, Fibonacci Search discards [0, α] — throwing away the true global minimum at x ≈ ${format(missX, 2)}!</p>`;
      return;
    }

    const s1 = steps[0];
    if (!s1) {
      if (showSvg) {
        svg.setAttribute('aria-label', 'Fibonacci Search Step 3: Compare f(alpha) versus f(beta) and eliminate interval');
        svg.innerHTML = `${defs}${baseBg}<path class="objective-curve" d="${curvePath}" clip-path="url(#learn-clip)"/>${axes}`;
      }
      sub.innerHTML = `<p class="learn-caption-bar">Starting width ${format(b - a)} already meets tolerance &epsilon; = ${format(tolerance)}.</p>`;
      return;
    }
    const reuse12 = reusedPoint(s1, steps[1]);
    const keepLeft = s1.decision !== 'right';
    const correctSide = keepLeft ? 'right' : 'left';
    const showElim = learnState.quizChoice === correctSide || learnState.quizChoice === 'reveal';

    if (showSvg) {
      svg.setAttribute('aria-label', 'Fibonacci Search Step 3: Compare f(alpha) versus f(beta) and eliminate interval');
      const xAlpha = toX(s1.alpha);
      const xBeta = toX(s1.beta);
      const yAlpha = toY(s1.fAlpha);
      const yBeta = toY(s1.fBeta);
      const pBadge = easeOutCubic(clamp01(progress / 0.35));
      const pWipe = showElim ? easeInOutCubic(clamp01((progress - 0.25) / 0.45)) : 0;
      const pReuse = showElim ? easeOutCubic(clamp01((progress - 0.65) / 0.35)) : 0;

      const keepL = keepLeft ? xA : lerp(xA, xAlpha, pWipe);
      const keepR = keepLeft ? lerp(xB, xBeta, pWipe) : xB;
      const discL = keepLeft ? xBeta : lerp(xAlpha, xA, pWipe);
      const discR = keepLeft ? lerp(xBeta, xB, pWipe) : xAlpha;

      const cmp = { left: '<', right: '>', tie: '=' }[s1.decision];
      const badgeStr = `${format(s1.fAlpha, 4)} ${cmp} ${format(s1.fBeta, 4)}`;
      const badgeW = Math.max(106, Math.round(badgeStr.length * 7.2 + 20));
      const badgeX = Math.max(left + badgeW / 2 + 4, Math.min(right - badgeW / 2 - 4, (xAlpha + xBeta) / 2));
      const badgeY = Math.max(top + 14, Math.min(bottom - 72, Math.min(yAlpha, yBeta) - 42));

      const keptX = keepLeft ? xAlpha : xBeta;
      const keptRole = keepLeft ? 'new β' : 'new α';
      const calloutDir = keptX > (left + right) / 2 ? -1 : 1;
      const pillX = Math.max(left + 62, Math.min(right - 62, keptX + calloutDir * 72));
      const pillY = bottom - 36;

      const [pyA, pyB] = decollideLearnYPills(yAlpha, yBeta);

      svg.innerHTML = `${defs}
        <clipPath id="learn-keep-clip"><rect x="${keepL}" y="${top}" width="${Math.max(0, keepR - keepL)}" height="${plotH}"/></clipPath>
        ${baseBg}
        <rect class="keep-fill" x="${keepL}" y="${top}" width="${Math.max(0, keepR - keepL)}" height="${plotH}"/>
        <g opacity="${pWipe > 0 ? 1 : 0}">
          <rect class="discard-fill" x="${discL}" y="${top}" width="${Math.max(0, discR - discL)}" height="${plotH}"/>
          <rect x="${discL}" y="${top}" width="${Math.max(0, discR - discL)}" height="${plotH}" fill="url(#learn-discard-hatch)"/>
        </g>
        <line class="bound-tick" x1="${xA}" x2="${xA}" y1="${top}" y2="${bottom}"/>
        <line class="bound-tick" x1="${xB}" x2="${xB}" y1="${top}" y2="${bottom}"/>
        <line class="y-guide alpha" x1="${xAlpha}" x2="${left}" y1="${yAlpha}" y2="${yAlpha}" opacity="${pBadge * 0.65}"/>
        <line class="y-guide beta" x1="${xBeta}" x2="${left}" y1="${yBeta}" y2="${yBeta}" opacity="${pBadge * 0.65}"/>
        <path class="objective-curve-dim" d="${curvePath}" clip-path="url(#learn-clip)" opacity="${pWipe > 0 ? lerp(0.95, 0.25, pWipe) : 0}"/>
        <path class="objective-curve" d="${curvePath}" clip-path="url(#learn-keep-clip)"/>
        ${axes}
        ${learnYPillMarkup('alpha', pyA, s1.fAlpha, pBadge, left, top, bottom, 2)}
        ${learnYPillMarkup('beta', pyB, s1.fBeta, pBadge, left, top, bottom, 2)}
        <circle class="trial-point alpha" cx="${xAlpha}" cy="${yAlpha}" r="5.5" opacity="${keepLeft ? 1 : lerp(1, 0.35, pWipe)}"/>
        <circle class="trial-point beta" cx="${xBeta}" cy="${yBeta}" r="5.5" opacity="${keepLeft ? lerp(1, 0.35, pWipe) : 1}"/>
        <circle class="trial-point ${keepLeft ? 'alpha' : 'beta'} winner" cx="${keptX}" cy="${bottom}" r="5.5" opacity="${pReuse}"/>
        <g opacity="${pBadge}" transform="translate(${badgeX} ${badgeY})">
          <rect class="badge-bg" x="${-badgeW / 2}" y="0" width="${badgeW}" height="24" rx="3"/>
          <text class="badge-text" x="0" y="16" text-anchor="middle">${badgeStr}</text>
        </g>
        ${reuse12 && showElim ? `<g opacity="${pReuse}">
          <rect class="learn-pill-bg" x="${pillX - 56}" y="${pillY - 12}" width="112" height="22" rx="3"/>
          <text class="learn-pill-text" x="${pillX}" y="${pillY + 3}" text-anchor="middle">reused as ${keptRole}</text>
          <path class="learn-callout-arrow" d="M${pillX - calloutDir * 56} ${pillY} Q${keptX + calloutDir * 8} ${pillY} ${keptX + calloutDir * 4} ${bottom - 8}" marker-end="url(#learn-arrow)"/>
        </g>` : ''}
        <text class="learn-axis-pt" x="${xA}" y="${bottom + 18}" text-anchor="middle">a₀</text>
        <text class="learn-axis-pt accent-fill" x="${xAlpha}" y="${bottom + 18}" text-anchor="middle">α</text>
        <text class="learn-axis-pt beta-fill" x="${xBeta}" y="${bottom + 18}" text-anchor="middle">β</text>
        <text class="learn-axis-pt" x="${xB}" y="${bottom + 18}" text-anchor="middle">b₀</text>`;
    }

    const discText = showElim
      ? (keepLeft
        ? `Eliminate rightmost interval [β, b₀] = [${format(s1.beta)}, ${format(b)}]. Retain ${interval(s1.after)} — only 1 new evaluation needed.`
        : `Eliminate leftmost interval [a₀, α] = [${format(a)}, ${format(s1.alpha)}]. Retain ${interval(s1.after)} — only 1 new evaluation needed.`)
      : `Compare f(α) and f(β) in Step 1 above: f(α) = ${format(s1.fAlpha, 3)} vs f(β) = ${format(s1.fBeta, 3)}. Pick which side to discard on the right!`;
    sub.innerHTML = `<p class="learn-caption-bar">${discText}</p>`;
  } else {
    // Step 4: ε₁ Collision Playground OR Convergence Shrink
    if (isEpsZoom) {
      const isSplit = learnState.epsDemoMode === 'split';
      if (showSvg) {
        const bBefore = { a: activeA, b: activeB };
        const zA = xA;
        const zB = xB;
        const zMid = (zA + zB) / 2;
        const pAnim = easeInOutCubic(progress);
        svg.setAttribute('aria-label', isSplit
          ? `Fibonacci Search Step 4: Final iteration split by epsilon-1 = ${format(perturbation)}`
          : 'Fibonacci Search Step 4: Final iteration collision when epsilon-1 = 0');
        const targetL = isSplit ? toX(bBefore.a + (0.5 - perturbation) * (bBefore.b - bBefore.a)) : zMid;
        const targetR = isSplit ? toX(bBefore.b - (0.5 - perturbation) * (bBefore.b - bBefore.a)) : zMid;
        const curAlX = lerp(zMid, targetL, pAnim);
        const curBeX = lerp(zMid, targetR, pAnim);
        const curAlVal = bBefore.a + (isSplit ? (0.5 - perturbation) * pAnim + 0.5 * (1 - pAnim) : 0.5) * (bBefore.b - bBefore.a);
        const curBeVal = bBefore.b - (isSplit ? (0.5 - perturbation) * pAnim + 0.5 * (1 - pAnim) : 0.5) * (bBefore.b - bBefore.a);
        const curAlRaw = safeLearnEval(activeEval, curAlVal, NaN);
        const curBeRaw = safeLearnEval(activeEval, curBeVal, NaN);
        const curAlY = Number.isFinite(curAlRaw) ? Math.max(top + 8, Math.min(bottom - 8, toY(curAlRaw))) : (top + bottom) / 2;
        const curBeY = Number.isFinite(curBeRaw) ? Math.max(top + 8, Math.min(bottom - 8, toY(curBeRaw))) : (top + bottom) / 2;

        svg.innerHTML = `${defs}${baseBg}
          <rect class="keep-fill" x="${zA}" y="${top}" width="${Math.max(0, zB - zA)}" height="${plotH}"/>
          <line class="bound-tick" x1="${zA}" x2="${zA}" y1="${top}" y2="${bottom}"/>
          <line class="bound-tick" x1="${zB}" x2="${zB}" y1="${top}" y2="${bottom}"/>
          <line class="eps-mid" x1="${zMid}" x2="${zMid}" y1="${top + 22}" y2="${bottom}"/>
          <path class="objective-curve" d="${curvePath}" clip-path="url(#learn-clip)"/>
          ${axes}
          <line class="guide alpha" x1="${curAlX}" x2="${curAlX}" y1="${curAlY}" y2="${bottom}"/>
          <line class="guide beta" x1="${curBeX}" x2="${curBeX}" y1="${curBeY}" y2="${bottom}"/>
          <circle class="trial-point alpha" cx="${curAlX}" cy="${curAlY}" r="6"/>
          <circle class="trial-point beta" cx="${curBeX}" cy="${curBeY}" r="6"/>
          <g transform="translate(${zMid} ${top + 14})">
            <rect class="${isSplit ? 'learn-pill-bg' : 'miss-pill-bg'}" x="-96" y="0" width="192" height="22" rx="3"/>
            <text class="${isSplit ? 'learn-pill-text' : 'miss-pill-text'}" x="0" y="15" text-anchor="middle">${isSplit ? `Split by ±ε₁ = ${format(perturbation)} (distinct!)` : '⚠ αₙ = βₙ coincide at midpoint 1/2!'}</text>
          </g>
          <text class="learn-axis-pt" x="${zA}" y="${bottom + 18}" text-anchor="middle">a = ${format(bBefore.a)}</text>
          <text class="learn-axis-pt" x="${zB}" y="${bottom + 18}" text-anchor="middle">b = ${format(bBefore.b)}</text>
          <text class="learn-axis-pt accent-fill" x="${curAlX - (isSplit ? 6 : 12)}" y="${bottom + 18}" text-anchor="end">αₙ</text>
          <text class="learn-axis-pt beta-fill" x="${curBeX + (isSplit ? 6 : 12)}" y="${bottom + 18}" text-anchor="start">βₙ</text>`;
      }

      sub.innerHTML = `<p class="learn-caption-bar${isSplit ? '' : ' is-warn'}">${isSplit
        ? `Using p<sub>N</sub> = 1/2 − ε<sub>1</sub> = ${format(0.5 - perturbation, 3)} pushes α<sub>N</sub> and β<sub>N</sub> apart symmetrically by ε<sub>1</sub> so we can compare f(α<sub>N</sub>) and f(β<sub>N</sub>)!`
        : `With ε<sub>1</sub> = 0, p<sub>N</sub> = 1 − F<sub>1</sub>/F<sub>2</sub> = 1/2 puts α<sub>N</sub> and β<sub>N</sub> on the exact same point — you cannot compare two identical points!`}</p>`;
    } else {
      const pShrink = easeInOutCubic(clamp01(progress / 0.68));
      const curLVal = lerp(a, finalInterval.a, pShrink);
      const curRVal = lerp(b, finalInterval.b, pShrink);
      const mid = finalInterval.a + (finalInterval.b - finalInterval.a) / 2;

      if (showSvg) {
        svg.setAttribute('aria-label', `Fibonacci Search Step 4: Bracket convergence to final width ${format(finalWidth, 4)}`);
        const pFinal = easeOutCubic(clamp01((progress - 0.65) / 0.35));
        const xCurL = toX(curLVal);
        const xCurR = toX(curRVal);

        const xStar = toX(mid);
        const yStarVal = safeLearnEval(activeEval, mid, NaN);
        const yStar = Number.isFinite(yStarVal) ? Math.max(top + 22, Math.min(bottom - 18, toY(yStarVal))) : (top + bottom) / 2;

        const pillLeft = xStar > (left + right) / 2;
        const pillX = pillLeft ? Math.max(left + 74, xStar - 92) : Math.min(right - 74, xStar + 92);
        const pillY = Math.max(top + 26, Math.min(bottom - 42, yStar - 14));

        const braceY = bottom + 24;
        const wBrace = xCurR - xCurL > 14
          ? `M${xCurL} ${braceY - 4} Q${xCurL} ${braceY} ${xCurL + 4} ${braceY} H${(xCurL + xCurR) / 2 - 4} Q${(xCurL + xCurR) / 2} ${braceY} ${(xCurL + xCurR) / 2} ${braceY + 4} Q${(xCurL + xCurR) / 2} ${braceY} ${(xCurL + xCurR) / 2 + 4} ${braceY} H${xCurR - 4} Q${xCurR} ${braceY} ${xCurR} ${braceY - 4}`
          : `M${xCurL} ${braceY}H${xCurR}`;

        const aLabelX = xCurL - 4;
        const bLabelX = xCurR + 4;
        const aTooLeft = aLabelX < left + 46;
        const aPosX = aTooLeft ? left : aLabelX;
        const aAnchor = aTooLeft ? 'start' : 'end';
        const bPosX = aTooLeft ? Math.max(bLabelX, left + 76) : Math.min(right - 46, bLabelX);

        svg.innerHTML = `${defs}
          <clipPath id="learn-keep-clip"><rect x="${xCurL}" y="${top}" width="${Math.max(0, xCurR - xCurL)}" height="${plotH}"/></clipPath>
          ${baseBg}
          <g opacity="${pShrink > 0 ? 1 : 0}">
            <rect class="discard-fill" x="${left}" y="${top}" width="${Math.max(0, xCurL - left)}" height="${plotH}"/>
            <rect x="${left}" y="${top}" width="${Math.max(0, xCurL - left)}" height="${plotH}" fill="url(#learn-discard-hatch)"/>
            <rect class="discard-fill" x="${xCurR}" y="${top}" width="${Math.max(0, right - xCurR)}" height="${plotH}"/>
            <rect x="${xCurR}" y="${top}" width="${Math.max(0, right - xCurR)}" height="${plotH}" fill="url(#learn-discard-hatch)"/>
          </g>
          <rect class="keep-fill" x="${xCurL}" y="${top}" width="${Math.max(0, xCurR - xCurL)}" height="${plotH}"/>
          <line class="bound-tick" x1="${xCurL}" x2="${xCurL}" y1="${top}" y2="${bottom}"/>
          <line class="bound-tick" x1="${xCurR}" x2="${xCurR}" y1="${top}" y2="${bottom}"/>
          <path class="objective-curve-dim" d="${curvePath}" clip-path="url(#learn-clip)" opacity="${lerp(1, 0.25, pShrink)}"/>
          <path class="objective-curve" d="${curvePath}" clip-path="url(#learn-keep-clip)"/>
          ${axes}
          <g opacity="${pFinal}">
            <circle class="learn-star-halo" cx="${xStar}" cy="${yStar}" r="${lerp(6, 15, pFinal)}"/>
            <circle class="learn-star-dot" cx="${xStar}" cy="${yStar}" r="6"/>
            <rect class="learn-pill-bg" x="${pillX - 80}" y="${pillY - 12}" width="160" height="24" rx="3"/>
            <text class="learn-pill-text" x="${pillX}" y="${pillY + 4}" text-anchor="middle">Midpoint estimate: ${format(mid, 4)}</text>
            <path class="learn-callout-arrow" d="M${pillLeft ? pillX + 80 : pillX - 80} ${pillY} Q${((pillLeft ? pillX + 80 : pillX - 80) + xStar) / 2} ${pillY} ${xStar + (pillLeft ? -9 : 9)} ${yStar}" marker-end="url(#learn-arrow)"/>
            <path class="ratio-brace" d="${wBrace}"/>
            <text class="learn-axis-pt" x="${(xCurL + xCurR) / 2}" y="${braceY + 14}" text-anchor="middle">width ≤ ε (${format(finalWidth, 3)})</text>
          </g>
          <text class="learn-axis-pt" x="${aPosX}" y="${bottom + 15}" text-anchor="${aAnchor}">a = ${format(curLVal, 3)}</text>
          <text class="learn-axis-pt" x="${bPosX}" y="${bottom + 15}" text-anchor="start">b = ${format(curRVal, 3)}</text>`;
      }

      const widths = [b - a, ...steps.map(s => s.width)].slice(0, 8);
      const activeCount = Math.max(1, Math.ceil(widths.length * clamp01(progress * 1.1)));
      const reached = progress >= 0.78;
      const capHtml = reached
        ? `<p class="learn-caption-bar is-ok">Tolerance reached. Width ${format(finalWidth, 4)} &le; &epsilon; (${format(tolerance)}). Midpoint estimate: ${format(mid, 4)} &middot; Reduction factor ${N === 0 ? '1 (N = 0)' : `(1 + 2&epsilon;<sub>1</sub>)/F<sub>${N + 1}</sub>`}.</p>`
        : `<p class="learn-caption-bar">Shrinking bracket: width = ${format(curRVal - curLVal, 4)} &rarr; target &le; &epsilon; (${format(tolerance)})&hellip;</p>`;
      sub.innerHTML = `<div class="learn-telescope">${widths.map((val, i) => {
          const isLast = i === widths.length - 1;
          const lit = i < activeCount;
          return `<div class="tele-seg${isLast ? ' is-stop' : ''}${lit ? ' is-lit' : ''}">${format(val, 3)}${isLast ? ' (STOP)' : ''}</div>`;
        }).join('')}</div>
        ${capHtml}`;
    }

    const barsHost = element('learn-bars');
    if (barsHost) {
      const barP = easeOutCubic(clamp01((progress - 0.25) / 0.75));
      for (const fill of barsHost.querySelectorAll('.learn-bar-fill')) {
        const pct = Number(fill.dataset.targetPct || 0);
        fill.style.transform = `scaleX(${((pct * barP) / 100).toFixed(4)})`;
      }
    }
  }
}

let fibLcbKey = '';
let fibLcbTeleStage = -1;
let fibLcbCoachLines = [];

function renderFibLearnCalcBoard() {
  const board = element('learn-calc-board');
  const split = element('learn-stage-split');
  const sw = element('learn-view-switch');
  if (!board || !learnState.result) return;

  const isSheet = learnState.step === 4;
  if (split) split.classList.toggle('is-ref-sheet', isSheet);
  if (sw) sw.hidden = isSheet;
  if (isSheet) {
    if (fibLcbKey !== 'sheet') {
      fibLcbKey = 'sheet';
      fibLcbCoachLines = [];
      board.innerHTML = '';
    }
    return;
  }

  const { result, a, b, tolerance, perturbation, progress, step: idx, chainK, epsDemoMode, quizChoice, nonUnimodal } = learnState;
  const { plan, steps, finalInterval, finalWidth } = result;
  const N = plan.count;
  const p = progress;
  const stateKey = `fib:${idx}:${a}:${b}:${tolerance}:${perturbation}:${chainK}:${N}:${epsDemoMode}:${quizChoice ?? 'none'}:${nonUnimodal ? 1 : 0}`;

  if (fibLcbKey !== stateKey) {
    fibLcbKey = stateKey;
    fibLcbTeleStage = -1;

    let bodyHtml = '';
    let pillLabels = [];
    let coachLines = [];

    if (idx === 0) {
      const fTarget = plan.fib[N + 1] ?? 1;
      const width0 = b - a;
      const factor = 1 + 2 * perturbation;
      const threshold = (width0 * factor) / tolerance;
      const fibCount = Math.max(1, plan.fib.length);
      const chipsHtml = plan.fib.map((v, i) => {
        const at = (0.56 + (i / fibCount) * 0.24).toFixed(3);
        const sumHint = i >= 2 ? `${plan.fib[i - 2]}+${plan.fib[i - 1]}` : 'init';
        return `<span class="lcb-fib-chip" data-chip-at="${at}" data-chip-target="${i === N + 1 ? '1' : '0'}"><small>F<sub>${i}</sub> (${sumHint})</small><strong>${v}</strong></span>`;
      }).join('');
      pillLabels = ['1. Measure', '2. Target Bound', '3. Build Fₙ', '4. Lock N'];
      coachLines = [
        `Start by measuring the initial span (b₀ − a₀ = ${format(width0, 3)}) and the final-step factor (1 + 2ε₁).`,
        `Every intermediate Fibonacci term cancels in the telescoping product, leaving F<sub>N+1</sub> &ge; ${format(threshold, 3)}.`,
        `Walk up F₀, F₁, F₂… by adding the previous two terms until you first reach or exceed ${format(threshold, 3)}.`,
        `Locked! F<sub>${N + 1}</sub> = ${fTarget} guarantees N = ${N} iteration${N === 1 ? '' : 's'} will hit tolerance ε = ${format(tolerance, 3)}.`,
      ];
      bodyHtml = `
        <div id="lcb-tele-slot">${buildTelescopingHtml(N, perturbation, p)}</div>
        <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.04" data-lcb-hot="0.32" data-lcb-seek="0.31">
          <span class="lcb-tag">Step 1 · Measure Initial Interval &amp; Final Split Factor</span>
          <div class="lcb-math lcb-eq-row">
            <span class="lcb-eq-clause">b<sub>0</sub> &minus; a<sub>0</sub> <span class="lcb-part" data-part-at="0.09">= ${format(b, 4)} &minus; ${format(a, 4)}</span> <span class="lcb-part" data-part-at="0.14">= ${lcbNum(width0, 0.14, 0.25, 4)}</span></span>
            <span class="lcb-eq-clause lcb-part" data-part-at="0.18">1 + 2&epsilon;<sub>1</sub> = 1 + 2(${format(perturbation, 4)}) = ${lcbNum(factor, 0.20, 0.30, 4, 1)}</span>
          </div>
          <div class="lcb-note">Why (1 + 2ε₁)? Because on the final step p<sub>N</sub> = ½ − ε₁ leaves a slightly wider bracket than an exact half.</div>
        </div>
        <div class="lcb-step" data-lcb-jump="1" tabindex="0" data-lcb-on="0.32" data-lcb-hot="0.56" data-lcb-seek="0.55">
          <span class="lcb-tag">Step 2 · Solve Target Fibonacci Lower Bound</span>
          <div class="lcb-math">
            F<sub>N+1</sub> &ge; ${learnFractionHtml(`(b<sub>0</sub> &minus; a<sub>0</sub>)(1 + 2&epsilon;<sub>1</sub>)`, '&epsilon;')}
            <span class="lcb-part" data-part-at="0.37">= ${learnFractionHtml(`(${format(width0, 4)})(${format(factor, 4)})`, format(tolerance, 4))}</span>
            <span class="lcb-part" data-part-at="0.42">= ${lcbNum(threshold, 0.42, 0.54, 4)}</span>
          </div>
          <div class="lcb-note">Every intermediate Fibonacci number cancels in the telescoping product above — leaving only F<sub>N+1</sub>!</div>
        </div>
        <div class="lcb-step" data-lcb-jump="2" tabindex="0" data-lcb-on="0.55" data-lcb-hot="0.83" data-lcb-seek="0.82">
          <span class="lcb-tag">Step 3 · Build <span class="math-sym">F<sub>n</sub> = F<sub>n&minus;1</sub> + F<sub>n&minus;2</sub></span> Until Reaching ${format(threshold, 4)}</span>
          <div class="lcb-fib-chain">${chipsHtml}</div>
        </div>
        <div class="lcb-step is-ok" data-lcb-jump="3" tabindex="0" data-lcb-on="0.83" data-lcb-hot="2" data-lcb-seek="1">
          <span class="lcb-tag">Step 4 · Lock Planned Iterations (<span class="math-sym">N</span>)</span>
          <div class="lcb-math">First term &ge; ${format(threshold, 4)} is <strong>F<sub>${N + 1}</sub> = ${lcbNum(fTarget, 0.84, 0.94, 0)}</strong> &nbsp;&rArr;&nbsp; <strong>N = ${lcbNum(N, 0.86, 0.96, 0)} iteration${N === 1 ? '' : 's'}</strong></div>
        </div>`;
    } else if (idx === 1) {
      if (!steps.length) {
        pillLabels = ['1. Converged'];
        coachLines = ['Your starting bracket is already narrower than ε — lower ε in Step 1 to watch Fibonacci ratios in action!'];
        bodyHtml = `<div class="lcb-step is-ok" data-lcb-jump="0" tabindex="0" data-lcb-on="0" data-lcb-hot="2" data-lcb-seek="1"><span class="lcb-tag">Already Converged</span><div class="lcb-math">Width ${format(b - a, 4)} &le; &epsilon; (${format(tolerance, 4)}), so N = 0.</div></div>`;
      } else {
        const k = Math.min(Math.max(1, chainK), steps.length);
        const sk = steps[k - 1];
        const prevSk = steps[k - 2];
        const nextSk = steps[k];
        const reuseIn = reusedPoint(prevSk, sk);
        const reuseOut = reusedPoint(sk, nextSk);
        const j = N - k + 2;
        const wCur = sk.before.b - sk.before.a;
        const ratioFormula = sk.final
          ? `p<sub>${k}</sub> = ${learnFractionHtml('1', '2')} &minus; &epsilon;<sub>1</sub> <span class="lcb-part" data-part-at="0.12">= 0.5 &minus; ${format(perturbation, 4)}</span> <span class="lcb-part" data-part-at="0.18">= ${lcbNum(sk.ratio, 0.18, 0.30, 5, 0.5)}</span>`
          : `p<sub>${k}</sub> = 1 &minus; ${learnFractionHtml(`F<sub>${j - 1}</sub>`, `F<sub>${j}</sub>`)} <span class="lcb-part" data-part-at="0.12">= 1 &minus; ${learnFractionHtml(plan.fib[j - 1], plan.fib[j])}</span> <span class="lcb-part" data-part-at="0.18">= ${lcbNum(sk.ratio, 0.18, 0.30, 5)}</span>`;
        pillLabels = [`1. Ratio p${toSubscript(k)}`, `2. Place α${toSubscript(k)}`, `3. Place β${toSubscript(k)}`, '4. Reuse'];
        coachLines = [
          sk.final
            ? `Final step k = ${k}: subtract ε₁ from 1/2 so α and β stay separated instead of colliding.`
            : `We walk backwards through consecutive Fibonacci ratios (F${toSubscript(j - 1)}/F${toSubscript(j)}) so each kept bracket nests cleanly.`,
          `Place α${toSubscript(k)} inward from the left endpoint by fraction p${toSubscript(k)} = ${format(sk.ratio, 4)}.`,
          `Place β${toSubscript(k)} symmetrically inward from the right endpoint by the same fraction p${toSubscript(k)}.`,
          reuseOut
            ? `Magic of Fibonacci ratios: x = ${format(reuseOut.value, 4)} automatically becomes ${reuseOut.to === 'alpha' ? 'α' : 'β'} in Iteration ${k + 1} — zero extra f(x) call!`
            : `Iteration ${k} is the final ε₁ split — comparing f(α) and f(β) finishes the search!`,
        ];
        bodyHtml = `
          <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.05" data-lcb-hot="0.33" data-lcb-seek="0.32">
            <span class="lcb-tag">Step 1 · Compute Iteration ${k} Ratio (<span class="math-sym">p<sub>${k}</sub></span>)</span>
            <div class="lcb-math">${ratioFormula}</div>
            <div class="lcb-note">We step backwards through the Fibonacci ratios so the kept bracket matches the next Fibonacci fraction.</div>
          </div>
          <div class="lcb-step" data-lcb-jump="1" tabindex="0" data-lcb-on="0.33" data-lcb-hot="0.58" data-lcb-seek="0.57">
            <span class="lcb-tag">Step 2 · Place Left Trial Point <span class="math-sym">&alpha;<sub>${k}</sub></span></span>
            <div class="lcb-math">&alpha;<sub>${k}</sub> = a<sub>${k}</sub> + p<sub>${k}</sub>(b<sub>${k}</sub> &minus; a<sub>${k}</sub>) <span class="lcb-part" data-part-at="0.39">= ${format(sk.before.a, 4)} + ${format(sk.ratio, 4)}(${format(wCur, 4)})</span> <span class="lcb-part" data-part-at="0.45">= ${lcbNum(sk.alpha, 0.45, 0.57, 5, sk.before.a)}</span>${reuseIn?.to === 'alpha' ? ' <span class="reuse-chip">↻ reused</span>' : ''}</div>
          </div>
          <div class="lcb-step" data-lcb-jump="2" tabindex="0" data-lcb-on="0.58" data-lcb-hot="0.83" data-lcb-seek="0.82">
            <span class="lcb-tag">Step 3 · Place Right Trial Point <span class="math-sym">&beta;<sub>${k}</sub></span></span>
            <div class="lcb-math">&beta;<sub>${k}</sub> = b<sub>${k}</sub> &minus; p<sub>${k}</sub>(b<sub>${k}</sub> &minus; a<sub>${k}</sub>) <span class="lcb-part" data-part-at="0.64">= ${format(sk.before.b, 4)} &minus; ${format(sk.ratio, 4)}(${format(wCur, 4)})</span> <span class="lcb-part" data-part-at="0.70">= ${lcbNum(sk.beta, 0.70, 0.82, 5, sk.before.b)}</span>${reuseIn?.to === 'beta' ? ' <span class="reuse-chip">↻ reused</span>' : ''}</div>
          </div>
          <div class="lcb-step is-ok" data-lcb-jump="3" tabindex="0" data-lcb-on="0.83" data-lcb-hot="2" data-lcb-seek="1">
            <span class="lcb-tag">Step 4 · Why One Trial Point Reuses Automatically</span>
            <div class="lcb-note">${reuseOut ? `<strong>x = ${lcbNum(reuseOut.value, 0.85, 0.96, 5)}</strong> lands on the exact ${reuseOut.to === 'alpha' ? 'α' : 'β'} of Iteration ${k + 1} — so you only evaluate f(x) ONCE per iteration!` : `Final iteration k = ${k} uses ε₁ split so α and β stay distinct.`}</div>
          </div>`;
      }
    } else if (idx === 2) {
      if (nonUnimodal) {
        const nuAlpha = 0.75;
        const nuBeta = 1.25;
        const fA = safeLearnEval(NON_UNIMODAL_FN, nuAlpha, 0);
        const fB = safeLearnEval(NON_UNIMODAL_FN, nuBeta, 0);
        const fGlobal = safeLearnEval(NON_UNIMODAL_FN, 0.28, -1.25);
        pillLabels = ['1. Evaluate', '2. Mislead', '3. Global Min Lost'];
        coachLines = [
          'On this 2-valley curve, both α = 0.75 and β = 1.25 miss the narrow deep valley near x ≈ 0.28.',
          `Because f(α) = ${format(fA, 3)} > f(β) = ${format(fB, 3)}, the elimination rule assumes the left side is worse.`,
          'Unimodality is essential! Without a single valley, discarding [0, 0.75] throws away the true global minimum at x ≈ 0.28.',
        ];
        bodyHtml = `
          <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.05" data-lcb-hot="0.38" data-lcb-seek="0.37">
            <span class="lcb-tag">Step 1 · Evaluate 2-Valley Curve at <span class="math-sym">&alpha;</span> &amp; <span class="math-sym">&beta;</span></span>
            <div class="lcb-math">f(&alpha;) = f(0.75) <span class="lcb-part" data-part-at="0.14">= ${lcbNum(fA, 0.14, 0.26, 4)}</span></div>
            <div class="lcb-math">f(&beta;) = f(1.25) <span class="lcb-part" data-part-at="0.24">= ${lcbNum(fB, 0.24, 0.36, 4)}</span></div>
          </div>
          <div class="lcb-step" data-lcb-jump="1" tabindex="0" data-lcb-on="0.38" data-lcb-hot="0.70" data-lcb-seek="0.69">
            <span class="lcb-tag">Step 2 · Compare <span class="math-sym">f(&alpha;) &gt; f(&beta;)</span></span>
            <div class="lcb-math">${lcbNum(fA, 0.40, 0.52, 4)} &nbsp;<strong>&gt;</strong>&nbsp; ${lcbNum(fB, 0.46, 0.58, 4)}</div>
            <div class="lcb-note">Because f(α) &gt; f(β), Fibonacci Search assumes the minimum cannot lie in [0, α] and discards the left wing.</div>
          </div>
          <div class="lcb-step" data-lcb-jump="2" tabindex="0" data-lcb-on="0.70" data-lcb-hot="2" data-lcb-seek="1">
            <span class="lcb-tag">Step 3 · Deeper Global Min at <span class="math-sym">x &approx; 0.28</span> Discarded!</span>
            <div class="lcb-math">Discarded [0, 0.75] contains <strong>f(0.28) = ${lcbNum(fGlobal, 0.74, 0.92, 4)}</strong> &lt; f(&beta;)!</div>
            <div class="lcb-note">Because unimodality fails (two valleys exist), discarding [0, α] permanently loses the true global minimum.</div>
          </div>`;
      } else {
        const sk = steps[0];
        if (sk) {
          const cmp = sk.fAlpha < sk.fBeta ? '&lt;' : sk.fAlpha > sk.fBeta ? '&gt;' : '=';
          const keepLeft = sk.decision !== 'right';
          const unlocked = quizChoice !== null;
          pillLabels = unlocked ? ['1. Evaluate', '2. Compare', '3. Eliminate'] : ['1. Evaluate', '2. Compare'];
          coachLines = unlocked
            ? [
                `Evaluate f(x) at α₁ = ${format(sk.alpha, 4)} and β₁ = ${format(sk.beta, 4)}.`,
                `Since f(α₁) ${cmp} f(β₁) and f is unimodal, the minimizer cannot lie on the higher side.`,
                `Discard the rejected wing and retain [${format(sk.after.a, 4)}, ${format(sk.after.b, 4)}] — shrinking width to ${format(sk.width, 4)}!`,
              ]
            : [
                `Evaluate f(x) at α₁ = ${format(sk.alpha, 4)} and β₁ = ${format(sk.beta, 4)}.`,
                'Compare the two heights above — then pick which side to discard in the right panel to unlock Step 3!',
              ];
          const step3Html = unlocked
            ? `<div class="lcb-step is-ok" data-lcb-jump="2" tabindex="0" data-lcb-on="0.70" data-lcb-hot="2" data-lcb-seek="1">
                <span class="lcb-tag">Step 3 · Eliminate Rejected Side &amp; Narrow Bracket</span>
                <div class="lcb-math">Discard <strong>${keepLeft ? `[${format(sk.beta, 4)}, ${format(sk.before.b, 4)}]` : `[${format(sk.before.a, 4)}, ${format(sk.alpha, 4)}]`}</strong> &rarr; Retain <strong>[${format(sk.after.a, 4)}, ${format(sk.after.b, 4)}]</strong></div>
                <div class="lcb-note">Bracket width shrinks from ${format(sk.before.b - sk.before.a, 5)} down to ${lcbNum(sk.width, 0.74, 0.92, 5, sk.before.b - sk.before.a)}.</div>
              </div>`
            : `<div class="lcb-quiz-gate">
                <strong>Step 3 · Predict Which Side Gets Discarded</strong>
                <span>Compare f(&alpha;<sub>1</sub>) and f(&beta;<sub>1</sub>) above, then pick a side to unlock Step 3:</span>
                <div class="lcb-quiz-actions">
                  <button type="button" class="button secondary" data-lcb-quiz="left">✂ Discard Left [a<sub>0</sub>, &alpha;<sub>1</sub>]</button>
                  <button type="button" class="button secondary" data-lcb-quiz="right">✂ Discard Right [&beta;<sub>1</sub>, b<sub>0</sub>]</button>
                  <button type="button" class="button primary" data-lcb-quiz="reveal">Reveal Answer &rarr;</button>
                </div>
              </div>`;
          bodyHtml = `
            <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.05" data-lcb-hot="0.38" data-lcb-seek="0.37">
              <span class="lcb-tag">Step 1 · Evaluate Objective at <span class="math-sym">&alpha;<sub>1</sub></span> &amp; <span class="math-sym">&beta;<sub>1</sub></span></span>
              <div class="lcb-math">f(&alpha;<sub>1</sub>) <span class="lcb-part" data-part-at="0.10">= f(${format(sk.alpha, 4)})</span> <span class="lcb-part" data-part-at="0.15">= ${lcbNum(sk.fAlpha, 0.15, 0.27, 5)}</span></div>
              <div class="lcb-math">f(&beta;<sub>1</sub>) <span class="lcb-part" data-part-at="0.22">= f(${format(sk.beta, 4)})</span> <span class="lcb-part" data-part-at="0.26">= ${lcbNum(sk.fBeta, 0.26, 0.37, 5)}</span></div>
            </div>
            <div class="lcb-step" data-lcb-jump="1" tabindex="0" data-lcb-on="0.38" data-lcb-hot="${unlocked ? '0.70' : '2'}" data-lcb-seek="${unlocked ? '0.69' : '1'}">
              <span class="lcb-tag">Step 2 · Compare <span class="math-sym">f(&alpha;<sub>1</sub>)</span> vs. <span class="math-sym">f(&beta;<sub>1</sub>)</span></span>
              <div class="lcb-math">${lcbNum(sk.fAlpha, 0.40, 0.50, 5)} &nbsp;<strong>${cmp}</strong>&nbsp; ${lcbNum(sk.fBeta, 0.44, 0.54, 5)}</div>
              <div class="lcb-note">${unlocked
                ? (keepLeft ? 'Because f(α₁) ≤ f(β₁) and f is unimodal, the minimum cannot lie to the right of β₁.' : 'Because f(β₁) < f(α₁) and f is unimodal, the minimum cannot lie to the left of α₁.')
                : 'Spot which value is smaller, then choose which side to discard in the right panel!'}</div>
            </div>
            ${step3Html}`;
        } else {
          pillLabels = ['1. Converged'];
          coachLines = ['Starting width already meets tolerance ε — decrease ε in Step 1 to practice elimination.'];
          bodyHtml = `<div class="lcb-step is-ok" data-lcb-jump="0" tabindex="0" data-lcb-on="0" data-lcb-hot="2" data-lcb-seek="1"><span class="lcb-tag">Already Converged</span><div class="lcb-math">Width ${format(b - a, 4)} &le; &epsilon; (${format(tolerance, 4)}).</div></div>`;
        }
      }
    } else if (idx === 3) {
      const last = steps[steps.length - 1];
      const bBefore = last ? last.before : { a, b };
      const wLast = bBefore.b - bBefore.a;
      const midLast = (bBefore.a + bBefore.b) / 2;

      if (epsDemoMode === 'collide0') {
        pillLabels = ['1. ε₁ = 0 Ratio', '2. Collision', '3. Why ε₁ > 0'];
        coachLines = [
          'Set ε₁ = 0 on the final iteration: pₙ = 1 − F₁/F₂ = 1 − 1/2 = 0.5 exactly.',
          `Both αₙ and βₙ collapse onto the exact same midpoint ${format(midLast, 5)}!`,
          'Two identical points give f(αₙ) = f(βₙ), so we cannot discard either half — that is why ε₁ > 0 is mandatory!',
        ];
        bodyHtml = `
          <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.05" data-lcb-hot="0.38" data-lcb-seek="0.37">
            <span class="lcb-tag">Step 1 · Final Ratio When <span class="math-sym">&epsilon;<sub>1</sub> = 0</span></span>
            <div class="lcb-math">p<sub>${N}</sub> = 1 &minus; ${learnFractionHtml('F<sub>1</sub>', 'F<sub>2</sub>')} <span class="lcb-part" data-part-at="0.14">= 1 &minus; ${learnFractionHtml('1', '2')}</span> <span class="lcb-part" data-part-at="0.22">= ${lcbNum(0.5, 0.22, 0.35, 4, 0)}</span></div>
          </div>
          <div class="lcb-step" data-lcb-jump="1" tabindex="0" data-lcb-on="0.38" data-lcb-hot="0.72" data-lcb-seek="0.71">
            <span class="lcb-tag">Step 2 · <span class="math-sym">&alpha;<sub>N</sub></span> &amp; <span class="math-sym">&beta;<sub>N</sub></span> Collide at the Midpoint</span>
            <div class="lcb-math lcb-eq-row">
              <span class="lcb-eq-clause">&alpha;<sub>${N}</sub> = ${format(bBefore.a, 4)} + 0.5(${format(wLast, 4)}) = ${lcbNum(midLast, 0.44, 0.58, 5, bBefore.a)}</span>
              <span class="lcb-eq-clause lcb-part" data-part-at="0.54">&beta;<sub>${N}</sub> = ${format(bBefore.b, 4)} &minus; 0.5(${format(wLast, 4)}) = ${lcbNum(midLast, 0.56, 0.70, 5, bBefore.b)}</span>
            </div>
          </div>
          <div class="lcb-step" data-lcb-jump="2" tabindex="0" data-lcb-on="0.72" data-lcb-hot="2" data-lcb-seek="1">
            <span class="lcb-tag">Step 3 · Impossible to Compare Identical Points</span>
            <div class="lcb-math">&alpha;<sub>${N}</sub> = &beta;<sub>${N}</sub> = ${format(midLast, 5)} &nbsp;&rArr;&nbsp; f(&alpha;<sub>${N}</sub>) = f(&beta;<sub>${N}</sub>)</div>
            <div class="lcb-note">Click <strong>ε₁ = ${format(perturbation)} (Split)</strong> in the right panel to separate them symmetrically around the midpoint!</div>
          </div>`;
      } else if (epsDemoMode === 'split') {
        const pSplit = 0.5 - perturbation;
        const aSplit = bBefore.a + pSplit * wLast;
        const bSplit = bBefore.b - pSplit * wLast;
        const sep = bSplit - aSplit;
        pillLabels = ['1. Perturb pₙ', '2. Split αₙ & βₙ', '3. Compare'];
        coachLines = [
          `Nudging pₙ by −ε₁ (${format(perturbation, 3)}) shifts the ratio from 0.5 to ${format(pSplit, 4)}.`,
          `Now αₙ = ${format(aSplit, 5)} and βₙ = ${format(bSplit, 5)} sit symmetrically apart by 2ε₁(b − a) = ${format(sep, 5)}.`,
          'Because αₙ < βₙ are distinct, we can compare f(αₙ) vs. f(βₙ) and complete the final bracket shrink!',
        ];
        bodyHtml = `
          <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.05" data-lcb-hot="0.36" data-lcb-seek="0.35">
            <span class="lcb-tag">Step 1 · Perturbed Final Ratio (<span class="math-sym">p<sub>${N}</sub> = ½ &minus; &epsilon;<sub>1</sub></span>)</span>
            <div class="lcb-math">p<sub>${N}</sub> = ${learnFractionHtml('1', '2')} &minus; &epsilon;<sub>1</sub> <span class="lcb-part" data-part-at="0.14">= 0.5 &minus; ${format(perturbation, 4)}</span> <span class="lcb-part" data-part-at="0.20">= ${lcbNum(pSplit, 0.20, 0.34, 5, 0.5)}</span></div>
          </div>
          <div class="lcb-step" data-lcb-jump="1" tabindex="0" data-lcb-on="0.36" data-lcb-hot="0.70" data-lcb-seek="0.69">
            <span class="lcb-tag">Step 2 · Separate <span class="math-sym">&alpha;<sub>N</sub></span> &amp; <span class="math-sym">&beta;<sub>N</sub></span> Around Midpoint</span>
            <div class="lcb-math lcb-eq-row">
              <span class="lcb-eq-clause">&alpha;<sub>${N}</sub> = ${lcbNum(aSplit, 0.42, 0.56, 5, midLast)}</span>
              <span class="lcb-eq-clause lcb-part" data-part-at="0.50">&beta;<sub>${N}</sub> = ${lcbNum(bSplit, 0.52, 0.66, 5, midLast)}</span>
            </div>
            <div class="lcb-note">Separation &beta;<sub>${N}</sub> &minus; &alpha;<sub>${N}</sub> = 2&epsilon;<sub>1</sub>(b &minus; a) = <strong>${format(sep, 5)}</strong> &gt; 0.</div>
          </div>
          <div class="lcb-step is-ok" data-lcb-jump="2" tabindex="0" data-lcb-on="0.70" data-lcb-hot="2" data-lcb-seek="1">
            <span class="lcb-tag">Step 3 · Distinct Comparison Restored</span>
            <div class="lcb-math">&alpha;<sub>${N}</sub> &lt; &beta;<sub>${N}</sub> &nbsp;&rArr;&nbsp; compare f(&alpha;<sub>${N}</sub>) vs. f(&beta;<sub>${N}</sub>) &rarr; final bracket <strong>[${format(finalInterval.a, 5)}, ${format(finalInterval.b, 5)}]</strong></div>
          </div>`;
      } else {
        const mid = (finalInterval.a + finalInterval.b) / 2;
        let fMid = NaN;
        try { fMid = learnState.evalFn(mid); } catch {}
        pillLabels = ['1. Final ε₁', '2. Stop Check', '3. Estimate x*'];
        coachLines = [
          `On the last step k = ${N}, ε₁ = ${format(perturbation, 3)} breaks the 1/2 tie so αₙ and βₙ stay distinct.`,
          `Final width ${format(finalWidth, 5)} ≤ ε (${format(tolerance, 4)}) — tolerance guaranteed, STOP!`,
          `The midpoint x* ≈ ${format(mid, 5)} minimizes worst-case error to at most ±${format(finalWidth / 2, 5)}.`,
        ];
        bodyHtml = `
          <div class="lcb-step" data-lcb-jump="0" tabindex="0" data-lcb-on="0.05" data-lcb-hot="0.36" data-lcb-seek="0.35">
            <span class="lcb-tag">Step 1 · Final Split Parameter (<span class="math-sym">&epsilon;<sub>1</sub></span>)</span>
            <div class="lcb-math">p<sub>${N}</sub> = ${learnFractionHtml('1', '2')} &minus; &epsilon;<sub>1</sub> <span class="lcb-part" data-part-at="0.12">= 0.5 &minus; ${format(perturbation, 4)}</span> <span class="lcb-part" data-part-at="0.18">= ${last ? lcbNum(last.ratio, 0.18, 0.34, 5, 0.5) : '<strong>—</strong>'}</span></div>
            <div class="lcb-note">Without ε₁, p = 1 − F₁/F₂ = 0.5 puts α and β at the exact same midpoint so we couldn't compare them!</div>
          </div>
          <div class="lcb-step" data-lcb-jump="1" tabindex="0" data-lcb-on="0.36" data-lcb-hot="0.68" data-lcb-seek="0.67">
            <span class="lcb-tag">Step 2 · Verify Stopping Condition (<span class="math-sym">b &minus; a &le; &epsilon;</span>)</span>
            <div class="lcb-math">Final Bracket: <strong>[${format(finalInterval.a, 5)}, ${format(finalInterval.b, 5)}]</strong></div>
            <div class="lcb-math">Width = ${lcbNum(finalWidth, 0.42, 0.62, 5, b - a)} &le; &epsilon; (${format(tolerance, 4)}) &rarr; <strong>STOP</strong></div>
          </div>
          <div class="lcb-step is-ok" data-lcb-jump="2" tabindex="0" data-lcb-on="0.68" data-lcb-hot="2" data-lcb-seek="1">
            <span class="lcb-tag">Step 3 · Compute Approximate Minimizer <span class="math-sym">x*</span> &amp; <span class="math-sym">f(x*)</span></span>
            <div class="lcb-math lcb-eq-row">
              <span class="lcb-eq-clause">x* = ${learnFractionHtml(`${format(finalInterval.a, 4)} + ${format(finalInterval.b, 4)}`, '2')} <span class="lcb-part" data-part-at="0.73">= ${lcbNum(mid, 0.73, 0.88, 6, finalInterval.a)}</span></span>
              <span class="lcb-eq-clause lcb-part" data-part-at="0.80">f(x*) = ${lcbNum(fMid, 0.80, 0.96, 6)}</span>
            </div>
          </div>`;
      }
    }

    fibLcbCoachLines = coachLines;
    board.innerHTML = `<div class="lcb-progress-bar"><div class="lcb-progress-fill" id="lcb-progress-fill"></div></div>${lcbPillsHtml(pillLabels)}${bodyHtml}${lcbCoachHtml('fib', coachLines[0] || '')}`;
  }

  // Smoothly update progress bar, telescoping slash stage, and step reveal classes without thrashing DOM!
  const bar = element('lcb-progress-fill');
  if (bar) bar.style.width = `${(clamp01(p) * 100).toFixed(1)}%`;

  if (idx === 0) {
    const teleStage = Math.floor(p * 12);
    if (teleStage !== fibLcbTeleStage) {
      fibLcbTeleStage = teleStage;
      const slot = element('lcb-tele-slot');
      if (slot) slot.innerHTML = buildTelescopingHtml(N, perturbation, p);
    }
  }

  for (const el of board.querySelectorAll('.lcb-step[data-lcb-on]')) {
    const tOn = Number(el.dataset.lcbOn);
    const tHot = Number(el.dataset.lcbHot);
    el.classList.toggle('is-on', p >= tOn);
    el.classList.toggle('is-hot', p >= tOn && p < tHot);
  }
  updateLcbLiveMotion(board, p, fibLcbCoachLines);
}

function tickLearn(now) {
  if (!learnState.playing) return;
  const elapsedMs = now - learnState.startedAt;
  learnState.progress = clamp01(elapsedMs / learnState.duration);
  paintLearnFrame();
  if (learnState.progress >= 1) {
    learnState.playing = false;
    if (learnState.replayAll && learnState.step < 3) {
      learnState.rafId = 0;
      learnState.holdTimer = setTimeout(() => {
        if (!learnState.replayAll) return;
        learnState.step++;
        if (learnState.step === 2) learnState.quizChoice = 'reveal';
        renderLearnStep(true, true);
      }, 750);
      return;
    }
    stopLearnAnimation();
    return;
  }
  learnState.rafId = requestAnimationFrame(tickLearn);
}

function startLearnStepAnimation(fromStart = true) {
  cancelAnimationFrame(learnState.rafId);
  clearTimeout(learnState.holdTimer);
  learnState.rafId = 0;
  learnState.holdTimer = 0;
  if (learnState.step === 4) {
    learnState.progress = 1;
    learnState.playing = false;
    paintLearnFrame();
    updateLearnPlayButtons();
    return;
  }
  if (isInstantMode()) {
    learnState.progress = 1;
    learnState.playing = false;
    paintLearnFrame();
    updateLearnPlayButtons();
    if (learnState.replayAll && learnState.step < 3) {
      learnState.holdTimer = setTimeout(() => {
        if (!learnState.replayAll) return;
        learnState.step++;
        if (learnState.step === 2) learnState.quizChoice = 'reveal';
        renderLearnStep(true, true);
      }, 900);
    } else {
      learnState.replayAll = false;
      updateLearnPlayButtons();
    }
    return;
  }
  if (fromStart) learnState.progress = 0;
  learnState.duration = FIB_LEARN_BASE_DURATION / learnSpeedScale();
  learnState.playing = true;
  learnState.startedAt = performance.now() - learnState.progress * learnState.duration;
  paintLearnFrame();
  updateLearnPlayButtons();
  learnState.rafId = requestAnimationFrame(tickLearn);
}

function toggleLearnPlay() {
  if (learnState.playing || learnState.replayAll) {
    stopLearnAnimation();
    return;
  }
  learnState.replayAll = false;
  if (learnState.step === 2 && !learnState.nonUnimodal && !learnState.quizChoice) {
    learnState.quizChoice = 'reveal';
    renderLearnRightPanel();
  }
  startLearnStepAnimation(learnState.progress >= 0.999);
}

function startLearnReplayAll() {
  stopLearnAnimation();
  learnState.step = 0;
  learnState.nonUnimodal = false;
  learnState.epsDemoMode = 'converge';
  learnState.quizChoice = 'reveal';
  learnState.replayAll = true;
  renderLearnStep(true, true);
}

function renderLearnStep(animate, keepReplayAll = false) {
  if (!keepReplayAll) {
    learnState.replayAll = false;
    clearTimeout(learnState.holdTimer);
    learnState.holdTimer = 0;
  }
  computeLearnModel();
  updateSourceBox();
  const meta = LEARN_STEPS[learnState.step];
  element('learn-pill').textContent = `Step ${learnState.step + 1} of 5 · ${meta.pill}`;
  element('learn-stage-title').innerHTML = meta.stage;
  element('learn-side-title').textContent = meta.side;
  element('learn-prev').disabled = learnState.step === 0;
  element('learn-next').textContent = learnState.step === LEARN_STEPS.length - 1 ? 'Open Calculator →' : 'Next Step →';

  renderLearnStepper();
  renderLearnRightPanel();

  if (animate && learnState.step < 4) startLearnStepAnimation(true);
  else {
    learnState.progress = 1;
    paintLearnFrame();
    updateLearnPlayButtons();
  }
}

function goToLearnStep(target) {
  stopLearnAnimation();
  if (target >= LEARN_STEPS.length) {
    applyDraftAndOpenLab({
      expression: learnState.expression,
      a: String(learnState.a),
      b: String(learnState.b),
      tolerance: String(learnState.tolerance),
      perturbation: String(learnState.perturbation),
    });
    return;
  }
  learnState.step = Math.max(0, Math.min(LEARN_STEPS.length - 1, target));
  if (learnState.step !== 2) learnState.nonUnimodal = false;
  renderLearnStep(true);
}

function setFibLearnSource(mode) {
  stopLearnAnimation();
  if (mode === 'calc') {
    if (!run || run.result.method === 'gss') return;
    learnState.sourceMode = 'calc';
    learnState.expression = run.expression;
    learnState.a = run.result.input.a;
    learnState.b = run.result.input.b;
    learnState.tolerance = run.result.input.tolerance;
    learnState.perturbation = run.result.input.perturbation;
  } else {
    learnState.sourceMode = 'lecture';
    learnState.expression = PRESETS[0].draft.expression;
    learnState.a = Number(PRESETS[0].draft.a);
    learnState.b = Number(PRESETS[0].draft.b);
    learnState.tolerance = Number(PRESETS[0].draft.tolerance);
    learnState.perturbation = Number(PRESETS[0].draft.perturbation);
  }
  learnState.chainK = 1;
  learnState.quizChoice = null;
  learnState.nonUnimodal = false;
  renderLearnStep(true);
}

function openLearnView() {
  stopLearnAnimation();
  renderLearnStep(true);
}

function handleFibLcbJump(jumpIdx) {
  if (activeMethod !== 'fib' || !Number.isFinite(jumpIdx)) return;
  stopLearnAnimation();
  const board = element('learn-calc-board');
  learnState.progress = lcbSeekProgressForStep(board, jumpIdx);
  paintLearnFrame();
  updateLearnPlayButtons();
}

element('learn-speed')?.addEventListener('change', () => {
  if (activeMethod !== 'fib') return;
  learnState.duration = FIB_LEARN_BASE_DURATION / learnSpeedScale();
  if (learnState.playing) {
    learnState.startedAt = performance.now() - learnState.progress * learnState.duration;
  }
});

element('learn-calc-board')?.addEventListener('click', ev => {
  if (activeMethod !== 'fib') return;
  const quizBtn = ev.target.closest('[data-lcb-quiz]');
  if (quizBtn) {
    stopLearnAnimation();
    learnState.quizChoice = quizBtn.dataset.lcbQuiz;
    renderLearnRightPanel();
    learnState.progress = Math.max(learnState.progress, 0.72);
    startLearnStepAnimation(false);
    return;
  }
  const target = ev.target.closest('[data-lcb-jump]');
  if (!target) return;
  handleFibLcbJump(Number(target.dataset.lcbJump));
});

element('learn-calc-board')?.addEventListener('keydown', ev => {
  if (activeMethod !== 'fib') return;
  if (ev.key !== 'Enter' && ev.key !== ' ') return;
  const target = ev.target.closest('.lcb-step[data-lcb-jump]');
  if (!target) return;
  ev.preventDefault();
  handleFibLcbJump(Number(target.dataset.lcbJump));
});

