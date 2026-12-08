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
      pill: '1 · Welcome',
      badge: 'Welcome · Step 1 of 4',
      title: 'Master 1D Optimization Visually',
      desc: 'Explore Fibonacci Search and Golden Section Search with live animated plots, classroom-paced tutorials, interactive slicing games, and head-to-head races.',
      chips: ['Calculator Lab', 'Learn Tutorial', 'Game Arena', 'Head-to-Head Race'],
      visual: `
        <div class="welcome-hosts">
          <div class="welcome-host-box is-fib">
            <div class="welcome-host-svg">${geminoSvg}</div>
            <strong>Prof. Gemino</strong>
            <span>Fibonacci Search (ƒ)</span>
          </div>
          <div class="welcome-host-box is-gss">
            <div class="welcome-host-svg">${ferrarizSvg}</div>
            <strong>Prof. Ferrariz</strong>
            <span>Golden Section (φ)</span>
          </div>
        </div>`,
    },
    {
      pill: '2 · Calculator',
      badge: 'Calculator Lab · Step 2 of 4',
      title: 'Type Any Function — Watch Every Iteration',
      desc: 'Start from a blank setup or 1-click Quick Load presets. Type polynomials, sin/cos, exp/ln, or Excel formulas using the Visual Math Keypad.',
      bullets: [
        'Hover anywhere on the curve like Desmos for live (x, f(x)) coordinates.',
        'Reveal iterations 1-by-1 (or click Show all) with explicit x* and f(x*).',
        'Export real Excel (.xlsx) workbooks with live formulas or Print / Save as PDF.',
      ],
      visual: `
        <div class="welcome-mini-card">
          <strong>Visual Math Keypad &amp; Live Preview</strong>
          <div class="welcome-mini-math">f(x) = x<sup>4</sup> &minus; 14x<sup>3</sup> + 60x<sup>2</sup> &minus; 70x</div>
        </div>
        <div class="welcome-mini-card">
          <strong>Explicit Result Summary Strip</strong>
          <div class="welcome-mini-math">x* = <strong>0.862500</strong> &nbsp;&middot;&nbsp; f(x*) = <strong>&minus;24.169896</strong></div>
        </div>`,
    },
    {
      pill: '3 · Learn',
      badge: 'Learn Tutorial · Step 3 of 4',
      title: 'Animated Chalkboard With Live-Solving Numbers',
      desc: 'Switch to Learn Mode to see exactly HOW each method works — at a comfortable classroom pace with speed controls and clickable sub-steps.',
      bullets: [
        'Watch the Telescoping Reduction Factor cancel intermediate Fibonacci terms.',
        'See numbers roll live into place as formulas substitute step-by-step.',
        'Test your intuition on Step 3 (Compare & Predict) before unlocking the verdict.',
      ],
      visual: `
        <div class="welcome-mini-card">
          <strong>Telescoping Reduction Factor</strong>
          <div class="welcome-mini-math">F<sub>4</sub>/F<sub>5</sub> &middot; F<sub>3</sub>/F<sub>4</sub> &middot; F<sub>2</sub>/F<sub>3</sub> &middot; (1+2&epsilon;<sub>1</sub>)/2 = <strong>(1+2&epsilon;<sub>1</sub>)/F<sub>5</sub></strong></div>
        </div>
        <div class="welcome-mini-card is-gss">
          <strong>Golden Ratio Self-Similarity</strong>
          <div class="welcome-mini-math">p<sup>2</sup> &minus; 3p + 1 = 0 &nbsp;&rArr;&nbsp; <strong>p = (3 &minus; &radic;5)/2 &approx; 0.382</strong></div>
        </div>`,
    },
    {
      pill: '4 · Game & Race',
      badge: 'Interactive Arena · Step 4 of 4',
      title: 'Play the Slicing Game or Race Both Methods',
      desc: 'Challenge yourself in Game Mode with music, sound effects, and formula cutscenes — or pit Prof. Gemino against Prof. Ferrariz in Head-to-Head Race Mode!',
      bullets: [
        'Game Mode: Choose which side to discard each step and earn S/A/B ranks.',
        'Race Mode: Watch Fibonacci and Golden Section shrink the same curve side-by-side with live iteration tables.',
      ],
      visual: `
        <div class="welcome-mini-card">
          <strong>Game Arena · Prof. Gemino &amp; Prof. Ferrariz</strong>
          <div class="welcome-mini-math">✂ Slice brackets · ↻ Reuse Combo · ★ Rank S</div>
        </div>
        <div class="welcome-mini-card is-gss">
          <strong>Head-to-Head Race Mode</strong>
          <div class="welcome-mini-math">Fibonacci vs. Golden Section · Side-by-Side Tables</div>
        </div>`,
    },
  ];
}

function renderWelcomeSlide() {
  const stage = element('welcome-stage');
  const stepsBox = element('welcome-steps');
  const prevBtn = element('welcome-prev-btn');
  const nextBtn = element('welcome-next-btn');
  if (!stage || !stepsBox) return;
  const slides = welcomeSlidesData();
  const s = slides[welcomeSlideIdx] || slides[0];

  const chipsHtml = s.chips
    ? `<div class="welcome-chips">${s.chips.map(c => `<span class="welcome-chip">${escapeHtml(c)}</span>`).join('')}</div>`
    : '';
  const bulletsHtml = s.bullets
    ? `<ul class="welcome-bullets">${s.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
    : '';

  stage.innerHTML = `
    <div class="welcome-slide">
      <div class="welcome-copy">
        <span class="welcome-slide-badge">${escapeHtml(s.badge)}</span>
        <h2 id="welcome-title">${escapeHtml(s.title)}</h2>
        <p>${escapeHtml(s.desc)}</p>
        ${chipsHtml}
        ${bulletsHtml}
      </div>
      <div class="welcome-visual">${s.visual}</div>
    </div>`;

  stepsBox.innerHTML = slides.map((item, i) =>
    `<button type="button" class="welcome-step-pill" data-welcome-idx="${i}"${i === welcomeSlideIdx ? ' aria-current="step"' : ''}>${escapeHtml(item.pill)}</button>`
  ).join('');

  if (prevBtn) prevBtn.disabled = welcomeSlideIdx === 0;
  if (nextBtn) nextBtn.textContent = welcomeSlideIdx === slides.length - 1 ? 'Enter Lab →' : 'Next →';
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
