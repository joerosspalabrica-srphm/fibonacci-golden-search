const inspectorCache = {
  el: null,
  steps: [],
  counts: [],
  revealed: null,
  stage: null,
  current: null,
};

function cacheInspectorDom() {
  const inspector = element('inspector');
  inspectorCache.el = inspector;
  inspectorCache.revealed = null;
  inspectorCache.stage = null;
  inspectorCache.current = null;
  if (!inspector) {
    inspectorCache.steps = [];
    inspectorCache.counts = [];
    return;
  }
  inspectorCache.steps = Array.from(inspector.querySelectorAll('.insp-step[data-step-num]'), el => ({
    el,
    btn: el.querySelector('button'),
    num: Number(el.dataset.stepNum),
    active: null,
    done: null,
  }));
  inspectorCache.counts = Array.from(inspector.querySelectorAll('[data-count]'), node => ({
    node,
    beat: node.dataset.countBeat || node.closest('[data-beat]')?.dataset.beat || '',
    role: node.dataset.role || '',
    lastOpacity: '',
  }));
}

function updateInspectorProgress(tl, el, stepIndex, cur, reuseIn) {
  const inspector = inspectorCache.el || element('inspector');
  if (!inspector) return;
  if (!stepIndex || !cur) {
    if (inspectorCache.revealed !== '') {
      inspector.removeAttribute('data-revealed');
      inspectorCache.revealed = '';
    }
    if (inspectorCache.current !== '') {
      inspector.removeAttribute('data-current');
      inspectorCache.current = '';
    }
    if (inspectorCache.stage !== '') {
      inspector.removeAttribute('data-stage');
      inspectorCache.stage = '';
    }
    return;
  }
  const loc = locate(tl, el);
  const revealed = [];
  for (const id of beatOrder) {
    if (beatProgress(tl, el, id) > 0) revealed.push(id);
  }
  const stageMap = {
    bracket: 1,
    ratio: 1,
    place: 2,
    evaluate: 3,
    compare: 3,
    discard: 4,
    reuse: 4,
    camera: 4,
  };
  const stage = stageMap[loc.beat] || 1;
  const revealedStr = revealed.join(' ');
  const stageStr = String(stage);
  const currentStr = el >= tl.total ? '' : loc.beat;

  if (inspectorCache.revealed !== revealedStr) {
    inspector.dataset.revealed = revealedStr;
    inspectorCache.revealed = revealedStr;
  }
  if (inspectorCache.stage !== stageStr) {
    inspector.dataset.stage = stageStr;
    inspectorCache.stage = stageStr;
  }
  if (inspectorCache.current !== currentStr) {
    if (currentStr) inspector.dataset.current = currentStr;
    else inspector.removeAttribute('data-current');
    inspectorCache.current = currentStr;
  }

  for (const item of inspectorCache.steps) {
    const active = item.num === stage;
    const done = item.num < stage || (el >= tl.total && item.num <= stage);
    if (item.active !== active) {
      item.active = active;
      item.el.classList.toggle('is-active', active);
      if (item.btn) {
        if (active) item.btn.setAttribute('aria-current', 'step');
        else item.btn.removeAttribute('aria-current');
      }
    }
    if (item.done !== done) {
      item.done = done;
      item.el.classList.toggle('is-done', done);
    }
  }

  const pPlace = beatProgress(tl, el, 'place');
  const pByBeat = {
    ratio: beatProgress(tl, el, 'ratio'),
    place: pPlace,
    evaluate: beatProgress(tl, el, 'evaluate'),
    discard: beatProgress(tl, el, 'discard'),
  };
  for (const item of inspectorCache.counts) {
    let bp = pByBeat[item.beat] ?? 1;
    if (item.beat === 'place' && !reuseIn) {
      if (item.role === 'alpha') bp = clamp01(pPlace / 0.86);
      else if (item.role === 'beta') bp = clamp01((pPlace - 0.14) / 0.86);
    }
    const fadeP = item.beat === 'place' ? clamp01((bp - 0.6) / 0.4) : clamp01(bp / 0.35);
    const nextOpacity = bp <= 0 ? '0' : easeOutCubic(fadeP).toFixed(3);
    if (item.lastOpacity !== nextOpacity) {
      item.lastOpacity = nextOpacity;
      item.node.style.opacity = nextOpacity;
    }
  }
}


