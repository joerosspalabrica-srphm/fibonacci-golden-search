/* ============================================================
   UX Enhancements — Visual Math Keypad, Live Cambria Preview,
   localStorage Presets & Ranks, Desmos Hover Crosshair, Print/PDF
   ============================================================ */

const MATH_KEYPAD_KEYS = [
  { label: 'x²', insert: '^2', cursorBack: 0 },
  { label: 'x³', insert: '^3', cursorBack: 0 },
  { label: 'xⁿ', insert: '^', cursorBack: 0 },
  { label: '√( )', insert: 'sqrt()', cursorBack: 1 },
  { label: 'eˣ', insert: 'exp()', cursorBack: 1 },
  { label: 'ln( )', insert: 'ln()', cursorBack: 1 },
  { label: 'sin( )', insert: 'sin()', cursorBack: 1 },
  { label: 'cos( )', insert: 'cos()', cursorBack: 1 },
  { label: '|x|', insert: 'abs()', cursorBack: 1 },
  { label: 'π', insert: 'pi', cursorBack: 0 },
  { label: '( )', insert: '()', cursorBack: 1 },
];

function getGameMissionRank(missionId) {
  if (!missionId) return '';
  const map = safeStorageGet('fibLab.gameRanks.v1', {});
  return typeof map[missionId] === 'string' ? map[missionId] : '';
}

function saveGameMissionRank(missionId, rank) {
  if (!missionId || !rank) return;
  const order = { 'RANK S': 3, 'RANK A': 2, 'RANK B': 1, 'BOSS LESSON': 1 };
  const map = safeStorageGet('fibLab.gameRanks.v1', {});
  const prev = map[missionId];
  if (!prev || (order[rank] || 0) >= (order[prev] || 0)) {
    map[missionId] = rank;
    safeStorageSet('fibLab.gameRanks.v1', map);
  }
}

function updateMathLivePreview(inputId, previewId) {
  const inp = element(inputId);
  const box = element(previewId);
  if (!inp || !box) return;
  const val = String(inp.value || '').trim();
  if (!val) {
    box.classList.add('is-empty');
    box.textContent = inputId === 'game-fx'
      ? 'Type f(x) or pick a Mission Card'
      : 'Type f(x) or tap a math key above';
    return;
  }
  box.classList.remove('is-empty');
  box.innerHTML = formatEquationHtml(val);
}

function initMathKeypads() {
  for (const bar of document.querySelectorAll('.math-keypad[data-keypad-for]')) {
    const targetId = bar.dataset.keypadFor;
    bar.innerHTML = MATH_KEYPAD_KEYS.map((k, idx) =>
      `<button type="button" class="math-key" data-key-idx="${idx}" title="Insert ${escapeHtml(k.insert)}">${k.label}</button>`
    ).join('');
    bar.onclick = event => {
      const btn = event.target.closest('button[data-key-idx]');
      if (!btn) return;
      const spec = MATH_KEYPAD_KEYS[Number(btn.dataset.keyIdx)];
      const inp = element(targetId);
      if (!spec || !inp) return;
      const start = inp.selectionStart ?? inp.value.length;
      const end = inp.selectionEnd ?? inp.value.length;
      const before = inp.value.slice(0, start);
      const selected = inp.value.slice(start, end);
      let insertion = spec.insert;
      let caretPos = start + insertion.length - spec.cursorBack;
      if (selected && spec.cursorBack === 1 && insertion.endsWith('()')) {
        insertion = insertion.slice(0, -1) + selected + ')';
        caretPos = start + insertion.length;
      }
      inp.value = before + insertion + inp.value.slice(end);
      inp.focus();
      try { inp.setSelectionRange(caretPos, caretPos); } catch {}
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    };
  }

  const calcInp = element('objective');
  if (calcInp) {
    calcInp.addEventListener('input', () => updateMathLivePreview('objective', 'calc-math-preview'));
    updateMathLivePreview('objective', 'calc-math-preview');
  }
  const gameInp = element('game-fx');
  if (gameInp) {
    gameInp.addEventListener('input', () => updateMathLivePreview('game-fx', 'game-math-preview'));
    updateMathLivePreview('game-fx', 'game-math-preview');
  }
}

