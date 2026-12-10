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
      visual: `
        <svg class="welcome-schematic-svg" viewBox="0 0 320 210" fill="none" aria-hidden="true">
          <rect class="w-plot-keep" x="34" y="22" width="176" height="150" fill="var(--keep-fill)"/>
          <rect class="w-plot-discard" x="210" y="22" width="84" height="150" fill="var(--discard-fill)"/>
          <line x1="34" y1="22" x2="34" y2="172" stroke="var(--panel-line)" stroke-width="1.3"/>
          <line x1="34" y1="172" x2="294" y2="172" stroke="var(--panel-line)" stroke-width="1.3"/>
          <path class="w-plot-curve" d="M34 46 Q130 198 294 34" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round"/>
          <line class="w-plot-guide-a" x1="126" y1="123" x2="126" y2="172" stroke="var(--accent)" stroke-width="1.3" stroke-dasharray="4 3"/>
          <line class="w-plot-guide-b" x1="210" y1="92" x2="210" y2="172" stroke="var(--beta)" stroke-width="1.3" stroke-dasharray="4 3"/>
          <circle class="w-plot-pt-a" cx="126" cy="123" r="5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/>
          <circle class="w-plot-pt-b" cx="210" cy="92" r="5" fill="var(--beta)" stroke="var(--surface)" stroke-width="2"/>
          <circle class="w-plot-star-ring" cx="152" cy="126" r="10" stroke="var(--success)" stroke-width="1.6" fill="none"/>
          <circle class="w-plot-star" cx="152" cy="126" r="5.5" fill="var(--success)" stroke="var(--surface)" stroke-width="2"/>
          <text x="34" y="188" font-size="11" fill="var(--muted)">a₀</text>
          <text class="w-plot-lbl-a" x="126" y="188" text-anchor="middle" font-size="11" font-weight="700" fill="var(--accent)">α₁</text>
          <text class="w-plot-lbl-b" x="210" y="188" text-anchor="middle" font-size="11" font-weight="700" fill="var(--beta)">β₁</text>
          <text x="294" y="188" text-anchor="end" font-size="11" fill="var(--muted)">b₀</text>
          <text class="w-plot-star-lbl" x="152" y="112" text-anchor="middle" font-size="11" font-weight="700" fill="var(--success)">x*</text>
        </svg>`,
    },
    {
      title: 'Learn the Method Step by Step',
      desc: 'Follow Prof. Gemino or Prof. Ferrariz through the exact CCS 239 derivation — from selecting N and computing Fₙ to checking the stopping condition.',
      visual: `
        <ol class="welcome-spine">
          <li style="--i:0"><span class="welcome-spine-num">01</span><span><strong>Bracket</strong> <em>[a<sub>0</sub>, b<sub>0</sub>] &amp; &epsilon;</em></span></li>
          <li style="--i:1"><span class="welcome-spine-num">02</span><span><strong>Plan Ratio</strong> <em>F<sub>n</sub> or p &approx; 0.382</em></span></li>
          <li style="--i:2"><span class="welcome-spine-num">03</span><span><strong>Evaluate</strong> <em>f(&alpha;<sub>k</sub>) vs. f(&beta;<sub>k</sub>)</em></span></li>
          <li style="--i:3"><span class="welcome-spine-num">04</span><span><strong>Narrow Interval</strong> <em>reuse 1 point</em></span></li>
          <li style="--i:4"><span class="welcome-spine-num">05</span><span><strong>Converge</strong> <em>report x* &amp; f(x*)</em></span></li>
        </ol>`,
    },
    {
      title: 'Test Your Intuition and Compare Methods',
      desc: 'Choose which sub-interval to discard in interactive practice rounds, or run Fibonacci Search and Golden Section Search side by side on the same f(x).',
      visual: `
        <div class="welcome-race-bars">
          <div class="welcome-race-row">
            <span>Fibonacci Search <small>F<sub>N+1</sub> planned</small></span>
            <div class="welcome-race-track">
              <div class="welcome-race-target" aria-hidden="true"></div>
              <div class="welcome-race-keep is-fib"></div>
            </div>
          </div>
          <div class="welcome-race-row">
            <span>Golden Section <small>p &approx; 0.382</small></span>
            <div class="welcome-race-track">
              <div class="welcome-race-target" aria-hidden="true"></div>
              <div class="welcome-race-keep is-gss"></div>
            </div>
          </div>
          <div class="welcome-race-legend" aria-hidden="true">
            <span>a₀</span>
            <span class="is-star">x*</span>
            <span>b₀</span>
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
  if (nextBtn) nextBtn.textContent = welcomeSlideIdx === slides.length - 1 ? 'Tour Workspace →' : 'Next →';
}

function openWelcomeTour(startIdx = 0) {
  const overlay = element('welcome-overlay');
  if (!overlay) return;
  closeSpotlightTour();
  welcomeSlideIdx = startIdx;
  const chk = element('welcome-dont-show');
  if (chk) chk.checked = Boolean(safeStorageGet(WELCOME_STORAGE_KEY, false));
  renderWelcomeSlide();
  overlay.hidden = false;
  element('welcome-next-btn')?.focus();
}

function closeWelcomeTour(launchSpotlight = false) {
  const overlay = element('welcome-overlay');
  if (!overlay) return;
  const chk = element('welcome-dont-show');
  if (chk && chk.checked) {
    safeStorageSet(WELCOME_STORAGE_KEY, true);
  }
  overlay.hidden = true;
  if (launchSpotlight) {
    openSpotlightTour(0);
  }
}

// ── Interactive Workspace Spotlight Tour (Prof. Gemino / Prof. Ferrariz) ──
const GSS_TOUR_SEEN_KEY = 'fibLab.gssTourSeen.v1';
const LEARN_TOUR_SEEN_KEY = 'fibLab.learnTourSeen.v1';
const GAME_TOUR_SEEN_KEY = 'fibLab.gameTourSeen.v1';
const RACE_TOUR_SEEN_KEY = 'fibLab.raceTourSeen.v1';
let spotlightIdx = 0;
let spotlightHost = 'fib';
let spotlightScope = 'calc';
let spotlightResizeHandler = null;
let gssTourTimer = null;
let learnTourTimer = null;
let gameTourTimer = null;
let raceTourTimer = null;

function spotlightStepsData(host = spotlightHost, scope = spotlightScope) {
  if (scope === 'race') {
    return [
      {
        selector: '#race .race-setup-bar',
        host: 'fib',
        mood: 'excited',
        placement: 'bottom',
        title: 'Race Setup & Prediction',
        body: 'Enter any f(x), pick a preset, or click 🎲 Random Race — and bet on Prof. Gemino, Prof. Ferrariz, or a Tie before you start!',
      },
      {
        selector: '#race .race-controls',
        host: 'gss',
        mood: 'happy',
        placement: 'bottom',
        title: 'Playback, Speed & Lead Tracker',
        body: 'Play the synchronized race, step backward or forward, adjust speed (0.5×, 1×, 2×), and watch the live lead tracker.',
      },
      {
        selector: '#race .race-lanes',
        host: 'fib',
        mood: 'thinking',
        placement: 'top',
        title: 'Side-by-Side Race Lanes',
        body: 'Watch Fibonacci Search and Golden Section Search narrow the exact same interval [a₀, b₀] side by side with live professor reactions.',
      },
      {
        selector: '#race #race-fib-table-wrap',
        host: 'gss',
        mood: 'victory',
        placement: 'top',
        title: 'Progressive Iteration Tables',
        body: 'Compare every iteration row by row below each lane — and see who finishes first with the tightest bracket!',
      },
    ];
  }
  if (scope === 'game') {
    const isGss = host === 'gss';
    return [
      {
        selector: '#game-diff-tiers',
        host,
        mood: 'excited',
        placement: 'bottom',
        title: 'Pick a Difficulty Tier',
        body: isGss
          ? 'Welcome to Golden Section Game Mode! Click Easy (1.0×), Medium (1.25×), or Difficult (1.5×) to roll a fresh random unimodal function — click again anytime for a new round!'
          : 'Welcome to Fibonacci Game Mode! Click Easy (1.0×), Medium (1.25×), or Difficult (1.5×) to roll a fresh random unimodal function — click again anytime for a new round!',
      },
      {
        selector: '#game-form-grid',
        host,
        mood: 'happy',
        placement: 'right',
        title: 'Custom Function & Bounds',
        body: isGss
          ? 'Want your own challenge? Type any f(x), bounds [a₀, b₀], and tolerance ε here — standard math and Excel formulas both work.'
          : 'Want your own challenge? Type any f(x), bounds [a₀, b₀], tolerance ε, and ε₁ here — standard math and Excel formulas both work.',
      },
      {
        selector: '#game .game-preview-box',
        host,
        mood: 'thinking',
        placement: 'top',
        title: 'Live Terrain Preview',
        body: 'Inspect the curve over [a₀, b₀] before launching so you can preview the terrain and planned iterations.',
      },
      {
        selector: '#game .game-setup-footer',
        host,
        mood: 'celebrate',
        placement: 'top',
        title: 'Interactive Slice & Start Mission',
        body: 'Keep Interactive Slice Mode checked to choose which side to discard yourself for combos and S-rank, then click Start Mission!',
      },
    ];
  }
  if (scope === 'learn') {
    const isGss = host === 'gss';
    return [
      {
        selector: '#learn .learn-steps',
        host,
        mood: 'happy',
        placement: 'right',
        title: 'Tutorial Steps',
        body: isGss
          ? 'Welcome to Learn Mode! Follow the 5 Golden Section steps in order — or click any step here to jump straight to it.'
          : 'Welcome to Learn Mode! Follow the 5 Fibonacci Search steps in order — or click any step here to jump straight to it.',
      },
      {
        selector: '#learn .learn-stage',
        host,
        mood: 'thinking',
        placement: 'left',
        title: 'Animated Tutorial Board',
        body: 'Watch every formula and number solve step by step in real time. Click any step block or sub-step pill to jump directly to that part.',
      },
      {
        selector: '#learn .learn-stage-bar',
        host,
        mood: 'happy',
        placement: 'top',
        title: 'Playback & Speed Controls',
        body: 'Play or pause the animation, replay all steps, adjust pacing (0.5×, 1×, 2×), or move between Previous and Next steps.',
      },
      {
        selector: '#learn .learn-sidebar',
        host,
        mood: 'celebrate',
        placement: 'left',
        title: 'Formula & Interactive Controls',
        body: isGss
          ? 'Adjust the interval [a₀, b₀], tolerance ε, or ratio p here and watch the entire Golden Section derivation update live!'
          : 'Adjust the interval [a₀, b₀], tolerance ε, and ε₁ here and watch the entire Fibonacci derivation update live!',
      },
    ];
  }
  if (host === 'gss') {
    return [
      {
        selector: '#setup-panel',
        panel: 'setup',
        host: 'gss',
        mood: 'happy',
        placement: 'right',
        title: 'Golden Section Set-up',
        body: 'Welcome to Golden Section Search! Choose Minimize or Maximize, enter f(x), bounds [a₀, b₀], and tolerance ε — no ε₁ is needed since p ≈ 0.382 stays constant.',
      },
      {
        selector: '#plot-panel',
        panel: 'plot',
        host: 'gss',
        mood: 'thinking',
        placement: 'left',
        title: 'Live Plot',
        body: 'Watch f(x), interior points αₖ and βₖ, and each 38.2% interval reduction animate in real time. Hover anywhere on the curve to inspect values.',
      },
      {
        selector: '#inspector-panel',
        panel: 'inspector',
        host: 'gss',
        mood: 'excited',
        placement: 'left',
        title: 'Step-by-Step Breakdown',
        body: 'Follow each Golden Section iteration here — constant ratio p = (3 − √5)/2, evaluations f(αₖ) vs. f(βₖ), and which sub-interval is retained.',
      },
      {
        selector: '.transport',
        panel: 'plot',
        host: 'gss',
        mood: 'happy',
        placement: 'top',
        title: 'Playback & Timeline',
        body: 'Use Play, Next, or Previous to step through the search at your own pace, adjust the speed, or scrub the timeline to any iteration.',
      },
      {
        selector: '#history-panel',
        panel: 'history',
        host: 'gss',
        mood: 'excited',
        placement: 'top',
        title: 'Iteration Table & Exports',
        body: 'Every Golden Section iteration records here until bₖ − aₖ ≤ ε, then reveals x* and f(x*) — ready to print as PDF or export to Excel.',
      },
      {
        selector: '.header-inner',
        panel: 'plot',
        host: 'gss',
        mood: 'celebrate',
        placement: 'bottom',
        title: 'Switch Methods or Modes',
        body: 'Switch back to Fibonacci Search anytime, or jump into Learn, Game, and Race modes up here. Enjoy Golden Section Search!',
      },
    ];
  }
  return [
    {
      selector: '#setup-panel',
      panel: 'setup',
      host: 'fib',
      mood: 'happy',
      placement: 'right',
      title: 'Set-up Panel',
      body: 'Welcome to Fibonacci Search! Start here by entering your function f(x), interval [a₀, b₀], tolerance ε, and ε₁ — or pick a Quick Load preset and press Calculate.',
    },
    {
      selector: '#plot-panel',
      panel: 'plot',
      host: 'fib',
      mood: 'thinking',
      placement: 'left',
      title: 'Live Plot',
      body: 'Here is the live plot! Watch f(x), trial points αₖ and βₖ, and the shaded retained and discarded intervals animate in real time — hover anywhere to inspect values.',
    },
    {
      selector: '#inspector-panel',
      panel: 'inspector',
      host: 'fib',
      mood: 'excited',
      placement: 'left',
      title: 'Step-by-Step Breakdown',
      body: 'Follow the exact CCS 239 calculations for the active iteration here — Fibonacci ratios pₖ, evaluations f(αₖ) vs. f(βₖ), and which sub-interval gets kept.',
    },
    {
      selector: '.transport',
      panel: 'plot',
      host: 'fib',
      mood: 'happy',
      placement: 'top',
      title: 'Playback & Timeline',
      body: 'Use Play, Next, or Previous to step through the search at your own pace, adjust the speed, or scrub the timeline directly to any iteration.',
    },
    {
      selector: '#history-panel',
      panel: 'history',
      host: 'fib',
      mood: 'excited',
      placement: 'top',
      title: 'Iteration Table & Exports',
      body: 'Every iteration records here row by row. When the search converges, x* and f(x*) appear below — ready to print as PDF or export to Excel.',
    },
    {
      selector: '.header-inner',
      panel: 'plot',
      host: 'fib',
      mood: 'celebrate',
      placement: 'bottom',
      title: 'Methods & Workspace Modes',
      body: 'Click Golden Section up here to meet Prof. Ferrariz, or explore Learn, Game, and Race modes anytime. You are all set!',
    },
  ];
}

function positionSpotlightStep() {
  const tour = element('spotlight-tour');
  const hole = element('spotlight-hole');
  const card = element('spotlight-card');
  if (!tour || tour.hidden || !hole || !card) return;
  const steps = spotlightStepsData();
  const s = steps[spotlightIdx] || steps[0];
  const target = document.querySelector(s.selector);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 6;
  const gap = 16;

  if (target) {
    let rect = target.getBoundingClientRect();
    if (rect.bottom > vh - 12 || rect.top < 12) {
      target.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
      rect = target.getBoundingClientRect();
    }
    const top = Math.min(Math.max(4, rect.top - pad), vh - 40);
    const left = Math.min(Math.max(4, rect.left - pad), vw - 48);
    const width = Math.min(vw - left - 4, rect.width + pad * 2);
    const height = Math.min(vh - top - 4, rect.height + pad * 2);
    hole.style.top = `${top}px`;
    hole.style.left = `${left}px`;
    hole.style.width = `${Math.max(40, width)}px`;
    hole.style.height = `${Math.max(32, height)}px`;

    // Measure card dimensions after content render
    const cw = card.offsetWidth || 350;
    const ch = card.offsetHeight || 210;
    let cTop = top;
    let cLeft = left;

    if (s.placement === 'right' && rect.right + gap + cw <= vw - 12) {
      cLeft = rect.right + gap;
      cTop = rect.top + 18;
    } else if (s.placement === 'left' && rect.left - gap - cw >= 12) {
      cLeft = rect.left - gap - cw;
      cTop = rect.top + 18;
    } else if (s.placement === 'top' && rect.top - gap - ch >= 12) {
      cTop = rect.top - gap - ch;
      cLeft = rect.left + (rect.width - cw) / 2;
    } else if (s.placement === 'bottom' && rect.bottom + gap + ch <= vh - 12) {
      cTop = rect.bottom + gap;
      cLeft = rect.left + (rect.width - cw) / 2;
    } else if (rect.bottom + gap + ch <= vh - 12) {
      cTop = rect.bottom + gap;
      cLeft = rect.left + (rect.width - cw) / 2;
    } else if (rect.top - gap - ch >= 12) {
      cTop = rect.top - gap - ch;
      cLeft = rect.left + (rect.width - cw) / 2;
    } else {
      cTop = vh - ch - 18;
      cLeft = vw - cw - 18;
    }

    cTop = Math.min(Math.max(12, cTop), Math.max(12, vh - ch - 12));
    cLeft = Math.min(Math.max(12, cLeft), Math.max(12, vw - cw - 12));

    card.style.top = `${Math.round(cTop)}px`;
    card.style.left = `${Math.round(cLeft)}px`;
  }
}

function renderSpotlightStep() {
  const steps = spotlightStepsData();
  const s = steps[spotlightIdx] || steps[0];
  const portrait = element('spotlight-portrait');
  const kicker = element('spotlight-kicker');
  const title = element('spotlight-title');
  const body = element('spotlight-body');
  const dots = element('spotlight-dots');
  const prevBtn = element('spotlight-prev-btn');
  const nextBtn = element('spotlight-next-btn');

  // Ensure mobile workspace panel tab shows the target element
  const ws = element('workspace');
  if (ws && s.panel) {
    ws.dataset.panel = s.panel;
  }

  const tour = element('spotlight-tour');
  const host = s.host === 'gss' ? 'gss' : 'fib';
  const hostName = host === 'gss' ? 'PROF. FERRARIZ' : 'PROF. GEMINO';
  if (tour) tour.dataset.host = host;

  if (portrait) {
    portrait.innerHTML = typeof renderGameCharacterSvg === 'function' ? renderGameCharacterSvg(host, s.mood || 'happy') : '';
  }
  if (kicker) kicker.textContent = `${hostName} · 0${spotlightIdx + 1} / 0${steps.length}`;
  if (title) title.textContent = s.title;
  if (body) body.textContent = s.body;
  if (dots) {
    dots.innerHTML = steps.map((_, i) =>
      `<span class="spotlight-dot${i === spotlightIdx ? ' is-active' : i < spotlightIdx ? ' is-done' : ''}"></span>`
    ).join('');
  }
  if (prevBtn) prevBtn.disabled = spotlightIdx === 0;
  if (nextBtn) nextBtn.textContent = spotlightIdx === steps.length - 1 ? 'Start Exploring ✓' : 'Next →';

  requestAnimationFrame(positionSpotlightStep);
}

function openSpotlightTour(startIdx = 0, hostOverride = null, scopeOverride = 'calc') {
  const tour = element('spotlight-tour');
  if (!tour) return;
  const shell = element('app-shell');
  spotlightScope = scopeOverride === 'learn' || scopeOverride === 'game' || scopeOverride === 'race' ? scopeOverride : 'calc';
  // Switch to target workspace so all panels are visible
  if (spotlightScope === 'calc' && shell && shell.dataset.view !== 'lab') {
    element('lab-nav')?.click();
  }
  spotlightHost = hostOverride || (shell?.dataset.method === 'gss' ? 'gss' : 'fib');
  spotlightIdx = startIdx;
  tour.hidden = false;
  renderSpotlightStep();
  element('spotlight-next-btn')?.focus();

  if (!spotlightResizeHandler) {
    spotlightResizeHandler = () => positionSpotlightStep();
    window.addEventListener('resize', spotlightResizeHandler);
  }
}

function closeSpotlightTour() {
  const tour = element('spotlight-tour');
  if (!tour || tour.hidden) return;
  if (spotlightScope === 'learn') {
    safeStorageSet(LEARN_TOUR_SEEN_KEY, true);
  } else if (spotlightScope === 'game') {
    safeStorageSet(GAME_TOUR_SEEN_KEY, true);
  } else if (spotlightScope === 'race') {
    safeStorageSet(RACE_TOUR_SEEN_KEY, true);
  } else if (spotlightHost === 'gss') {
    safeStorageSet(GSS_TOUR_SEEN_KEY, true);
  }
  tour.hidden = true;
  if (spotlightResizeHandler) {
    window.removeEventListener('resize', spotlightResizeHandler);
    spotlightResizeHandler = null;
  }
}

function initWelcomeTour() {
  const overlay = element('welcome-overlay');
  if (!overlay) return;

  element('welcome-skip-btn')?.addEventListener('click', () => closeWelcomeTour(false));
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
      closeWelcomeTour(true);
    }
  });
  element('welcome-steps')?.addEventListener('click', ev => {
    const btn = ev.target.closest('[data-welcome-idx]');
    if (!btn) return;
    welcomeSlideIdx = Number(btn.dataset.welcomeIdx);
    renderWelcomeSlide();
  });
  element('intro-tour-btn')?.addEventListener('click', () => openWelcomeTour(0));

  // Trigger Prof. Ferrariz's Golden Section Spotlight Tour on first click of Golden Section mode
  document.querySelector('#method-switch button[data-method="gss"]')?.addEventListener('click', () => {
    if (safeStorageGet(GSS_TOUR_SEEN_KEY, false)) return;
    if (gssTourTimer) clearTimeout(gssTourTimer);
    const delay = document.documentElement.dataset.motion === 'instant' ? 60 : 720;
    gssTourTimer = setTimeout(() => {
      gssTourTimer = null;
      const shell = element('app-shell');
      const welcome = element('welcome-overlay');
      if (shell && shell.dataset.method === 'gss' && shell.dataset.view === 'lab' && (!welcome || welcome.hidden)) {
        openSpotlightTour(0, 'gss', 'calc');
      }
    }, delay);
  });

  // Trigger Learn Mode Spotlight Tour on first click of Learn tab
  element('learn-nav')?.addEventListener('click', () => {
    if (safeStorageGet(LEARN_TOUR_SEEN_KEY, false)) return;
    if (learnTourTimer) clearTimeout(learnTourTimer);
    const delay = document.documentElement.dataset.motion === 'instant' ? 60 : 720;
    learnTourTimer = setTimeout(() => {
      learnTourTimer = null;
      const shell = element('app-shell');
      const welcome = element('welcome-overlay');
      if (shell && shell.dataset.view === 'learn' && (!welcome || welcome.hidden)) {
        openSpotlightTour(0, shell.dataset.method === 'gss' ? 'gss' : 'fib', 'learn');
      }
    }, delay);
  });

  // Trigger Game Mode Spotlight Tour on first click of Game tab
  element('game-nav')?.addEventListener('click', () => {
    if (safeStorageGet(GAME_TOUR_SEEN_KEY, false)) return;
    if (gameTourTimer) clearTimeout(gameTourTimer);
    const delay = document.documentElement.dataset.motion === 'instant' ? 60 : 880;
    gameTourTimer = setTimeout(() => {
      gameTourTimer = null;
      const shell = element('app-shell');
      const welcome = element('welcome-overlay');
      const setup = element('game-setup');
      if (shell && shell.dataset.view === 'game' && setup && !setup.hidden && (!welcome || welcome.hidden)) {
        openSpotlightTour(0, shell.dataset.method === 'gss' ? 'gss' : 'fib', 'game');
      }
    }, delay);
  });

  // Trigger Race Mode Spotlight Tour on first click of Race tab
  element('race-nav')?.addEventListener('click', () => {
    if (safeStorageGet(RACE_TOUR_SEEN_KEY, false)) return;
    if (raceTourTimer) clearTimeout(raceTourTimer);
    const delay = document.documentElement.dataset.motion === 'instant' ? 60 : 620;
    raceTourTimer = setTimeout(() => {
      raceTourTimer = null;
      const shell = element('app-shell');
      const welcome = element('welcome-overlay');
      if (shell && shell.dataset.view === 'race' && (!welcome || welcome.hidden)) {
        openSpotlightTour(0, 'fib', 'race');
      }
    }, delay);
  });

  // Spotlight tour controls
  element('spotlight-skip-btn')?.addEventListener('click', closeSpotlightTour);
  element('spotlight-prev-btn')?.addEventListener('click', () => {
    if (spotlightIdx > 0) {
      spotlightIdx--;
      renderSpotlightStep();
    }
  });
  element('spotlight-next-btn')?.addEventListener('click', () => {
    const total = spotlightStepsData().length;
    if (spotlightIdx < total - 1) {
      spotlightIdx++;
      renderSpotlightStep();
    } else {
      closeSpotlightTour();
    }
  });

  document.addEventListener('keydown', ev => {
    const tour = element('spotlight-tour');
    if (tour && !tour.hidden) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        closeSpotlightTour();
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        element('spotlight-next-btn')?.click();
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        element('spotlight-prev-btn')?.click();
      }
      return;
    }
    if (overlay.hidden) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      closeWelcomeTour(false);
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