function frac(num, den) {
  return `<span class="math-frac"><span class="frac-num">${num}</span><span class="frac-den">${den}</span></span>`;
}

function inspectGss(current, result) {
  const { input, p, oneMinusP } = result;
  const isMax = input.goal === 'max';
  const optWord = isMax ? 'maximizer' : 'minimizer';
  const goalLabel = isMax ? 'Maximize f(x)' : 'Minimize f(x)';

  const stepperHtml = `<ol class="insp-stepper" aria-label="Iteration stages">
    <li class="insp-step" data-step-num="1"><button type="button" data-stage-jump="ratio" ${current ? '' : 'disabled'}><span class="insp-dot">1</span><span class="insp-step-label">Golden ratio p</span></button></li>
    <li class="insp-step" data-step-num="2"><button type="button" data-stage-jump="place" ${current ? '' : 'disabled'}><span class="insp-dot">2</span><span class="insp-step-label">Trial points</span></button></li>
    <li class="insp-step" data-step-num="3"><button type="button" data-stage-jump="compare" ${current ? '' : 'disabled'}><span class="insp-dot">3</span><span class="insp-step-label">Compare f(a), f(b)</span></button></li>
    <li class="insp-step" data-step-num="4"><button type="button" data-stage-jump="camera" ${current ? '' : 'disabled'}><span class="insp-dot">4</span><span class="insp-step-label">Update interval</span></button></li>
  </ol>`;

  if (!current) {
    return `${stepperHtml}
      <div class="insp-card">
        <span class="label-chip">START · ${isMax ? 'MAX' : 'MIN'}</span>
        <h3 class="insp-card-title">Initial interval</h3>
        <p class="insp-card-desc">${result.steps.length ? 'Press Play or Next to begin Iteration 0.' : 'The starting width already satisfies b − a ≤ ε.'}</p>
        <div class="insp-formula-box"><span>[a<sub>0</sub>, b<sub>0</sub>] = ${interval(input)}</span></div>
      </div>
      <div class="insp-state-card">
        <div class="insp-state-head">CURRENT STATE</div>
        <table class="insp-state-table"><tbody>
          <tr><th scope="row">Goal</th><td>${goalLabel}</td></tr>
          <tr><th scope="row">Initial interval</th><td>${interval(input)}</td></tr>
          <tr><th scope="row">Golden ratio p</th><td>${format(p, 6)}</td></tr>
          <tr><th scope="row">1 &minus; p</th><td>${format(oneMinusP, 6)}</td></tr>
          <tr><th scope="row">Tolerance ε</th><td>${format(input.tolerance)}</td></tr>
          <tr><th scope="row">Starting width</th><td>${format(input.b - input.a)}</td></tr>
        </tbody></table>
      </div>`;
  }

  const { k, iteration, ratio, before, after, alpha, beta, fAlpha, fBeta, decision, width, final } = current;
  const sub = iteration + 1;
  const prev = result.steps[k - 2];
  const next = result.steps[k];
  const reuseIn = reusedPoint(prev, current);
  const reuseOut = reusedPoint(current, next);
  const cmp = fAlpha < fBeta ? '&lt;' : fAlpha > fBeta ? '&gt;' : '=';
  const reason = isMax
    ? (decision === 'left'
      ? `f(a<sub>${sub}</sub>) is higher — discard [b<sub>${sub}</sub>, b] and keep [a, b<sub>${sub}</sub>].`
      : decision === 'right'
        ? `f(b<sub>${sub}</sub>) is higher — discard [a, a<sub>${sub}</sub>] and keep [a<sub>${sub}</sub>, b].`
        : `Values tie — keep [a<sub>${sub}</sub>, b] by convention.`)
    : (decision === 'left'
      ? `f(a<sub>${sub}</sub>) is lower — discard [b<sub>${sub}</sub>, b] and keep [a, b<sub>${sub}</sub>].`
      : decision === 'right'
        ? `f(b<sub>${sub}</sub>) is lower — discard [a, a<sub>${sub}</sub>] and keep [a<sub>${sub}</sub>, b].`
        : `Values tie — keep [a<sub>${sub}</sub>, b] by convention.`);

  const ratioFormula = `<span>p</span> = ${frac('3 &minus; &radic;5', '2')} &approx; <strong>${format(ratio, 4)}</strong> &nbsp;&middot;&nbsp; <span>1 &minus; p</span> &approx; <strong>${format(oneMinusP, 4)}</strong>`;

  const alphaValHtml = reuseIn?.to === 'alpha'
    ? ` = <strong>${format(alpha)}</strong>`
    : `<span data-count="${alpha}" data-count-beat="place" data-digits="4" data-role="alpha"> = <strong class="accent-text">${format(alpha)}</strong></span>`;
  const betaValHtml = reuseIn?.to === 'beta'
    ? ` = <strong>${format(beta)}</strong>`
    : `<span data-count="${beta}" data-count-beat="place" data-digits="4" data-role="beta"> = <strong class="beta-text">${format(beta)}</strong></span>`;
  const fAlphaHtml = reuseIn?.to === 'alpha'
    ? `<strong>${format(fAlpha, 4)}</strong>`
    : `<strong data-count="${fAlpha}" data-count-beat="evaluate" data-digits="4">${format(fAlpha, 4)}</strong>`;
  const fBetaHtml = reuseIn?.to === 'beta'
    ? `<strong>${format(fBeta, 4)}</strong>`
    : `<strong data-count="${fBeta}" data-count-beat="evaluate" data-digits="4">${format(fBeta, 4)}</strong>`;

  const updateNote = reuseOut
    ? `<p class="insp-note"><span class="reuse-chip">↻ Reused next</span> x = ${format(reuseOut.value)} becomes ${reuseOut.to === 'alpha' ? `a<sub>${sub + 1}</sub>` : `b<sub>${sub + 1}</sub>`} in Iteration ${iteration + 1} — only 1 new evaluation!</p>`
    : final
      ? `<p class="insp-note is-converged">✓ STOP: ${optWord} x* ≈ ${format((after.a + after.b) / 2)} · width ${format(width)} &le; ε (${format(input.tolerance)}).</p>`
      : '';

  return `${stepperHtml}
    <div class="insp-card">
      <span class="label-chip">ITERATION ${iteration} · ${isMax ? 'MAX' : 'MIN'}</span>
      <div class="stage-panel" data-stage="1">
        <h3 class="insp-card-title">Constant golden ratio</h3>
        <p class="insp-card-desc">Every iteration shrinks the bracket by 38.2% using the constant golden ratio p.</p>
        <div class="insp-formula-box">${ratioFormula}</div>
      </div>
      <div class="stage-panel" data-stage="2">
        <h3 class="insp-card-title">Trial points</h3>
        <p class="insp-card-desc">Place a<sub>${sub}</sub> and b<sub>${sub}</sub> symmetrically inside ${interval(before)}.</p>
        <div class="insp-formula-box is-stack">
          <div>a<sub>${sub}</sub> = a + p(b &minus; a)${alphaValHtml}${reuseIn?.to === 'alpha' ? ' <span class="reuse-chip">↻ reused</span>' : ''}</div>
          <div>b<sub>${sub}</sub> = a + (1 &minus; p)(b &minus; a)${betaValHtml}${reuseIn?.to === 'beta' ? ' <span class="reuse-chip">↻ reused</span>' : ''}</div>
        </div>
      </div>
      <div class="stage-panel" data-stage="3">
        <h3 class="insp-card-title">Compare f(a<sub>${sub}</sub>), f(b<sub>${sub}</sub>)</h3>
        <p class="insp-card-desc">Evaluate the objective to locate the ${optWord}.</p>
        <div class="insp-formula-box is-stack">
          <div>f(a<sub>${sub}</sub>) = ${fAlphaHtml} &nbsp;${cmp}&nbsp; f(b<sub>${sub}</sub>) = ${fBetaHtml}</div>
        </div>
      </div>
      <div class="stage-panel" data-stage="4">
        <h3 class="insp-card-title">Update &amp; check ε</h3>
        <p class="insp-card-desc">${reason}</p>
        <div class="insp-formula-box">
          <span class="decision-pill">${decision === 'left' ? `Keep [a, b<sub>${sub}</sub>]` : `Keep [a<sub>${sub}</sub>, b]`}</span>
          <span class="insp-width-tag" data-count="${width}" data-count-beat="discard" data-digits="4">width = <strong>${format(width)}</strong></span>
        </div>
        ${updateNote}
      </div>
    </div>
    <div class="insp-state-card">
      <div class="insp-state-head">CURRENT STATE</div>
      <table class="insp-state-table"><tbody>
        <tr><th scope="row">${iteration === 0 ? 'Initial interval' : 'Current interval'}</th><td>${interval(before)}</td></tr>
        <tr data-show-beat="ratio"><th scope="row">Golden ratio p</th><td><span class="state-val" data-count="${ratio}" data-count-beat="ratio" data-digits="6">${format(ratio, 6)}</span><span class="state-dash">—</span></td></tr>
        <tr data-show-beat="place"><th scope="row">Trial points</th><td><span class="state-val">a<sub>${sub}</sub> = ${format(alpha)}, b<sub>${sub}</sub> = ${format(beta)}</span><span class="state-dash">—</span></td></tr>
        <tr data-show-beat="evaluate"><th scope="row">f(a<sub>${sub}</sub>)</th><td><span class="state-val" data-count="${fAlpha}" data-count-beat="evaluate" data-digits="4">${format(fAlpha, 4)}</span><span class="state-dash">—</span></td></tr>
        <tr data-show-beat="evaluate"><th scope="row">f(b<sub>${sub}</sub>)</th><td><span class="state-val" data-count="${fBeta}" data-count-beat="evaluate" data-digits="4">${format(fBeta, 4)}</span><span class="state-dash">—</span></td></tr>
        <tr data-show-beat="discard"><th scope="row">Retained</th><td><span class="state-val"><span class="decision-pill">${interval(after)}</span></span><span class="state-dash">—</span></td></tr>
      </tbody></table>
    </div>`;
}