// ── Saved Custom Calculator Presets ──────────────────────────
function safeStorageGet(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function getSavedCalcPresets(method) {
  const all = safeStorageGet('fibLab.customPresets.v1', { fib: [], gss: [] });
  return Array.isArray(all[method]) ? all[method] : [];
}

function saveCurrentCalcPreset() {
  const draft = currentFormDraft();
  const expr = String(draft.expression || '').trim();
  if (!expr) {
    element('error').textContent = 'Enter f(x) before saving a custom preset.';
    element('error').hidden = false;
    return;
  }
  const all = safeStorageGet('fibLab.customPresets.v1', { fib: [], gss: [] });
  const list = Array.isArray(all[activeMethod]) ? all[activeMethod] : [];
  const label = expr.length > 14 ? expr.slice(0, 14) + '…' : expr;
  list.unshift({ label, draft: { ...draft } });
  all[activeMethod] = list.slice(0, 4);
  safeStorageSet('fibLab.customPresets.v1', all);
  if (typeof renderCalcPresets === 'function') renderCalcPresets();
  const saveBtn = element('calc-save-preset-btn');
  if (saveBtn) {
    const old = saveBtn.textContent;
    saveBtn.textContent = 'Saved ✓';
    setTimeout(() => { saveBtn.textContent = old; }, 1100);
  }
}

function deleteSavedCalcPreset(index) {
  const all = safeStorageGet('fibLab.customPresets.v1', { fib: [], gss: [] });
  const list = Array.isArray(all[activeMethod]) ? all[activeMethod] : [];
  list.splice(index, 1);
  all[activeMethod] = list;
  safeStorageSet('fibLab.customPresets.v1', all);
  if (typeof renderCalcPresets === 'function') renderCalcPresets();
}

// ── Desmos-Style Hover Crosshair on Calculator #chart ────────
function initPlotHoverCrosshair() {
  const chart = element('chart');
  if (!chart) return;

  const ensureHoverGroup = () => {
    let g = chart.querySelector('[data-hover-crosshair]');
    if (!g) {
      const ns = 'http://www.w3.org/2000/svg';
      g = document.createElementNS(ns, 'g');
      g.setAttribute('class', 'hover-crosshair');
      g.setAttribute('data-hover-crosshair', '1');
      g.setAttribute('opacity', '0');
      g.innerHTML = `
        <line class="hover-line" data-hx/>
        <line class="hover-line" data-hy/>
        <circle class="hover-bead" data-hbead r="4.5"/>
        <rect class="hover-pill-bg" data-hpill-bg rx="2" height="22"/>
        <text class="hover-pill-text" data-hpill-txt y="0" text-anchor="middle"></text>
      `;
      chart.appendChild(g);
    }
    return g;
  };

  const hideHover = () => {
    const g = chart.querySelector('[data-hover-crosshair]');
    if (g) g.setAttribute('opacity', '0');
  };

  chart.addEventListener('pointermove', event => {
    if (!run || !ui || !currentView) { hideHover(); return; }
    const rect = chart.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const svgX = ((event.clientX - rect.left) / rect.width) * ui.w;
    const svgY = ((event.clientY - rect.top) / rect.height) * ui.h;
    if (svgX < ui.left || svgX > ui.right || svgY < ui.top || svgY > ui.bottom) {
      hideHover();
      return;
    }
    const mathX = currentView.a + ((svgX - ui.left) / ui.plotW) * (currentView.b - currentView.a);
    let mathY;
    try { mathY = run.evaluate(mathX); } catch { hideHover(); return; }
    if (!Number.isFinite(mathY)) { hideHover(); return; }

    const ySpan = currentView.yMax - currentView.yMin || 1;
    const plotY = ui.bottom - ((mathY - currentView.yMin) / ySpan) * ui.plotH;
    const clampedY = Math.max(ui.top, Math.min(ui.bottom, plotY));

    const g = ensureHoverGroup();
    const hx = g.querySelector('[data-hx]');
    const hy = g.querySelector('[data-hy]');
    const bead = g.querySelector('[data-hbead]');
    const bg = g.querySelector('[data-hpill-bg]');
    const txt = g.querySelector('[data-hpill-txt]');

    hx.setAttribute('x1', svgX.toFixed(1));
    hx.setAttribute('x2', svgX.toFixed(1));
    hx.setAttribute('y1', ui.top);
    hx.setAttribute('y2', ui.bottom);

    hy.setAttribute('x1', ui.left);
    hy.setAttribute('x2', ui.right);
    hy.setAttribute('y1', clampedY.toFixed(1));
    hy.setAttribute('y2', clampedY.toFixed(1));

    bead.setAttribute('cx', svgX.toFixed(1));
    bead.setAttribute('cy', clampedY.toFixed(1));

    const label = `(${format(mathX, 4)}, ${format(mathY, 4)})`;
    const pillW = Math.max(108, label.length * 6.8 + 16);
    const pillX = Math.max(ui.left + 4, Math.min(ui.right - pillW - 4, svgX - pillW / 2));
    const pillY = clampedY - 30 >= ui.top + 4 ? clampedY - 30 : Math.min(ui.bottom - 26, clampedY + 12);

    bg.setAttribute('x', pillX.toFixed(1));
    bg.setAttribute('y', pillY.toFixed(1));
    bg.setAttribute('width', pillW.toFixed(1));
    txt.setAttribute('x', (pillX + pillW / 2).toFixed(1));
    txt.setAttribute('y', (pillY + 14.5).toFixed(1));
    txt.textContent = label;
    g.setAttribute('opacity', '1');
  });

  chart.addEventListener('pointerleave', hideHover);
}

// ── 1-Click Printable CCS 239 Solution Sheet (Print / PDF) ───
function printSolutionReport(runObj) {
  const targetRun = runObj || run;
  const container = element('print-report');
  if (!targetRun || !container) return;

  const res = targetRun.result;
  const isGss = res.method === 'gss';
  const fin = res.finalInterval;
  const mid = fin.a + (fin.b - fin.a) / 2;
  let fMid = NaN;
  try { fMid = targetRun.evaluate(mid); } catch {}
  const dateStr = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

  let tableHtml = '';
  if (isGss) {
    tableHtml = `
      <table class="print-table">
        <thead>
          <tr><th>Iter</th><th>a</th><th>b</th><th>a<sub>i+1</sub></th><th>b<sub>i+1</sub></th><th>f(a<sub>i+1</sub>)</th><th>f(b<sub>i+1</sub>)</th><th>b &minus; a</th><th>Decision</th><th>Status</th></tr>
        </thead>
        <tbody>
          ${res.tableRows.map(r => `<tr>
            <td>${r.iteration}</td>
            <td>${format(r.a, 6)}</td>
            <td>${format(r.b, 6)}</td>
            <td>${format(r.aNext, 6)}</td>
            <td>${format(r.bNext, 6)}</td>
            <td>${format(r.fANext, 6)}</td>
            <td>${format(r.fBNext, 6)}</td>
            <td>${format(r.width, 6)}</td>
            <td style="text-align:left">${escapeHtml(r.decisionLabel)}</td>
            <td style="text-align:center"><strong>${r.status}</strong></td>
          </tr>`).join('')}
        </tbody>
      </table>`;
  } else {
    const tol = res.input.tolerance;
    tableHtml = `
      <table class="print-table">
        <thead>
          <tr><th>k</th><th>a<sub>k</sub></th><th>b<sub>k</sub></th><th>p<sub>k</sub></th><th>&alpha;<sub>k</sub></th><th>&beta;<sub>k</sub></th><th>f(&alpha;<sub>k</sub>)</th><th>f(&beta;<sub>k</sub>)</th><th>Width</th><th>Retained</th><th>Status</th></tr>
        </thead>
        <tbody>
          ${res.steps.map(s => `<tr>
            <td>${s.k}</td>
            <td>${format(s.before.a, 6)}</td>
            <td>${format(s.before.b, 6)}</td>
            <td>${format(s.ratio, 6)}</td>
            <td>${format(s.alpha, 6)}</td>
            <td>${format(s.beta, 6)}</td>
            <td>${format(s.fAlpha, 6)}</td>
            <td>${format(s.fBeta, 6)}</td>
            <td>${format(s.width, 6)}</td>
            <td>[${format(s.after.a, 5)}, ${format(s.after.b, 5)}]</td>
            <td style="text-align:center"><strong>${stepStatus(s, tol)}</strong></td>
          </tr>`).join('')}
        </tbody>
      </table>`;
  }

  const paramLine = isGss
    ? `Goal: ${res.input.goal === 'max' ? 'Maximize' : 'Minimize'} · p = (3 − √5)/2 ≈ 0.381966`
    : `ε₁ = ${format(res.input.perturbation, 6)} · Planned N = ${res.plan.count} (F${toSubscript(res.plan.count + 1)} = ${res.plan.fib[res.plan.count + 1]})`;

  container.innerHTML = `
    <div class="print-report-head">
      <div>
        <h1>${isGss ? 'Golden Section Search' : 'Fibonacci Search Method'} — Solution Sheet</h1>
        <div class="print-report-meta">CCS 239 Optimization Theory · ${paramLine}</div>
      </div>
      <div class="print-report-meta">Generated ${escapeHtml(dateStr)}</div>
    </div>
    <div class="print-summary-grid">
      <div class="print-stat"><span>Objective Function</span><strong>${formatEquationHtml(targetRun.expression)}</strong></div>
      <div class="print-stat"><span>Initial Interval &amp; Tolerance</span><strong>[${format(res.input.a, 5)}, ${format(res.input.b, 5)}], ε = ${format(res.input.tolerance, 5)}</strong></div>
      <div class="print-stat"><span>Final Bracket</span><strong>[${format(fin.a, 6)}, ${format(fin.b, 6)}] (w = ${format(fin.b - fin.a, 6)})</strong></div>
      <div class="print-stat"><span>Approx. Optimum x*</span><strong>${format(mid, 6)}</strong></div>
      <div class="print-stat"><span>Objective Value f(x*)</span><strong>${Number.isFinite(fMid) ? format(fMid, 6) : '—'}</strong></div>
      <div class="print-stat"><span>Total Shrink Steps</span><strong>${res.steps.length}</strong></div>
    </div>
    ${tableHtml}
    <div class="print-report-foot">Fibonacci Search &amp; Golden Section Lab · CCS 239 Solution Report</div>
  `;
  window.print();
}

// Initialize UX enhancements on load
initMathKeypads();
initPlotHoverCrosshair();
if (element('calc-save-preset-btn')) element('calc-save-preset-btn').onclick = saveCurrentCalcPreset;
if (element('export-print')) element('export-print').onclick = () => printSolutionReport(run);
if (element('game-vic-print')) element('game-vic-print').onclick = () => printSolutionReport(gameState.run);

// ── 4-Step Welcome / Introductory Onboarding Tour ────────────
const WELCOME_STORAGE_KEY = 'fibLab.welcomeDismissed.v1';
let welcomeSlideIdx = 0;

function welcomeSlidesData() {
  const geminoSvg = typeof renderGameCharacterSvg === 'function' ? renderGameCharacterSvg('fib', 'excited') : '';
  const ferrarizSvg = typeof renderGameCharacterSvg === 'function' ? renderGameCharacterSvg('gss', 'excited') : '';
  return [
    {
      title: 'An Interactive Optimization Tool',
      desc: 'Find the approximate minimizer or maximizer x* of polynomial and mathematical functions over an interval [a₀, b₀] within tolerance ε.',
      anchor: `
        <div class="welcome-methods">
          <div class="welcome-method-row">
            <span class="welcome-method-title"><span class="welcome-method-sym is-fib">ƒ</span> Fibonacci Search Method</span>
            <span class="welcome-method-math">p<sub>k</sub> = 1 &minus; F<sub>N&minus;(k&minus;1)</sub> / F<sub>N&minus;(k&minus;2)</sub> &nbsp;&middot;&nbsp; N planned iterations using &epsilon;<sub>1</sub></span>
          </div>
          <div class="welcome-method-row">
            <span class="welcome-method-title"><span class="welcome-method-sym is-gss">φ</span> Golden Section Search Method</span>
            <span class="welcome-method-math">p = (3 &minus; &radic;5) / 2 &approx; 0.382 &nbsp;&middot;&nbsp; constant ratio until b<sub>k</sub> &minus; a<sub>k</sub> &lt; &epsilon;</span>
          </div>
        </div>`,
      visual: `
        <div class="welcome-hosts">
          <div class="welcome-host-col is-fib">
            <div class="welcome-host-svg">${geminoSvg}</div>
            <strong>Prof. Gemino</strong>
            <span>Fibonacci Search</span>
            <em>F<sub>n</sub></em>
          </div>
          <div class="welcome-host-col is-gss">
            <div class="welcome-host-svg">${ferrarizSvg}</div>
            <strong>Prof. Ferrariz</strong>
            <span>Golden Section</span>
            <em>p &approx; 0.382</em>
          </div>
        </div>`,
    },
    {
      title: 'Solve Step by Step on a Live Plot',
      desc: 'Enter f(x), bounds [a₀, b₀], and tolerance ε to watch each bracket narrow in real time — complete with an iteration table and Excel or PDF solution sheet.',
      anchor: `<div class="welcome-spec-strip">Compare f(&alpha;<sub>k</sub>) vs. f(&beta;<sub>k</sub>) &nbsp;&rarr;&nbsp; discard invalid sub-interval &nbsp;&rarr;&nbsp; report x* and f(x*)</div>`,
      visual: `
        <svg class="welcome-schematic-svg" viewBox="0 0 320 210" fill="none" aria-hidden="true">
          <rect x="34" y="22" width="176" height="150" fill="var(--keep-fill)"/>
          <rect x="210" y="22" width="84" height="150" fill="var(--discard-fill)"/>
          <line x1="34" y1="22" x2="34" y2="172" stroke="var(--panel-line)" stroke-width="1.3"/>
          <line x1="34" y1="172" x2="294" y2="172" stroke="var(--panel-line)" stroke-width="1.3"/>
          <path d="M34 46 Q130 198 294 34" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round"/>
          <line x1="126" y1="123" x2="126" y2="172" stroke="var(--accent)" stroke-width="1.3" stroke-dasharray="4 3"/>
          <line x1="210" y1="92" x2="210" y2="172" stroke="var(--beta)" stroke-width="1.3" stroke-dasharray="4 3"/>
          <circle cx="126" cy="123" r="5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/>
          <circle cx="210" cy="92" r="5" fill="var(--beta)" stroke="var(--surface)" stroke-width="2"/>
          <circle cx="152" cy="126" r="5.5" fill="var(--success)" stroke="var(--surface)" stroke-width="2"/>
          <text x="34" y="188" font-size="11" fill="var(--muted)">a₀</text>
          <text x="126" y="188" text-anchor="middle" font-size="11" font-weight="700" fill="var(--accent)">α₁</text>
          <text x="210" y="188" text-anchor="middle" font-size="11" font-weight="700" fill="var(--beta)">β₁</text>
          <text x="294" y="188" text-anchor="end" font-size="11" fill="var(--muted)">b₀</text>
          <text x="152" y="114" text-anchor="middle" font-size="11" font-weight="700" fill="var(--success)">x*</text>
        </svg>`,
    },
    {
      title: 'Guided 5-Step Classroom Walkthrough',
      desc: 'Follow Prof. Gemino or Prof. Ferrariz through the exact CCS 239 derivation — from selecting N and computing Fₙ to checking the stopping condition.',
      anchor: `<div class="welcome-spec-strip">F<sub>N+1</sub> &ge; (b<sub>0</sub> &minus; a<sub>0</sub>)(1 + 2&epsilon;<sub>1</sub>) / &epsilon; &nbsp;|&nbsp; b<sub>k</sub> &minus; a<sub>k</sub> &lt; &epsilon;</div>`,
      visual: `
        <ol class="welcome-spine">
          <li><span class="welcome-spine-num">01</span><span><strong>Bracket</strong> <em>[a<sub>0</sub>, b<sub>0</sub>] &amp; &epsilon;</em></span></li>
          <li><span class="welcome-spine-num">02</span><span><strong>Plan Ratio</strong> <em>F<sub>n</sub> or p &approx; 0.382</em></span></li>
          <li><span class="welcome-spine-num">03</span><span><strong>Evaluate</strong> <em>f(&alpha;<sub>k</sub>) vs. f(&beta;<sub>k</sub>)</em></span></li>
          <li><span class="welcome-spine-num">04</span><span><strong>Narrow Interval</strong> <em>reuse 1 point</em></span></li>
          <li><span class="welcome-spine-num">05</span><span><strong>Converge</strong> <em>report x* &amp; f(x*)</em></span></li>
        </ol>`,
    },
    {
      title: 'Test Your Intuition and Compare Methods',
      desc: 'Choose which sub-interval to discard in interactive practice rounds, or run Fibonacci Search and Golden Section Search side by side on the same f(x).',
      anchor: `<div class="welcome-spec-strip">Same f(x), same [a<sub>0</sub>, b<sub>0</sub>], same &epsilon; &nbsp;&rarr;&nbsp; compare iterations and final width</div>`,
      visual: `
        <div class="welcome-race-bars">
          <div class="welcome-race-row">
            <span>Fibonacci Search <small>F<sub>N+1</sub> planned</small></span>
            <div class="welcome-race-track"><div class="welcome-race-keep is-fib"></div></div>
          </div>
          <div class="welcome-race-row">
            <span>Golden Section <small>p &approx; 0.382</small></span>
            <div class="welcome-race-track"><div class="welcome-race-keep is-gss"></div></div>
          </div>
        </div>`,
    },
  ];
}

function renderWelcomeSlide() {
  const stage = element('welcome-stage');
  const stepsBox = element('welcome-steps');
  const counterEl = element('welcome-counter');
  const prevBtn = element('welcome-prev-btn');
  const nextBtn = element('welcome-next-btn');
  if (!stage || !stepsBox) return;
  const slides = welcomeSlidesData();
  const s = slides[welcomeSlideIdx] || slides[0];

  stage.innerHTML = `
    <div class="welcome-slide">
      <div class="welcome-copy">
        <h2 id="welcome-title">${escapeHtml(s.title)}</h2>
        <p>${escapeHtml(s.desc)}</p>
        <div class="welcome-divider"></div>
        ${s.anchor}
      </div>
      <div class="welcome-visual">${s.visual}</div>
    </div>`;

  if (counterEl) {
    counterEl.textContent = `0${welcomeSlideIdx + 1} / 0${slides.length}`;
  }

  stepsBox.innerHTML = slides.map((_, i) =>
    `<button type="button" class="welcome-step-bar${i < welcomeSlideIdx ? ' is-done' : ''}" data-welcome-idx="${i}" aria-label="Slide ${i + 1} of ${slides.length}"${i === welcomeSlideIdx ? ' aria-current="step"' : ''}></button>`
  ).join('');

  if (prevBtn) prevBtn.disabled = welcomeSlideIdx === 0;
  if (nextBtn) nextBtn.textContent = welcomeSlideIdx === slides.length - 1 ? 'Open Tool →' : 'Next →';
}

function openWelcomeTour(startIdx = 0) {
  const overlay = element('welcome-overlay');
  if (!overlay) return;
  welcomeSlideIdx = startIdx;
  const chk = element('welcome-dont-show');
  if (chk) chk.checked = Boolean(safeStorageGet(WELCOME_STORAGE_KEY, false));
  renderWelcomeSlide();
  overlay.hidden = false;
  element('welcome-next-btn')?.focus();
}

function closeWelcomeTour() {
  const overlay = element('welcome-overlay');
  if (!overlay) return;
  const chk = element('welcome-dont-show');
  if (chk && chk.checked) {
    safeStorageSet(WELCOME_STORAGE_KEY, true);
  }
  overlay.hidden = true;
}

function initWelcomeTour() {
  const overlay = element('welcome-overlay');
  if (!overlay) return;

  element('welcome-skip-btn')?.addEventListener('click', closeWelcomeTour);
  element('welcome-prev-btn')?.addEventListener('click', () => {
    if (welcomeSlideIdx > 0) {
      welcomeSlideIdx--;
      renderWelcomeSlide();
    }
  });
  element('welcome-next-btn')?.addEventListener('click', () => {
    const total = welcomeSlidesData().length;
    if (welcomeSlideIdx < total - 1) {
      welcomeSlideIdx++;
      renderWelcomeSlide();
    } else {
      closeWelcomeTour();
    }
  });
  element('welcome-steps')?.addEventListener('click', ev => {
    const btn = ev.target.closest('[data-welcome-idx]');
    if (!btn) return;
    welcomeSlideIdx = Number(btn.dataset.welcomeIdx);
    renderWelcomeSlide();
  });
  element('intro-tour-btn')?.addEventListener('click', () => openWelcomeTour(0));

  document.addEventListener('keydown', ev => {
    if (overlay.hidden) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      closeWelcomeTour();
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      element('welcome-next-btn')?.click();
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      element('welcome-prev-btn')?.click();
    }
  });

  const dismissed = Boolean(safeStorageGet(WELCOME_STORAGE_KEY, false));
  if (!dismissed) {
    openWelcomeTour(0);
  }
}

initWelcomeTour();