function inspect(current, result) {
  if (result.method === 'gss') return inspectGss(current, result);
  const { plan, input } = result;
  const stepperHtml = `<ol class="insp-stepper" aria-label="Iteration stages">
    <li class="insp-step" data-step-num="1"><button type="button" data-stage-jump="ratio" ${current ? '' : 'disabled'}><span class="insp-dot">1</span><span class="insp-step-label">Compute ratios</span></button></li>
    <li class="insp-step" data-step-num="2"><button type="button" data-stage-jump="place" ${current ? '' : 'disabled'}><span class="insp-dot">2</span><span class="insp-step-label">Trial points</span></button></li>
    <li class="insp-step" data-step-num="3"><button type="button" data-stage-jump="compare" ${current ? '' : 'disabled'}><span class="insp-dot">3</span><span class="insp-step-label">Compare f(α), f(β)</span></button></li>
    <li class="insp-step" data-step-num="4"><button type="button" data-stage-jump="camera" ${current ? '' : 'disabled'}><span class="insp-dot">4</span><span class="insp-step-label">Update interval</span></button></li>
  </ol>`;

  if (!current) {
    const fTarget = plan.fib[plan.count + 1] ?? 1;
    return `${stepperHtml}
      <div class="insp-card">
        <span class="label-chip">START</span>
        <h3 class="insp-card-title">Initial interval</h3>
        <p class="insp-card-desc">${result.steps.length ? 'Press Play or Next to begin iteration 1.' : 'The starting width already meets tolerance ε.'}</p>
        <div class="insp-formula-box"><span>[a<sub>0</sub>, b<sub>0</sub>] = ${interval(input)}</span></div>
      </div>
      <div class="insp-state-card">
        <div class="insp-state-head">CURRENT STATE</div>
        <table class="insp-state-table"><tbody>
          <tr><th scope="row">Initial interval</th><td>${interval(input)}</td></tr>
          <tr><th scope="row">Planned iterations</th><td>N = ${plan.count}</td></tr>
          <tr><th scope="row">Target F<sub>${plan.count + 1}</sub></th><td>${format(fTarget, 6)}</td></tr>
          <tr><th scope="row">Tolerance ε</th><td>${format(input.tolerance)}</td></tr>
          <tr><th scope="row">ε<sub>1</sub></th><td>${format(input.perturbation)}</td></tr>
          <tr><th scope="row">Reduction bound</th><td>${format(plan.bound)}</td></tr>
        </tbody></table>
      </div>`;
  }

  const { k, ratio, before, after, alpha, beta, fAlpha, fBeta, decision, width, final } = current;
  const prev = result.steps[k - 2];
  const next = result.steps[k];
  const reuseIn = reusedPoint(prev, current);
  const reuseOut = reusedPoint(current, next);
  const index = plan.count - k + 2;
  const fNum = plan.fib[index - 2];
  const fDen = plan.fib[index];
  const compare = { left: '&lt;', right: '&gt;', tie: '=' }[decision];
  const reason = {
    left: 'f(α) is lower — discard [β, b] and retain the left bracket.',
    right: 'f(β) is lower — discard [a, α] and retain the right bracket.',
    tie: 'Values tie — retain the left bracket by convention.',
  }[decision];

  const ratioFormula = final
    ? `<span>p<sub>${k}</sub></span> = ${frac('1', '2')} &minus; <span>&epsilon;<sub>1</sub></span> = 0.5 &minus; ${format(input.perturbation)}<span data-count="${ratio}" data-count-beat="ratio" data-digits="4"> = <strong>${format(ratio, 4)}</strong></span>`
    : `<span>p<sub>${k}</sub></span> = 1 &minus; ${frac(`F<sub>${index - 1}</sub>`, `F<sub>${index}</sub>`)} = ${frac(format(fNum, 6), format(fDen, 6))}<span data-count="${ratio}" data-count-beat="ratio" data-digits="4"> = <strong>${format(ratio, 4)}</strong></span>`;

  const ratioDesc = final
    ? 'Final iteration uses ε₁ so α and β stay distinct instead of coinciding at the midpoint.'
    : 'Compute the Fibonacci ratio for the current iteration (0 ≤ pₖ ≤ 1/2).';

  const alphaValHtml = reuseIn?.to === 'alpha'
    ? ` = <strong>${format(alpha)}</strong>`
    : `<span data-count="${alpha}" data-count-beat="place" data-digits="4" data-role="alpha"> = <strong class="accent-text">${format(alpha)}</strong></span>`;
  const betaValHtml = reuseIn?.to === 'beta'
    ? ` = <strong>${format(beta)}</strong>`
    : `<span data-count="${beta}" data-count-beat="place" data-digits="4" data-role="beta"> = <strong class="beta-text">${format(beta)}</strong></span>`;
  const fAlphaHtml = reuseIn?.to === 'alpha'
    ? `<strong>${format(fAlpha, 4)}</strong>`
    : `<strong data-count="${fAlpha}" data-count-beat="evaluate" data-digits="4">${format(fAlpha, 4)}</strong>`;
  const fBetaHtml = reuseIn?.to === 'beta'
    ? `<strong>${format(fBeta, 4)}</strong>`
    : `<strong data-count="${fBeta}" data-count-beat="evaluate" data-digits="4">${format(fBeta, 4)}</strong>`;

  const updateNote = reuseOut
    ? `<p class="insp-note"><span class="reuse-chip">↻ Reused next</span> x = ${format(reuseOut.value)} becomes Iteration ${k + 1}'s ${reuseOut.to === 'alpha' ? 'α' : 'β'} — only 1 new evaluation needed.</p>`
    : final
      ? `<p class="insp-note is-converged">✓ Converged: minimizer x* ≈ ${format((after.a + after.b) / 2)} · width ${format(width)} ≤ ε (${format(input.tolerance)}).</p>`
      : `<p class="insp-note">Next iteration uses p<sub>N</sub> = 1/2 − ε<sub>1</sub> so points stay distinct.</p>`;

  return `${stepperHtml}
    <div class="insp-card">
      <span class="label-chip">ITERATION ${k}</span>
      <div class="stage-panel" data-stage="1">
        <h3 class="insp-card-title">Compute ratios</h3>
        <p class="insp-card-desc">${ratioDesc}</p>
        <div class="insp-formula-box">${ratioFormula}</div>
      </div>
      <div class="stage-panel" data-stage="2">
        <h3 class="insp-card-title">Trial points</h3>
        <p class="insp-card-desc">Place α and β symmetrically inside ${interval(before)} using p<sub>${k}</sub>.</p>
        <div class="insp-formula-box is-stack">
          <div>α<sub>${k}</sub> = a + p(b − a)${alphaValHtml}${reuseIn?.to === 'alpha' ? ' <span class="reuse-chip">↻ reused</span>' : ''}</div>
          <div>β<sub>${k}</sub> = b − p(b − a)${betaValHtml}${reuseIn?.to === 'beta' ? ' <span class="reuse-chip">↻ reused</span>' : ''}</div>
        </div>
      </div>
      <div class="stage-panel" data-stage="3">
        <h3 class="insp-card-title">Compare f(α), f(β)</h3>
        <p class="insp-card-desc">Evaluate the objective at both interior trial points.</p>
        <div class="insp-formula-box is-stack">
          <div>f(α<sub>${k}</sub>) = ${fAlphaHtml} &nbsp;${compare}&nbsp; f(β<sub>${k}</sub>) = ${fBetaHtml}</div>
        </div>
      </div>
      <div class="stage-panel" data-stage="4">
        <h3 class="insp-card-title">Update interval</h3>
        <p class="insp-card-desc">${reason}</p>
        <div class="insp-formula-box">
          <span class="decision-pill">Retain ${interval(after)}</span>
          <span class="insp-width-tag" data-count="${width}" data-count-beat="discard" data-digits="4">width = <strong>${format(width)}</strong></span>
        </div>
        ${updateNote}
      </div>
    </div>
    <div class="insp-state-card">
      <div class="insp-state-head">CURRENT STATE</div>
      <table class="insp-state-table"><tbody>
        <tr><th scope="row">${k === 1 ? 'Initial interval' : 'Current interval'}</th><td>${interval(before)}</td></tr>
        <tr data-show-beat="ratio"><th scope="row">Fibonacci ratio p<sub>${k}</sub></th><td><span class="state-val" data-count="${ratio}" data-count-beat="ratio" data-digits="4">${format(ratio, 4)}</span><span class="state-dash">—</span></td></tr>
        <tr data-show-beat="place"><th scope="row">Trial points</th><td><span class="state-val">α<sub>${k}</sub> = ${format(alpha)}, β<sub>${k}</sub> = ${format(beta)}</span><span class="state-dash">—</span></td></tr>
        <tr data-show-beat="evaluate"><th scope="row">f(α<sub>${k}</sub>)</th><td><span class="state-val" data-count="${fAlpha}" data-count-beat="evaluate" data-digits="4">${format(fAlpha, 4)}</span><span class="state-dash">—</span></td></tr>
        <tr data-show-beat="evaluate"><th scope="row">f(β<sub>${k}</sub>)</th><td><span class="state-val" data-count="${fBeta}" data-count-beat="evaluate" data-digits="4">${format(fBeta, 4)}</span><span class="state-dash">—</span></td></tr>
        <tr data-show-beat="discard"><th scope="row">Decision</th><td><span class="state-val"><span class="decision-pill">Retain ${interval(after)}</span></span><span class="state-dash">—</span></td></tr>
      </tbody></table>
    </div>`;
}

