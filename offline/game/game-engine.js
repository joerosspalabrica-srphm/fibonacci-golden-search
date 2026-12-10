/* ============================================================
   Game Mode Engine — Prof. Gemino (Fib) & Prof. Ferrariz (GSS)
   Driven 100% by real CCS 239 solvers (runSearch / runGssSearch)
   ============================================================ */

const GAME_MISSIONS = {
  fib: [
    {
      id: 'fib-lecture',
      title: '01 · Lecture Quartic',
      badge: 'N = 4 · Classic',
      draft: { expression: 'x^4 - 14x^3 + 60x^2 - 70x', a: '0', b: '2', tolerance: '0.3', perturbation: '0.1' },
      brief: 'Classic CCS 239 quartic! I will plan F₅ = 8 ahead of time — then we slice down [0, 2] to width 0.3 together!',
    },
    {
      id: 'fib-tie',
      title: '02 · Exact Tie Quadratic',
      badge: 'Tie Rule',
      draft: { expression: '(x - 1)^2 + 2', a: '0', b: '2', tolerance: '0.3', perturbation: '0.1' },
      brief: 'Watch out for exact ties! Whenever f(α) = f(β), our CCS 239 rule keeps the LEFT bracket [a, β].',
    },
    {
      id: 'fib-exp',
      title: '03 · Exponential Valley',
      badge: 'Steep Curve',
      draft: { expression: 'exp(x) - 3*x + 2', a: '0', b: '2', tolerance: '0.3', perturbation: '0.1' },
      brief: 'A smooth exponential valley — reuse trial points every step to rack up a Reuse Combo!',
    },
    {
      id: 'fib-boss',
      title: '04 · 2-Valley Trap',
      badge: 'BOSS',
      isBoss: true,
      draft: { expression: '-1.35*exp(-((x-0.28)/0.16)^2) - 0.85*exp(-((x-1.45)/0.32)^2)', a: '0', b: '2', tolerance: '0.3', perturbation: '0.1' },
      brief: 'BOSS ALERT! This curve has TWO valleys (non-unimodal). Watch closely — Fibonacci Search assumes unimodality and can get tricked!',
    },
  ],
  gss: [
    {
      id: 'gss-ex9',
      title: '01 · Example 9 (Excel)',
      badge: 'Minimize · p≈0.382',
      draft: { expression: '3x^2 - 6x + 5', a: '0.5', b: '2', tolerance: '0.1', goal: 'min' },
      brief: 'Welcome to Golden Section! Using constant ratio p = (3 − √5)/2 ≈ 0.382, we reuse one evaluation EVERY single step automatically.',
    },
    {
      id: 'gss-max',
      title: '02 · Peak Maximizer',
      badge: 'Maximize',
      draft: { expression: '-(3x^2 - 6x + 5) + 10', a: '0.5', b: '2', tolerance: '0.1', goal: 'max' },
      brief: 'Flip the rule! In Maximize mode, we keep the HIGHER trial point and slice away the lower side.',
    },
    {
      id: 'gss-excel',
      title: '03 · Excel Formula Lab',
      badge: '=LN(A2^2+1)-COS',
      draft: { expression: '=LN(A2^2 + 1) - COS(A2)', a: '-1', b: '1.5', tolerance: '0.15', goal: 'min' },
      brief: 'Paste straight from Excel! Our parser understands =LN(A2^2 + 1) - COS(A2) natively.',
    },
    {
      id: 'gss-boss',
      title: '04 · 2-Valley Trap',
      badge: 'BOSS',
      isBoss: true,
      draft: { expression: '-1.35*exp(-((x-0.28)/0.16)^2) - 0.85*exp(-((x-1.45)/0.32)^2)', a: '0', b: '2', tolerance: '0.2', goal: 'min' },
      brief: 'BOSS ALERT! Two valleys on [0, 2] — Golden Section is fast, but without unimodality it can discard the deeper valley!',
    },
  ],
};

const GAME_INPUT_IDS = ['game-fx', 'game-a', 'game-b', 'game-tol', 'game-eps1'];

const GAME_DIFFICULTIES = {
  easy: { key: 'easy', label: 'EASY', mult: 1.0, multLabel: '1.0×', minSteps: 3, maxSteps: 4 },
  medium: { key: 'medium', label: 'MEDIUM', mult: 1.25, multLabel: '1.25×', minSteps: 5, maxSteps: 7 },
  difficult: { key: 'difficult', label: 'DIFFICULT', mult: 1.5, multLabel: '1.5×', minSteps: 8, maxSteps: 12 },
};

const GAME_DIFF_SPEECH = {
  fib: {
    easy: [
      'Warm-up round! A clean quadratic bowl — just 3–4 Fibonacci slices to trap the minimum.',
      'Easy tier locked! Crisp integer bounds and generous ε — perfect for practicing your bracket cuts.',
    ],
    medium: [
      'Stepping it up! Expect an asymmetric curve and 5–7 Fibonacci slices — rack up those Reuse Combos for 1.25× score!',
      'Medium challenge! Smooth asymmetric terrain ahead — watch how pₖ tightens every step.',
    ],
    difficult: [
      'Difficult mode! Razor-thin ε on a subtle valley — 8–12 precision Fibonacci cuts for a 1.5× score bonus!',
      'Boss-level precision! Tight tolerance and a sneaky curve — stay sharp for 8–12 Fibonacci iterations!',
    ],
  },
  gss: {
    easy: [
      'Warm-up round! Smooth quadratic terrain — 3–4 Golden Section shrinks at constant ratio p ≈ 0.382.',
      'Easy tier ready! Clean integer bounds so you can watch point reuse kick in effortlessly.',
    ],
    medium: [
      'Medium challenge! Asymmetric curve ahead — 5–7 Golden Section shrinks with a 1.25× score multiplier!',
      'Turning up the heat! 5–7 shrinks at p = (3 − √5)/2 — every single step saves 1 function evaluation.',
    ],
    difficult: [
      'Difficult tier! Tight ε on a subtle curve — 8–12 Golden Section shrinks for a 1.5× score bonus!',
      'Precision gauntlet! Watch the golden ratio zoom deep into this curve over 8–12 crisp shrinks!',
    ],
  },
};

const GAME_BLANK_DRAFTS = {
  fib: { expression: '', a: '', b: '', tolerance: '', perturbation: '' },
  gss: { expression: '', a: '', b: '', tolerance: '', goal: 'min' },
};

const gameState = {
  screen: 'setup', // 'setup' | 'arena'
  missionIdx: { fib: -1, gss: -1 },
  selectedDifficulty: 'medium',
  activeDifficulty: null, // null | 'easy' | 'medium' | 'difficult'
  activeRandomSpeech: '',
  lastRandomExpr: { fib: '', gss: '' },
  draft: {
    fib: { ...GAME_BLANK_DRAFTS.fib },
    gss: { ...GAME_BLANK_DRAFTS.gss },
  },
  goal: 'min',
  interactive: true,
  autoPlay: false,
  skipCutscene: false,
  run: null,
  stepIdx: 0,
  phase: 'place', // 'place' | 'compare' | 'slicing' | 'resolved' | 'done'
  placeProgress: 0,
  sliceProgress: 0,
  camera: { a: 0, b: 2 },
  streak: 0,
  evalsSaved: 0,
  attempts: 0,
  correct: 0,
  rafId: 0,
  autoTimer: 0,
  typeTimer: 0,
  sfxTimer: 0,
  transitionMidTimer: 0,
  transitionTimer: 0,
  cutsceneTimers: [],
  cutsceneOnDone: null,
  resizeRafId: 0,
  fullDialogue: '',
  isBossMission: false,
};

function gameClearTimers() {
  cancelAnimationFrame(gameState.rafId);
  clearTimeout(gameState.autoTimer);
  clearInterval(gameState.typeTimer);
  clearTimeout(gameState.sfxTimer);
  gameState.rafId = 0;
  gameState.autoTimer = 0;
  gameState.typeTimer = 0;
  gameState.sfxTimer = 0;
}

function gameSyncAudioButtons() {
  const bgmOn = GameAudio.isBgmEnabled();
  const sfxOn = GameAudio.isSfxEnabled();
  for (const id of ['game-bgm-btn', 'game-setup-bgm-btn']) {
    const btn = element(id);
    if (btn) {
      btn.setAttribute('aria-pressed', String(bgmOn));
      btn.textContent = bgmOn ? '♪ Music: ON' : '♪ Music: OFF';
    }
  }
  for (const id of ['game-sfx-btn', 'game-setup-sfx-btn']) {
    const btn = element(id);
    if (btn) {
      btn.setAttribute('aria-pressed', String(sfxOn));
      btn.textContent = sfxOn ? '🔊 SFX: ON' : '🔇 SFX: OFF';
    }
  }
}

function gameSetActionStatus(text) {
  const statusEl = element('game-action-status');
  if (!statusEl) return;
  if (text) {
    statusEl.textContent = text;
    statusEl.hidden = false;
  } else {
    statusEl.textContent = '';
    statusEl.hidden = true;
  }
}

function playModeTransition(kind, onMidpoint) {
  const overlay = element('game-transition');
  const backdrop = element('gt-backdrop');
  clearTimeout(gameState.transitionMidTimer);
  clearTimeout(gameState.transitionTimer);
  gameState.transitionMidTimer = 0;
  gameState.transitionTimer = 0;

  if (!overlay || isInstantMode()) {
    if (overlay) {
      overlay.hidden = true;
      overlay.classList.remove('is-active');
    }
    if (onMidpoint) onMidpoint();
    return;
  }

  const targetMethod = kind === 'method-gss' ? 'gss' : kind === 'method-fib' ? 'fib' : activeMethod;
  const host = getGameHostInfo(targetMethod);

  let crest = host.crest;
  let title = 'ENTERING GAME MODE';
  let sub = host.subtitle;
  let midMs = 230;
  let totalMs = 740;
  let backdropHtml = '';

  if (kind === 'lab') {
    crest = targetMethod === 'gss' ? 'φ' : 'ƒ';
    title = 'CALCULATOR LAB';
    sub = `${host.name} · Precision Workspace`;
    midMs = 170;
    totalMs = 450;
  } else if (kind === 'learn') {
    crest = targetMethod === 'gss' ? 'φ' : '∑';
    title = 'CONCEPT GUIDE';
    sub = targetMethod === 'gss' ? 'Golden Ratio · Visual Intuition' : 'Fibonacci Sequence · Visual Intuition';
    midMs = 180;
    totalMs = 490;
  } else if (kind === 'race') {
    crest = 'VS';
    title = 'HEAD-TO-HEAD RACE';
    sub = 'Prof. Gemino (Fibonacci) vs. Prof. Ferrariz (Golden Section)';
    midMs = 200;
    totalMs = 540;
  } else if (kind === 'method-fib') {
    crest = 'ƒ';
    title = 'FIBONACCI SEARCH';
    sub = 'Prof. Gemino · Discrete Optimal Bracket';
    midMs = 210;
    totalMs = 580;
    backdropHtml = `<div class="gt-fib-strip"><span>F₀=1</span><span>·</span><span>F₁=1</span><span>·</span><span>F₂=2</span><span>·</span><span>F₃=3</span><span>·</span><span>F₄=5</span><span>·</span><span>F₅=8</span><span>·</span><span>F₆=13</span></div>`;
  } else if (kind === 'method-gss') {
    crest = 'φ';
    title = 'GOLDEN SECTION';
    sub = 'Prof. Ferrariz · Constant Ratio (3 − √5)/2';
    midMs = 210;
    totalMs = 580;
    backdropHtml = `<svg class="gt-gss-spiral" viewBox="0 0 320 200" fill="none" aria-hidden="true">
      <rect x="10" y="10" width="300" height="180" stroke="#fde68a" stroke-width="1.4" opacity="0.7"/>
      <line x1="195" y1="10" x2="195" y2="190" stroke="#fde68a" stroke-width="1.2" opacity="0.6"/>
      <line x1="195" y1="121" x2="310" y2="121" stroke="#fde68a" stroke-width="1.2" opacity="0.5"/>
      <path d="M10 190 A180 180 0 0 1 190 10 A115 115 0 0 1 305 125 A69 69 0 0 1 236 194 A42 42 0 0 1 194 152" stroke="#fef3c7" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`;
  }

  overlay.dataset.kind = kind;
  element('gt-crest').textContent = crest;
  element('gt-title').textContent = title;
  element('gt-sub').textContent = sub;
  if (backdrop) backdrop.innerHTML = backdropHtml;

  overlay.hidden = false;
  overlay.classList.add('is-active');
  for (const el of overlay.querySelectorAll('.gt-shutter, .gt-badge')) {
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  }

  if (kind === 'method-fib' || kind === 'method-gss') {
    GameAudio.sfx.methodSwitch(targetMethod);
  } else if (kind === 'game') {
    GameAudio.sfx.transition();
  } else {
    GameAudio.sfx.blip();
  }

  gameState.transitionMidTimer = setTimeout(() => {
    gameState.transitionMidTimer = 0;
    if (onMidpoint) onMidpoint();
  }, midMs);

  gameState.transitionTimer = setTimeout(() => {
    overlay.hidden = true;
    overlay.classList.remove('is-active');
    gameState.transitionTimer = 0;
  }, totalMs);
}

function playGameTransition(onMidpoint) {
  playModeTransition('game', onMidpoint);
}

function gameCurrentMissionList() {
  return GAME_MISSIONS[activeMethod] || GAME_MISSIONS.fib;
}

function gameCurrentMission() {
  const list = gameCurrentMissionList();
  const idx = gameState.missionIdx[activeMethod];
  return typeof idx === 'number' && idx >= 0 ? list[idx] || null : null;
}

function gameSetSetupDraft(draft, isBoss = false) {
  gameState.isBossMission = Boolean(isBoss);
  gameState.draft[activeMethod] = { ...draft };
  element('game-fx').value = draft.expression ?? '';
  element('game-a').value = draft.a ?? '';
  element('game-b').value = draft.b ?? '';
  element('game-tol').value = draft.tolerance ?? '';
  if (activeMethod === 'fib') {
    element('game-eps1').value = draft.perturbation ?? '';
  } else {
    gameState.goal = draft.goal === 'max' ? 'max' : 'min';
    for (const btn of element('game-goal-toggle').querySelectorAll('button[data-game-goal]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.gameGoal === gameState.goal));
    }
  }
  if (typeof updateMathLivePreview === 'function') {
    updateMathLivePreview('game-fx', 'game-math-preview');
  }
  renderGameSetupPreview();
}

function clearGameSetup() {
  GameAudio.sfx.blip();
  gameState.missionIdx[activeMethod] = -1;
  gameState.isBossMission = false;
  gameState.activeDifficulty = null;
  gameState.activeRandomSpeech = '';
  const blank = { ...GAME_BLANK_DRAFTS[activeMethod] };
  gameState.draft[activeMethod] = blank;
  syncGameDifficultyButtons();
  gameSetSetupDraft(blank, false);
}

// ============================================================
// Guaranteed-Unimodal Random Function Generator (Easy/Med/Diff)
// ============================================================
function syncGameDifficultyButtons() {
  const wrap = element('game-diff-tiers');
  if (!wrap) return;
  for (const btn of wrap.querySelectorAll('button[data-game-diff]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.gameDiff === gameState.activeDifficulty));
  }
}

function syncGameDiffPill(pillEl, diffKey) {
  if (!pillEl) return;
  pillEl.classList.remove('is-easy', 'is-medium', 'is-difficult');
  const cfg = diffKey ? GAME_DIFFICULTIES[diffKey] : null;
  if (!cfg) {
    pillEl.hidden = true;
    return;
  }
  pillEl.textContent = `${cfg.label} · ${cfg.multLabel}`;
  pillEl.classList.add(`is-${cfg.key}`);
  pillEl.hidden = false;
}

function rndPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function fmtCoeff(n) {
  const v = Math.abs(n) < 1e-9 ? 0 : Number(n.toFixed(2));
  return String(v);
}

function fmtShiftX(h) {
  const v = Number(h.toFixed(2));
  if (Math.abs(v) < 1e-9) return 'x';
  return v > 0 ? `(x - ${fmtCoeff(v)})` : `(x + ${fmtCoeff(-v)})`;
}

function fmtConstTerm(c) {
  const v = Number(c.toFixed(2));
  if (Math.abs(v) < 1e-9) return '';
  return v > 0 ? ` + ${fmtCoeff(v)}` : ` - ${fmtCoeff(-v)}`;
}

function verifyGameUnimodal(evaluate, a, b, isMax) {
  const N = 120;
  const ys = [];
  let minY = Infinity;
  let maxY = -Infinity;
  let optIdx = 0;
  for (let i = 0; i <= N; i++) {
    const x = i === N ? b : a + ((b - a) * i) / N;
    const y = evaluate(x);
    if (!Number.isFinite(y)) return false;
    ys.push(y);
    if (y < minY) {
      minY = y;
      if (!isMax) optIdx = i;
    }
    if (y > maxY) {
      maxY = y;
      if (isMax) optIdx = i;
    }
  }
  if (maxY - minY < 1e-4) return false;
  if (optIdx < 4 || optIdx > N - 4) return false;
  const eps = 1e-9 * Math.max(1, maxY - minY);
  if (!isMax) {
    for (let i = 1; i <= optIdx; i++) {
      if (ys[i] > ys[i - 1] + eps) return false;
    }
    for (let i = optIdx + 1; i <= N; i++) {
      if (ys[i] < ys[i - 1] - eps) return false;
    }
  } else {
    for (let i = 1; i <= optIdx; i++) {
      if (ys[i] < ys[i - 1] - eps) return false;
    }
    for (let i = optIdx + 1; i <= N; i++) {
      if (ys[i] > ys[i - 1] + eps) return false;
    }
  }
  return true;
}

function buildRandomCandidate(method, diffKey, isMax) {
  const isGss = method === 'gss';
  const wrapGoal = draft => (isGss ? { ...draft, goal: isMax ? 'max' : 'min' } : draft);

  if (diffKey === 'easy') {
    const width = rndPick([1, 2, 2]);
    const a = rndPick([-2, -1, 0, 1, 2]);
    const b = a + width;
    const h = Number((a + width * rndPick([0.28, 0.35, 0.42, 0.58, 0.65, 0.72])).toFixed(1));
    const scale = rndPick([1, 1, 1.5, 2, 3, 0.5]);
    const c = isMax ? rndPick([3, 4, 5, 6, 8]) : rndPick([-3, -2, -1, 1, 2, 3, 4]);
    const sx = fmtShiftX(h);
    const term = scale === 1 ? `${sx}^2` : `${fmtCoeff(scale)}*${sx}^2`;
    const expression = isMax ? `-${term}${fmtConstTerm(c)}` : `${term}${fmtConstTerm(c)}`;
    const tol = width === 1 ? rndPick(['0.3', '0.32', '0.35']) : rndPick(['0.3', '0.35', '0.4', '0.45']);
    return wrapGoal({ expression, a: String(a), b: String(b), tolerance: tol, perturbation: '0.1' });
  }

  if (diffKey === 'medium') {
    const tpl = rndPick([0, 1, 2, 3]);
    const tol = rndPick(['0.1', '0.12', '0.15', '0.18', '0.2', '0.22']);
    if (tpl === 0) {
      const a = rndPick([0, -1]);
      const b = a + rndPick([2, 2.5]);
      const k = rndPick([0.8, 1, 1.2]);
      const targetX = a + (b - a) * rndPick([0.32, 0.45, 0.58, 0.68]);
      const m = Number((k * Math.exp(k * targetX)).toFixed(1));
      const d = rndPick([1, 2, 3]);
      const expTerm = k === 1 ? 'exp(x)' : `exp(${fmtCoeff(k)}*x)`;
      const expression = isMax
        ? `${fmtCoeff(m)}*x - ${expTerm}${fmtConstTerm(d + 2)}`
        : `${expTerm} - ${fmtCoeff(m)}*x${fmtConstTerm(d)}`;
      return wrapGoal({ expression, a: String(a), b: String(b), tolerance: tol, perturbation: '0.05' });
    }
    if (tpl === 1) {
      const a = rndPick([-1, 0, 1]);
      const b = a + 2;
      const h = Number((a + rndPick([0.7, 0.9, 1.1, 1.3])).toFixed(1));
      const c = rndPick([1, 1.5, 2, 3]);
      const tilt = rndPick([-1.5, -1, 1, 1.5]);
      const d = isMax ? rndPick([5, 6, 8]) : rndPick([1, 2, 3]);
      const sx = fmtShiftX(h);
      const tiltStr = tilt > 0 ? ` + ${fmtCoeff(tilt)}*x` : ` - ${fmtCoeff(-tilt)}*x`;
      const expression = isMax
        ? `-(${sx}^4 + ${fmtCoeff(c)}*${sx}^2)${tiltStr}${fmtConstTerm(d)}`
        : `${sx}^4 + ${fmtCoeff(c)}*${sx}^2${tiltStr}${fmtConstTerm(d)}`;
      return wrapGoal({ expression, a: String(a), b: String(b), tolerance: tol, perturbation: '0.05' });
    }
    if (tpl === 2) {
      const a = rndPick([-1, 0]);
      const b = a + 2;
      const a2 = rndPick([1, 1.5, 2]);
      const k = rndPick([0.5, 0.8, 1]);
      const m = Number((2 * a2 * (a + rndPick([0.7, 1.0, 1.3]))).toFixed(1));
      const lead = a2 === 1 ? 'x^2' : `${fmtCoeff(a2)}*x^2`;
      const cosT = k === 1 ? 'cos(x)' : `${fmtCoeff(k)}*cos(x)`;
      const expression = isMax
        ? `-${lead} - ${cosT} + ${fmtCoeff(m)}*x + 5`
        : `${lead} + ${cosT} - ${fmtCoeff(m)}*x + 2`;
      return wrapGoal({ expression, a: String(a), b: String(b), tolerance: tol, perturbation: '0.05' });
    }
    // tpl === 3: asymmetric quartic polynomial
    const c1 = rndPick([10, 12, 14, 16]);
    const c2 = rndPick([46, 54, 60, 66]);
    const c3 = rndPick([52, 62, 70, 76]);
    const expression = isMax
      ? `-(x^4 - ${c1}*x^3 + ${c2}*x^2 - ${c3}*x)`
      : `x^4 - ${c1}*x^3 + ${c2}*x^2 - ${c3}*x`;
    return wrapGoal({ expression, a: '0', b: '2', tolerance: tol, perturbation: '0.05' });
  }

  // diffKey === 'difficult'
  const tpl = rndPick([0, 1, 2, 3]);
  const tol = rndPick(['0.02', '0.025', '0.03', '0.035', '0.04', '0.05']);
  if (tpl === 0) {
    const a = rndPick([-1, 0]);
    const b = a + rndPick([2, 3]);
    const h = Number((a + (b - a) * rndPick([0.38, 0.5, 0.62])).toFixed(1));
    const k = rndPick([0.5, 0.8, 1, 1.5]);
    const c = rndPick([-0.4, -0.25, 0.25, 0.4]);
    const sx = fmtShiftX(h);
    const lin = c > 0 ? ` + ${fmtCoeff(c)}*x` : ` - ${fmtCoeff(-c)}*x`;
    const expression = isMax
      ? `-ln(${sx}^2 + ${fmtCoeff(k)})${lin} + 4`
      : `ln(${sx}^2 + ${fmtCoeff(k)})${lin}`;
    return wrapGoal({ expression, a: String(a), b: String(b), tolerance: tol, perturbation: '0.01' });
  }
  if (tpl === 1) {
    const b = rndPick([2, 3]);
    const k = rndPick([2, 3, 4, 5]);
    const expression = isMax
      ? `-(exp(0.5*x) + ${k}/(x + 1)) + 8`
      : `exp(0.5*x) + ${k}/(x + 1)`;
    return wrapGoal({ expression, a: '0', b: String(b), tolerance: tol, perturbation: '0.01' });
  }
  if (tpl === 2) {
    const a = rndPick([-1, 0]);
    const b = a + rndPick([2, 3]);
    const h = Number((a + (b - a) * rndPick([0.35, 0.5, 0.65])).toFixed(1));
    const k1 = rndPick([0.8, 1.1, 1.4]);
    const k2 = rndPick([0.7, 1.0, 1.3]);
    const sx = fmtShiftX(h);
    const expression = isMax
      ? `-(exp(${fmtCoeff(k1)}*${sx}) + exp(-${fmtCoeff(k2)}*${sx})) + 6`
      : `exp(${fmtCoeff(k1)}*${sx}) + exp(-${fmtCoeff(k2)}*${sx})`;
    return wrapGoal({ expression, a: String(a), b: String(b), tolerance: tol, perturbation: '0.01' });
  }
  // tpl === 3: sharp shifted quartic bowl
  const a = rndPick([-1, 0]);
  const b = a + rndPick([2, 3]);
  const h = Number((a + (b - a) * rndPick([0.36, 0.52, 0.64])).toFixed(1));
  const c = rndPick([0.8, 1.2, 1.8]);
  const tilt = rndPick([-0.8, -0.5, 0.5, 0.8]);
  const sx = fmtShiftX(h);
  const tiltStr = tilt > 0 ? ` + ${fmtCoeff(tilt)}*x` : ` - ${fmtCoeff(-tilt)}*x`;
  const expression = isMax
    ? `-(0.5*${sx}^4 + ${fmtCoeff(c)}*${sx}^2)${tiltStr} + 6`
    : `0.5*${sx}^4 + ${fmtCoeff(c)}*${sx}^2${tiltStr} + 1`;
  return wrapGoal({ expression, a: String(a), b: String(b), tolerance: tol, perturbation: '0.01' });
}

function generateRandomGameMission(method, difficulty, goal = 'min') {
  const mKey = method === 'gss' ? 'gss' : 'fib';
  const diffKey = GAME_DIFFICULTIES[difficulty] ? difficulty : 'medium';
  const cfg = GAME_DIFFICULTIES[diffKey];
  const isMax = mKey === 'gss' && goal === 'max';
  const prevExpr = gameState.lastRandomExpr[mKey] || '';

  const validateDraft = draft => {
    const compiled = compileObjective(draft.expression);
    const solved = mKey === 'gss' ? runGssSearch(draft) : runSearch(draft);
    const steps = solved.result.steps.length;
    if (steps < cfg.minSteps || steps > cfg.maxSteps) return null;
    if (!verifyGameUnimodal(compiled.evaluate, solved.result.input.a, solved.result.input.b, isMax)) return null;
    return { draft, solved, steps };
  };

  for (let attempt = 0; attempt < 48; attempt++) {
    const candidate = buildRandomCandidate(mKey, diffKey, isMax);
    if (candidate.expression === prevExpr) continue;
    try {
      const ok = validateDraft(candidate);
      if (ok) {
        gameState.lastRandomExpr[mKey] = candidate.expression;
        const lines = GAME_DIFF_SPEECH[mKey][diffKey];
        return {
          draft: candidate,
          difficulty: diffKey,
          steps: ok.steps,
          speech: rndPick(lines),
        };
      }
    } catch (_) {
      // Retry candidate
    }
  }

  // Deterministic guaranteed-unimodal fallbacks (2 per tier so prevExpr is never repeated)
  const fallbacks = {
    easy: isMax
      ? [
          { expression: '-(x - 1.2)^2 + 5', a: '0', b: '2', tolerance: '0.35', perturbation: '0.1', goal: 'max' },
          { expression: '-2*(x - 0.8)^2 + 6', a: '0', b: '2', tolerance: '0.4', perturbation: '0.1', goal: 'max' },
        ]
      : [
          { expression: '(x - 1.2)^2 + 1', a: '0', b: '2', tolerance: '0.35', perturbation: '0.1', goal: 'min' },
          { expression: '2*(x - 0.8)^2 + 2', a: '0', b: '2', tolerance: '0.4', perturbation: '0.1', goal: 'min' },
        ],
    medium: isMax
      ? [
          { expression: '2.4*x - exp(x) + 5', a: '0', b: '2', tolerance: '0.15', perturbation: '0.05', goal: 'max' },
          { expression: '-((x - 1.1)^4 + 2*(x - 1.1)^2) + x + 6', a: '0', b: '2', tolerance: '0.14', perturbation: '0.05', goal: 'max' },
        ]
      : [
          { expression: 'exp(x) - 2.4*x + 2', a: '0', b: '2', tolerance: '0.15', perturbation: '0.05', goal: 'min' },
          { expression: '(x - 1.1)^4 + 2*(x - 1.1)^2 - x + 2', a: '0', b: '2', tolerance: '0.14', perturbation: '0.05', goal: 'min' },
        ],
    difficult: isMax
      ? [
          { expression: '-(exp(0.5*x) + 3/(x + 1)) + 8', a: '0', b: '3', tolerance: '0.03', perturbation: '0.01', goal: 'max' },
          { expression: '-ln((x - 1.1)^2 + 0.8) - 0.3*x + 4', a: '0', b: '2', tolerance: '0.03', perturbation: '0.01', goal: 'max' },
        ]
      : [
          { expression: 'exp(0.5*x) + 3/(x + 1)', a: '0', b: '3', tolerance: '0.03', perturbation: '0.01', goal: 'min' },
          { expression: 'ln((x - 1.1)^2 + 0.8) + 0.3*x', a: '0', b: '2', tolerance: '0.03', perturbation: '0.01', goal: 'min' },
        ],
  };

  const chosen = fallbacks[diffKey].find(f => f.expression !== prevExpr) || fallbacks[diffKey][0];
  const finalDraft = mKey === 'gss'
    ? { expression: chosen.expression, a: chosen.a, b: chosen.b, tolerance: chosen.tolerance, goal: isMax ? 'max' : 'min' }
    : { expression: chosen.expression, a: chosen.a, b: chosen.b, tolerance: chosen.tolerance, perturbation: chosen.perturbation };
  gameState.lastRandomExpr[mKey] = finalDraft.expression;
  const solved = mKey === 'gss' ? runGssSearch(finalDraft) : runSearch(finalDraft);
  return {
    draft: finalDraft,
    difficulty: diffKey,
    steps: solved.result.steps.length,
    speech: rndPick(GAME_DIFF_SPEECH[mKey][diffKey]),
  };
}

function applyRandomGameMission(diffKey, launchImmediately = false) {
  const tier = GAME_DIFFICULTIES[diffKey] ? diffKey : (gameState.selectedDifficulty || 'medium');
  gameState.selectedDifficulty = tier;
  gameState.activeDifficulty = tier;
  gameState.missionIdx[activeMethod] = -1;
  gameState.isBossMission = false;
  syncGameDifficultyButtons();

  const mission = generateRandomGameMission(activeMethod, tier, gameState.goal);
  gameState.activeRandomSpeech = mission.speech;
  const tickIdx = tier === 'easy' ? 1 : tier === 'medium' ? 3 : 5;
  GameAudio.sfx.fibTick(tickIdx);

  gameSetSetupDraft(mission.draft, false);
  const speechEl = element('game-setup-speech');
  if (speechEl) speechEl.textContent = mission.speech;

  if (launchImmediately) {
    startGameMission(true);
  }
}

function gameReadSetupDraft() {
  if (activeMethod === 'gss') {
    return {
      expression: element('game-fx').value,
      a: element('game-a').value,
      b: element('game-b').value,
      tolerance: element('game-tol').value,
      goal: gameState.goal,
    };
  }
  return {
    expression: element('game-fx').value,
    a: element('game-a').value,
    b: element('game-b').value,
    tolerance: element('game-tol').value,
    perturbation: element('game-eps1').value,
  };
}

function gameSolveDraft(draft) {
  return activeMethod === 'gss' ? runGssSearch(draft) : runSearch(draft);
}

function setGameSetupInputsInvalid(isInvalid) {
  for (const id of GAME_INPUT_IDS) {
    const inp = element(id);
    if (!inp) continue;
    if (isInvalid) {
      inp.setAttribute('aria-invalid', 'true');
      inp.setAttribute('aria-describedby', 'game-error');
    } else {
      inp.removeAttribute('aria-invalid');
      inp.removeAttribute('aria-describedby');
    }
  }
}

function renderGameSetupScreen() {
  gameClearTimers();
  gameState.screen = 'setup';
  element('game-setup').hidden = false;
  element('game-arena').hidden = true;

  const host = getGameHostInfo(activeMethod);
  const isGss = activeMethod === 'gss';
  element('game-pill').textContent = `Game · ${host.name} (Setup)`;
  element('game-host-title').textContent = host.title;
  element('game-setup-speaker').textContent = host.tag;
  element('game-setup-portrait').innerHTML = renderGameCharacterSvg(activeMethod, 'idle');
  element('game-goal-row').hidden = !isGss;
  element('game-eps1-wrap').hidden = isGss;

  const formGrid = element('game-form-grid') || document.querySelector('#game-setup .game-form-grid');
  if (formGrid) formGrid.classList.toggle('is-gss', isGss);

  const m = gameCurrentMission();
  const savedDraft = gameState.draft[activeMethod] || GAME_BLANK_DRAFTS[activeMethod];
  element('game-setup-speech').textContent = m
    ? m.brief
    : (gameState.activeDifficulty && gameState.activeRandomSpeech)
      ? gameState.activeRandomSpeech
      : (isGss
        ? 'Enter your own f(x), [a₀, b₀], and ε — or pick Easy, Medium, or Difficult to roll a random Golden Section round!'
        : 'Enter your own f(x), [a₀, b₀], ε, and ε₁ — or pick Easy, Medium, or Difficult to roll a random Fibonacci round!');
  gameSyncAudioButtons();
  syncGameDifficultyButtons();
  gameSetSetupDraft(m ? m.draft : savedDraft, m ? m.isBoss : false);
}

function renderGameSetupPreview() {
  const errBox = element('game-error');
  const svg = element('game-preview-svg');
  const meta = element('game-preview-meta');
  const planBadge = element('game-plan-badge');
  const startBtn = element('game-start-btn');
  const hostStats = element('game-host-stats');
  const interactiveMode = Boolean(element('game-interactive-chk')?.checked);
  const draft = gameReadSetupDraft();
  gameState.draft[activeMethod] = { ...draft };

  const allBlank = !String(draft.expression || '').trim()
    && !String(draft.a || '').trim()
    && !String(draft.b || '').trim()
    && !String(draft.tolerance || '').trim();

  if (allBlank) {
    errBox.hidden = true;
    errBox.textContent = '';
    setGameSetupInputsInvalid(false);
    startBtn.disabled = true;
    meta.textContent = 'Enter f(x), [a₀, b₀], ε or pick a difficulty';
    if (planBadge) planBadge.textContent = 'Awaiting input';
    element('game-setup-portrait').innerHTML = renderGameCharacterSvg(activeMethod, 'idle');
    element('game-setup-speech').textContent = activeMethod === 'gss'
      ? 'Enter your own f(x), [a₀, b₀], and ε — or click Easy, Medium, or Difficult to roll a random Golden Section round!'
      : 'Enter your own f(x), [a₀, b₀], ε, and ε₁ — or click Easy, Medium, or Difficult to roll a random Fibonacci round!';
    if (hostStats) {
      hostStats.innerHTML = `
        <span class="game-host-stat">${activeMethod === 'gss' ? 'GSS: p = (3−√5)/2' : 'Fibonacci Search'}</span>
        <span class="game-host-stat">${interactiveMode ? 'Interactive Slice' : 'Auto-Play Demo'}</span>
      `;
    }
    svg.innerHTML = `
      <rect x="28" y="14" width="504" height="82" fill="none" stroke="var(--panel-line)" stroke-width="1.2" stroke-dasharray="5 4"/>
      <text x="280" y="52" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--muted)">Awaiting Mission Terrain</text>
      <text x="280" y="72" text-anchor="middle" font-size="11.5" fill="var(--muted)">Type your own function above or pick Easy, Medium, or Difficult</text>
    `;
    return;
  }

  try {
    const solved = gameSolveDraft(draft);
    errBox.hidden = true;
    errBox.textContent = '';
    setGameSetupInputsInvalid(false);
    startBtn.disabled = false;
    element('game-setup-portrait').innerHTML = renderGameCharacterSvg(activeMethod, 'excited');
    const activeMission = gameCurrentMission();
    const diffCfg = gameState.activeDifficulty ? GAME_DIFFICULTIES[gameState.activeDifficulty] : null;
    if (!activeMission) {
      element('game-setup-speech').textContent = (diffCfg && gameState.activeRandomSpeech)
        ? gameState.activeRandomSpeech
        : 'Terrain locked! Hit Start Mission to watch the derivation & enter the arena!';
    }

    const { a, b } = solved.result.input;
    const diffPrefix = diffCfg ? `${diffCfg.label} · ` : '';
    const diffStatHtml = diffCfg ? `<span class="game-host-stat">${diffCfg.label} · ${diffCfg.multLabel}</span>` : '';
    if (activeMethod === 'gss') {
      const n = solved.result.steps.length;
      const gLabel = solved.result.input.goal === 'max' ? 'Maximize' : 'Minimize';
      meta.textContent = `p = (3 − √5)/2 ≈ 0.382 · ${gLabel}`;
      if (planBadge) planBadge.textContent = `${diffPrefix}${n} shrink${n === 1 ? '' : 's'} · ${gLabel}`;
      if (hostStats) {
        hostStats.innerHTML = `
          ${diffStatHtml}
          <span class="game-host-stat is-teal">GSS: p = (3−√5)/2 ≈ 0.382</span>
          <span class="game-host-stat">${interactiveMode ? 'Interactive Slice' : 'Auto-Play Demo'}</span>
        `;
      }
    } else {
      const r = solved.result;
      const targetIdx = r.plan.fib.length - 1;
      const targetTerm = r.plan.fib[targetIdx];
      const n = r.plan.count;
      meta.textContent = `F${toSubscript(targetIdx)} = ${targetTerm} → N = ${n} step${n === 1 ? '' : 's'}`;
      if (planBadge) planBadge.textContent = `${diffPrefix}F${toSubscript(targetIdx)} = ${targetTerm} · N = ${n}`;
      if (hostStats) {
        hostStats.innerHTML = `
          ${diffStatHtml}
          <span class="game-host-stat">Fib: F${toSubscript(targetIdx)} = ${targetTerm} · ${n} Step${n === 1 ? '' : 's'}</span>
          <span class="game-host-stat">${interactiveMode ? 'Interactive Slice' : 'Auto-Play Demo'}</span>
        `;
      }
    }

    const pts = [];
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i <= 90; i++) {
      const x = a + (b - a) * (i / 90);
      const y = solved.evaluate(x);
      if (Number.isFinite(y)) {
        pts.push([x, y]);
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    if (pts.length < 2) {
      svg.innerHTML = '';
      return;
    }
    const spanY = maxY - minY || 1;
    const y0 = minY - spanY * 0.16;
    const y1 = maxY + spanY * 0.16;
    const toX = x => 28 + ((x - a) / (b - a)) * 504;
    const toY = y => 96 - ((y - y0) / (y1 - y0)) * 78;
    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${toX(p[0]).toFixed(1)} ${toY(p[1]).toFixed(1)}`).join(' ');
    const areaD = `${d} L${toX(pts[pts.length - 1][0]).toFixed(1)} 96 L${toX(pts[0][0]).toFixed(1)} 96 Z`;

    svg.innerHTML = `
      <path d="${areaD}" fill="var(--accent)" fill-opacity="0.1"/>
      <line x1="28" y1="14" x2="28" y2="96" stroke="var(--accent-line)" stroke-width="1.3" stroke-dasharray="4 3"/>
      <line x1="532" y1="14" x2="532" y2="96" stroke="var(--accent-line)" stroke-width="1.3" stroke-dasharray="4 3"/>
      <line x1="28" y1="96" x2="532" y2="96" stroke="var(--line)" stroke-width="1.4"/>
      <path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.8" stroke-linecap="round"/>
      <text x="28" y="114" font-size="13" font-weight="600" fill="var(--muted)">a₀ = ${format(a, 4)}</text>
      <text x="532" y="114" text-anchor="end" font-size="13" font-weight="600" fill="var(--muted)">b₀ = ${format(b, 4)}</text>
    `;
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Check your mission inputs.';
    errBox.hidden = false;
    errBox.textContent = errMsg;
    setGameSetupInputsInvalid(true);
    startBtn.disabled = true;
    meta.textContent = 'Invalid input';
    if (planBadge) planBadge.textContent = 'FIX INPUT';
    element('game-setup-portrait').innerHTML = renderGameCharacterSvg(activeMethod, 'shocked');
    element('game-setup-speech').textContent = `Hold on! ${errMsg}`;
    if (hostStats) {
      hostStats.innerHTML = `<span class="game-host-stat">Check Inputs</span><span class="game-host-stat">${activeMethod === 'gss' ? 'GSS Mode' : 'Fibonacci Mode'}</span>`;
    }
    svg.innerHTML = '';
  }
}

// ============================================================
// Pre-Play Full-Screen Derivation Cutscene (Skippable!)
// ============================================================
function clearCutsceneTimers() {
  for (const id of gameState.cutsceneTimers) clearTimeout(id);
  gameState.cutsceneTimers = [];
}

function closeGameCutscene(runCallback = true) {
  clearCutsceneTimers();
  const modal = element('game-cutscene');
  if (modal) modal.hidden = true;
  const cb = gameState.cutsceneOnDone;
  gameState.cutsceneOnDone = null;
  if (runCallback && typeof cb === 'function') cb();
}

function openGameCutscene(onDone) {
  const modal = element('game-cutscene');
  if (!modal || !gameState.run) {
    if (typeof onDone === 'function') onDone();
    return;
  }
  clearCutsceneTimers();
  gameState.cutsceneOnDone = onDone || null;

  const res = gameState.run.result;
  const isGss = res.method === 'gss';
  const host = getGameHostInfo(activeMethod);
  const { a, b, tolerance } = res.input;

  element('cutscene-kicker').textContent = isGss
    ? `${host.name.toUpperCase()} · GOLDEN RATIO DERIVATION`
    : `${host.name.toUpperCase()} · FIBONACCI SEQUENCE PLANNER`;
  element('cutscene-title').textContent = isGss
    ? 'Why Golden Section Uses p = (3 − √5)/2 ≈ 0.381966'
    : 'Solving the Fibonacci Sequence for Your Interval';
  element('cutscene-portrait').innerHTML = renderGameCharacterSvg(activeMethod, 'thinking');
  const skipChk = element('cutscene-skip-next');
  if (skipChk) skipChk.checked = gameState.skipCutscene;
  const enterBtn = element('cutscene-enter-btn');
  if (enterBtn) enterBtn.textContent = onDone ? 'Enter Arena →' : 'Back to Arena →';

  const visual = element('cutscene-visual');
  const instant = isInstantMode();

  if (!isGss) {
    const { fib, count } = res.plan;
    const eps1 = res.input.perturbation;
    const targetIdx = count + 1;
    const targetRatio = ((b - a) * (1 + 2 * eps1)) / tolerance;
    element('cutscene-speech').textContent =
      `Before we slice [${format(a, 3)}, ${format(b, 3)}], we compute the smallest Fibonacci number Fₙ₊₁ ≥ (b₀ − a₀)(1 + 2ε₁) / ε!`;

    visual.innerHTML = `
      <div class="cs-formula-box">
        <span class="cs-formula-label">Step 1 · Target Bound From Your Inputs</span>
        <div class="cs-formula-math">F<sub>N+1</sub> &ge; (b<sub>0</sub> &minus; a<sub>0</sub>)(1 + 2&epsilon;<sub>1</sub>) / &epsilon; = (${format(b - a, 4)})(1 + 2&middot;${format(eps1, 4)}) / ${format(tolerance, 4)} = <strong>${format(targetRatio, 4)}</strong></div>
        <div class="cs-formula-sub">Interval [${format(a, 4)}, ${format(b, 4)}] · ε = ${format(tolerance, 4)} · ε₁ = ${format(eps1, 4)}</div>
      </div>
      <div class="cs-formula-box">
        <span class="cs-formula-label">Step 2 · Building F₀, F₁, F₂, … Until F<sub>N+1</sub> &ge; ${format(targetRatio, 4)}</span>
        <div class="cs-fib-tiles" id="cs-fib-tiles">
          ${fib.map((v, idx) => `<div class="cs-fib-tile" data-cs-tile="${idx}"><span class="cs-fk">F<sub>${idx}</sub></span><strong class="cs-fv">${format(v, 6)}</strong></div>`).join('')}
        </div>
      </div>
      <div class="cs-lock-stamp" id="cs-lock-stamp">
        ★ LOCKED: F<sub>${targetIdx}</sub> = ${format(fib[targetIdx], 6)} &ge; ${format(targetRatio, 4)} &nbsp;→&nbsp; <strong>N = ${count} iteration${count === 1 ? '' : 's'} planned!</strong>
      </div>
    `;

    modal.hidden = false;
    const tiles = Array.from(visual.querySelectorAll('[data-cs-tile]'));
    const stamp = element('cs-lock-stamp');

    if (instant) {
      tiles.forEach((t, idx) => {
        t.classList.add('is-shown');
        if (idx === targetIdx) t.classList.add('is-locked');
      });
      if (stamp) stamp.classList.add('is-shown');
      element('cutscene-portrait').innerHTML = renderGameCharacterSvg(activeMethod, 'excited');
    } else {
      tiles.forEach((tile, idx) => {
        const delay = 160 + idx * 210;
        gameState.cutsceneTimers.push(setTimeout(() => {
          tile.classList.add('is-shown');
          if (idx === targetIdx) {
            tile.classList.add('is-locked');
            GameAudio.sfx.goldenLock();
            element('cutscene-portrait').innerHTML = renderGameCharacterSvg(activeMethod, 'excited');
            element('cutscene-speech').textContent =
              `Target hit! F${toSubscript(targetIdx)} = ${format(fib[targetIdx], 6)} ≥ ${format(targetRatio, 4)} — exactly N = ${count} step${count === 1 ? '' : 's'} locked in!`;
            if (stamp) stamp.classList.add('is-shown');
          } else {
            GameAudio.sfx.fibTick(idx);
          }
        }, delay));
      });
    }
  } else {
    const goalWord = res.input.goal === 'max' ? 'Maximize' : 'Minimize';
    element('cutscene-speech').textContent =
      `Golden Section never needs N ahead of time! We solve for a single constant ratio p so every step reuses 1 evaluation.`;

    visual.innerHTML = `
      <div class="cs-formula-box cs-gss-step" data-cs-step="0">
        <span class="cs-formula-label">Step 1 · Split Any Bracket [a, b] Into p and (1 &minus; p)</span>
        <div class="cs-gss-bar">
          <div class="cs-gss-seg-p" id="cs-gss-seg-p">p &approx; 0.382</div>
          <div class="cs-gss-seg-q">1 &minus; p &approx; 0.618</div>
        </div>
        <div class="cs-formula-sub">Your interval: [${format(a, 4)}, ${format(b, 4)}] · Goal: ${goalWord} · Tolerance ε = ${format(tolerance, 4)}</div>
      </div>
      <div class="cs-formula-box cs-gss-step" data-cs-step="1">
        <span class="cs-formula-label">Step 2 · Self-Similarity Equation (So One Interior Point Reuses!)</span>
        <div class="cs-formula-math">p / (1 &minus; p) = (1 &minus; p) / 1 &nbsp;&rArr;&nbsp; p<sup>2</sup> &minus; 3p + 1 = 0</div>
        <div class="cs-formula-sub">Solving the quadratic gives the unique root in (0, 1):</div>
        <div class="cs-formula-math"><strong>p = (3 &minus; &radic;5) / 2 &approx; 0.381966</strong> &nbsp;&nbsp;&middot;&nbsp;&nbsp; <strong>1 &minus; p = (&radic;5 &minus; 1) / 2 &approx; 0.618034</strong></div>
      </div>
      <div class="cs-lock-stamp" id="cs-lock-stamp">
        ★ CONSTANT RATIO LOCKED — Each step keeps 61.8% of the bracket and reuses 1 evaluation (a<sub>i+1</sub> &harr; b<sub>i+1</sub>)!
      </div>
    `;

    modal.hidden = false;
    const steps = Array.from(visual.querySelectorAll('[data-cs-step]'));
    const segP = element('cs-gss-seg-p');
    const stamp = element('cs-lock-stamp');

    if (instant) {
      steps.forEach(st => st.classList.add('is-shown'));
      if (segP) segP.classList.add('is-shown');
      if (stamp) stamp.classList.add('is-shown');
      element('cutscene-portrait').innerHTML = renderGameCharacterSvg(activeMethod, 'excited');
    } else {
      gameState.cutsceneTimers.push(setTimeout(() => {
        if (steps[0]) steps[0].classList.add('is-shown');
        if (segP) segP.classList.add('is-shown');
        GameAudio.sfx.fibTick(2);
      }, 140));
      gameState.cutsceneTimers.push(setTimeout(() => {
        if (steps[1]) steps[1].classList.add('is-shown');
        GameAudio.sfx.fibTick(5);
      }, 720));
      gameState.cutsceneTimers.push(setTimeout(() => {
        if (stamp) stamp.classList.add('is-shown');
        GameAudio.sfx.goldenLock();
        element('cutscene-portrait').innerHTML = renderGameCharacterSvg(activeMethod, 'excited');
        element('cutscene-speech').textContent =
          `Ratio locked at p ≈ 0.381966! Ready to ${goalWord.toLowerCase()} on [${format(a, 3)}, ${format(b, 3)}] with ${res.steps.length} shrink${res.steps.length === 1 ? '' : 's'}!`;
      }, 1340));
    }
  }
  element('cutscene-enter-btn')?.focus();
}

// ============================================================
// Screen 2: Full-Stage Animated Game Arena
// ============================================================
function gameTypeDialogue(text, mood = 'thinking') {
  clearInterval(gameState.typeTimer);
  gameState.typeTimer = 0;
  gameState.fullDialogue = text;

  const host = getGameHostInfo(activeMethod);
  element('game-arena-speaker').textContent = host.tag;
  element('game-arena-mood').textContent = mood.toUpperCase();
  element('game-arena-portrait').innerHTML = renderGameCharacterSvg(activeMethod, mood);

  const sr = element('game-arena-sr');
  if (sr) sr.textContent = text;

  const el = element('game-arena-dialogue');
  if (isInstantMode()) {
    el.textContent = text;
    return;
  }
  el.textContent = '';
  let i = 0;
  gameState.typeTimer = setInterval(() => {
    i += 2;
    el.textContent = text.slice(0, i);
    if (i >= text.length) {
      clearInterval(gameState.typeTimer);
      gameState.typeTimer = 0;
    }
  }, 14);
}

function finishGameTypewriter() {
  if (!gameState.typeTimer) return;
  clearInterval(gameState.typeTimer);
  gameState.typeTimer = 0;
  const el = element('game-arena-dialogue');
  if (el) el.textContent = gameState.fullDialogue;
}

function startGameMission(skipCutsceneOverride = false) {
  try {
    gameState.run = gameSolveDraft(gameReadSetupDraft());
  } catch (err) {
    renderGameSetupPreview();
    GameAudio.sfx.wrong();
    return;
  }
  const enterArena = () => {
    gameState.interactive = Boolean(element('game-interactive-chk').checked);
    gameState.autoPlay = !gameState.interactive;
    gameState.screen = 'arena';
    element('game-setup').hidden = true;
    element('game-arena').hidden = false;
    element('game-table-drawer').hidden = true;
    const tblBtn = element('game-table-btn');
    tblBtn.setAttribute('aria-pressed', 'false');
    tblBtn.setAttribute('aria-expanded', 'false');
    element('game-auto-btn').setAttribute('aria-pressed', String(gameState.autoPlay));
    element('game-auto-btn').textContent = gameState.autoPlay ? '⏸ Auto-Play' : '▶ Auto-Play';
    gameSyncAudioButtons();
    GameAudio.startBgm(activeMethod);
    resetGameArena();
  };

  if (!skipCutsceneOverride && !gameState.skipCutscene && !isInstantMode()) {
    openGameCutscene(enterArena);
  } else {
    enterArena();
  }
}

function resetGameArena() {
  gameClearTimers();
  if (!gameState.run) return;
  const res = gameState.run.result;
  const { a, b } = res.input;
  const isGss = res.method === 'gss';
  const isMax = isGss && res.input.goal === 'max';
  const host = getGameHostInfo(activeMethod);

  gameState.stepIdx = 0;
  gameState.phase = 'place';
  gameState.placeProgress = 0;
  gameState.sliceProgress = 0;
  gameState.camera = { a, b };
  gameState.streak = 0;
  gameState.evalsSaved = 0;
  gameState.attempts = 0;
  gameState.correct = 0;
  element('game-victory').hidden = true;
  element('game-arena-eq').innerHTML = formatEquationHtml(gameState.run.expression);
  syncGameDiffPill(element('game-hud-diff'), gameState.activeDifficulty);

  const csvBtn = element('game-export-csv');
  if (csvBtn) csvBtn.disabled = res.method !== 'gss' && res.steps.length === 0;

  if (res.steps.length === 0) {
    element('game-pill').textContent = `Game · ${host.name} · Converged`;
    element('game-hud-step').textContent = 'STEP 0 / 0';
    element('game-hud-bracket').textContent = `Bracket [${format(a, 4)}, ${format(b, 4)}]`;
    element('game-hud-zoom').textContent = '1.0×';
    element('game-hud-streak').textContent = '↻ EVALS SAVED: 0 · STREAK ×0';
    element('game-beat-pill').textContent = 'CONVERGED';
    element('game-ratio-pill').textContent = isGss
      ? `p = (3−√5)/2 ≈ 0.382 · ${isMax ? 'MAX' : 'MIN'}`
      : 'N = 0 · Width ≤ ε';
    gameSetActionStatus('Mission complete');
    renderGameDrawer();
    drawGameArenaSvg();
    showGameVictory();
    return;
  }

  // Immediately sync host speaker, portrait & method-specific intro before rAF begins
  const p1 = isGss ? 'a₁' : 'α';
  const p2 = isGss ? 'b₁' : 'β';
  gameTypeDialogue(`Dropping trial points ${p1} and ${p2} onto [${format(a, 4)}, ${format(b, 4)}]…`, 'thinking');
  enterGameStep();
}

function gameStepData() {
  return gameState.run.result.steps[gameState.stepIdx];
}

function gameDiscardSide(stepObj, isGss) {
  // GSS: decision === 'left' keeps [a, b_sub] (discard RIGHT); 'right' or 'tie' keeps [a_sub, b] (discard LEFT)
  // Fib: decision === 'right' keeps [alpha, b] (discard LEFT); 'left' or 'tie' keeps [a, beta] (discard RIGHT)
  return (isGss ? stepObj.decision !== 'left' : stepObj.decision === 'right') ? 'left' : 'right';
}

function enterGameStep() {
  gameClearTimers();
  const res = gameState.run.result;
  const s = gameStepData();
  const isGss = res.method === 'gss';
  const isMax = isGss && res.input.goal === 'max';
  const reuse = gameState.stepIdx > 0 ? reusedPoint(res.steps[gameState.stepIdx - 1], s) : null;
  if (reuse) gameState.evalsSaved++;

  const host = getGameHostInfo(activeMethod);
  element('game-pill').textContent = `Game · ${host.name} · Step ${gameState.stepIdx + 1}/${res.steps.length}`;
  element('game-hud-step').textContent = `STEP ${gameState.stepIdx + 1} / ${res.steps.length}`;
  element('game-hud-bracket').textContent = `Bracket [${format(s.before.a, 4)}, ${format(s.before.b, 4)}]`;
  const fullW = res.input.b - res.input.a;
  const zoom = fullW / Math.max(1e-12, gameState.camera.b - gameState.camera.a);
  element('game-hud-zoom').textContent = `${zoom.toFixed(1)}×`;
  element('game-hud-streak').textContent = `↻ EVALS SAVED: ${gameState.evalsSaved} · STREAK ×${gameState.streak}`;

  element('game-ratio-pill').textContent = isGss
    ? `p = (3−√5)/2 ≈ 0.382 · ${isMax ? 'MAX' : 'MIN'}`
    : `p${toSubscript(s.k)} = ${format(s.ratio, 4)}${s.final ? ' (½ − ε₁)' : ''}`;
  element('game-beat-pill').textContent = reuse ? 'PLACING POINTS · ↻ 1 REUSED!' : 'PLACING TRIAL POINTS';

  const p1 = isGss ? 'a₁' : 'α';
  const p2 = isGss ? 'b₁' : 'β';
  element('game-slice-left').textContent = `✂ Discard Left [a, ${p1}]  [←]`;
  element('game-slice-right').textContent = `✂ Discard Right [${p2}, b]  [→]`;
  element('game-slice-left').hidden = true;
  element('game-slice-right').hidden = true;
  element('game-next-btn').hidden = true;
  gameSetActionStatus(reuse ? 'Reusing point & dropping new trial…' : 'Placing trial points…');

  renderGameDrawer();

  // Immediately sync speaker tag, host portrait, mood & placement copy before rAF starts
  const reuseLead = reuse ? ` ↻ Reusing ${reuse.to === 'alpha' ? p1 : p2} — 1 eval saved!` : '';
  gameTypeDialogue(
    `Dropping trial points ${p1} and ${p2} onto [${format(s.before.a, 4)}, ${format(s.before.b, 4)}]…${reuseLead}`,
    reuse ? 'smug' : 'thinking'
  );

  // Phase 1: Animate trial points dropping onto the curve
  gameState.phase = 'place';
  gameState.placeProgress = 0;
  gameState.sliceProgress = 0;
  GameAudio.sfx.place();
  if (reuse) {
    gameState.sfxTimer = setTimeout(() => {
      gameState.sfxTimer = 0;
      GameAudio.sfx.reuseCombo();
    }, 180);
  }

  if (isInstantMode()) {
    gameState.placeProgress = 1;
    enterComparePhase(reuse);
    return;
  }

  const t0 = performance.now();
  const dur = 560;
  const stepFrame = now => {
    const raw = Math.min(1, (now - t0) / dur);
    gameState.placeProgress = easeOutBack(raw);
    drawGameArenaSvg();
    if (raw < 1) {
      gameState.rafId = requestAnimationFrame(stepFrame);
    } else {
      gameState.placeProgress = 1;
      enterComparePhase(reuse);
    }
  };
  gameState.rafId = requestAnimationFrame(stepFrame);
}

function enterComparePhase(reuse) {
  const res = gameState.run.result;
  const s = gameStepData();
  const isGss = res.method === 'gss';
  const isMax = isGss && res.input.goal === 'max';
  const p1 = isGss ? 'a₁' : 'α';
  const p2 = isGss ? 'b₁' : 'β';

  gameState.phase = 'compare';
  element('game-beat-pill').textContent = reuse ? 'COMPARE · ↻ REUSE COMBO!' : 'COMPARE & SLICE!';
  element('game-slice-left').hidden = false;
  element('game-slice-right').hidden = false;
  element('game-next-btn').hidden = true;
  gameSetActionStatus('');
  drawGameArenaSvg();

  const tie = s.decision === 'tie';
  const reuseTxt = reuse ? ` (${reuse.to === 'alpha' ? p1 : p2} was REUSED — saved 1 eval!)` : '';
  const goalWord = isMax ? 'maximum' : 'minimum';
  const keepBracket = isGss ? 'RIGHT bracket' : 'LEFT bracket';
  let msg = '';
  if (tie) {
    msg = `Exact tie! f(${p1}) = f(${p2}) = ${format(s.fAlpha, 4)}.${reuseTxt} By CCS 239 convention we keep the ${keepBracket} — which side gets sliced?`;
  } else {
    msg = `Compare: f(${p1}) = ${format(s.fAlpha, 4)} vs f(${p2}) = ${format(s.fBeta, 4)}.${reuseTxt} To trap the ${goalWord}, which side do we slice off?`;
  }
  gameTypeDialogue(msg, reuse ? 'smug' : 'thinking');

  if (gameState.autoPlay) {
    gameState.autoTimer = setTimeout(() => {
      if (gameState.phase === 'compare' && gameState.screen === 'arena') {
        executeSlice(false);
      }
    }, 1050);
  }
}

function handleGameSliceChoice(chosenSide) {
  if (gameState.phase !== 'compare') return;
  const res = gameState.run.result;
  const s = gameStepData();
  const isGss = res.method === 'gss';
  const isMax = isGss && res.input.goal === 'max';
  const p1 = isGss ? 'a₁' : 'α';
  const p2 = isGss ? 'b₁' : 'β';
  const expected = gameDiscardSide(s, isGss);

  gameState.attempts++;
  if (chosenSide === expected) {
    gameState.correct++;
    gameState.streak++;
    executeSlice(true);
  } else {
    gameState.streak = 0;
    GameAudio.sfx.wrong();
    if (!isInstantMode()) {
      const bar = element('game-dialogue-bar');
      bar.classList.remove('is-shake');
      void bar.offsetWidth;
      bar.classList.add('is-shake');
    }
    element('game-hud-streak').textContent = `↻ EVALS SAVED: ${gameState.evalsSaved} · STREAK ×${gameState.streak}`;

    if (s.decision === 'tie') {
      const keepBracket = isGss ? 'RIGHT bracket' : 'LEFT bracket';
      gameTypeDialogue(
        `Exact tie! By CCS 239 convention we keep the ${keepBracket}, so we slice off the ${expected.toUpperCase()} side. Try slicing the opposite side!`,
        'shocked'
      );
    } else {
      const betterWord = isMax ? 'higher' : 'lower';
      const betterPt = expected === 'right'
        ? `${p1} (f(${p1}) = ${format(s.fAlpha, 4)})`
        : `${p2} (f(${p2}) = ${format(s.fBeta, 4)})`;
      gameTypeDialogue(
        `Hold on! Slicing the ${chosenSide.toUpperCase()} side would throw away our ${betterWord} point ${betterPt}! Try slicing the opposite side.`,
        'shocked'
      );
    }
  }
}

function executeSlice(byPlayer) {
  gameClearTimers();
  const res = gameState.run.result;
  const s = gameStepData();
  const isGss = res.method === 'gss';
  const discardSide = gameDiscardSide(s, isGss);
  const fullA = res.input.a;
  const fullB = res.input.b;

  gameState.phase = 'slicing';
  element('game-slice-left').hidden = true;
  element('game-slice-right').hidden = true;
  element('game-next-btn').hidden = true;
  gameSetActionStatus('Slicing & zooming…');
  element('game-beat-pill').textContent = `✂ SLICING ${discardSide.toUpperCase()} & ZOOMING`;
  GameAudio.sfx.winSlice();

  const keptStr = `[${format(s.after.a, 4)}, ${format(s.after.b, 4)}]`;
  const lead = byPlayer ? 'Direct hit! ' : 'Auto-slice! ';
  gameTypeDialogue(
    `${lead}Slicing off the ${discardSide} side — bracket narrows to ${keptStr} (width ${format(s.width, 4)}).`,
    'excited'
  );

  const startCam = { ...gameState.camera };
  const pad = (s.after.b - s.after.a) * 0.16;
  const endCam = {
    a: Math.max(fullA, s.after.a - pad),
    b: Math.min(fullB, s.after.b + pad),
  };

  const finishSlice = () => {
    gameState.sliceProgress = 1;
    gameState.camera = endCam;
    gameState.phase = 'resolved';
    const zoom = (fullB - fullA) / Math.max(1e-12, gameState.camera.b - gameState.camera.a);
    element('game-hud-zoom').textContent = `${zoom.toFixed(1)}×`;
    element('game-hud-bracket').textContent = `Retained ${keptStr}`;
    element('game-hud-streak').textContent = `↻ EVALS SAVED: ${gameState.evalsSaved} · STREAK ×${gameState.streak}`;
    renderGameDrawer();
    drawGameArenaSvg();

    const isLast = gameState.stepIdx >= res.steps.length - 1;
    const nextBtn = element('game-next-btn');
    nextBtn.textContent = isLast ? '★ Claim Victory →' : `Next: Step ${gameState.stepIdx + 2} →`;
    nextBtn.hidden = false;
    gameSetActionStatus('');

    if (gameState.autoPlay) {
      gameState.autoTimer = setTimeout(() => {
        if (gameState.phase === 'resolved' && gameState.screen === 'arena') advanceGameStep();
      }, 950);
    }
  };

  if (isInstantMode()) {
    finishSlice();
    return;
  }

  const t0 = performance.now();
  const dur = 920;
  const sliceFrame = now => {
    const raw = Math.min(1, (now - t0) / dur);
    gameState.sliceProgress = Math.min(1, raw / 0.54);
    const camRaw = raw < 0.44 ? 0 : Math.min(1, (raw - 0.44) / 0.56);
    const camEase = easeInOutQuart(camRaw);
    gameState.camera = {
      a: lerp(startCam.a, endCam.a, camEase),
      b: lerp(startCam.b, endCam.b, camEase),
    };
    const zoom = (fullB - fullA) / Math.max(1e-12, gameState.camera.b - gameState.camera.a);
    element('game-hud-zoom').textContent = `${zoom.toFixed(1)}×`;
    drawGameArenaSvg();
    if (raw < 1) {
      gameState.rafId = requestAnimationFrame(sliceFrame);
    } else {
      finishSlice();
    }
  };
  gameState.rafId = requestAnimationFrame(sliceFrame);
}

function advanceGameStep() {
  if (!gameState.run || gameState.phase !== 'resolved') return;
  const count = gameState.run.result.steps.length;
  if (gameState.stepIdx < count - 1) {
    gameState.stepIdx++;
    enterGameStep();
  } else {
    showGameVictory();
  }
}

function showGameVictory() {
  gameClearTimers();
  gameState.phase = 'done';
  GameAudio.sfx.victory();

  const res = gameState.run.result;
  const fin = res.finalInterval;
  const mid = fin.a + (fin.b - fin.a) / 2;
  const fMid = gameState.run.evaluate(mid);
  const acc = gameState.attempts > 0 ? Math.round((gameState.correct / gameState.attempts) * 100) : 100;

  element('game-vic-acc').textContent = res.steps.length === 0
    ? 'ALREADY CONVERGED'
    : gameState.attempts > 0
      ? `ACCURACY ${acc}%`
      : 'AUTO-PLAY COMPLETE';
  element('game-vic-badge').textContent = gameState.isBossMission
    ? '⚠ BOSS COMPLETE · UNIMODALITY LESSON'
    : '★ MISSION CLEAR · CONVERGED';
  element('game-vic-title').textContent = gameState.isBossMission
    ? 'See How Non-Unimodality Tricked the Search!'
    : `Optimum Trapped Inside ε (${format(res.input.tolerance, 4)})!`;

  const vicPortrait = element('game-vic-portrait');
  if (vicPortrait) {
    vicPortrait.innerHTML = renderGameCharacterSvg(activeMethod, gameState.isBossMission ? 'shocked' : 'victory');
  }
  const vicRank = element('game-vic-rank');
  const computedRank = gameState.isBossMission
    ? 'BOSS LESSON'
    : acc === 100
      ? 'RANK S'
      : acc >= 80
        ? 'RANK A'
        : 'RANK B';
  if (vicRank) {
    vicRank.textContent = computedRank;
  }
  const activeMission = gameCurrentMission();
  if (activeMission && typeof saveGameMissionRank === 'function') {
    saveGameMissionRank(activeMission.id, computedRank);
  }
  const vicCard = element('game-victory')?.querySelector('.game-victory-card');
  if (vicCard) vicCard.classList.toggle('is-boss', gameState.isBossMission);

  const diffCfg = gameState.activeDifficulty ? GAME_DIFFICULTIES[gameState.activeDifficulty] : null;
  syncGameDiffPill(element('game-vic-diff'), gameState.activeDifficulty);

  const mult = diffCfg ? diffCfg.mult : 1.0;
  const baseScore = gameState.attempts > 0
    ? (gameState.correct * 100 + gameState.evalsSaved * 40 + acc * 2)
    : (res.steps.length * 60 + gameState.evalsSaved * 40);
  const finalScore = Math.round(baseScore * mult);
  const scoreLabel = diffCfg ? `Score (${diffCfg.label} · ${diffCfg.multLabel})` : 'Final Score';

  element('game-vic-stats').innerHTML = `
    <div class="game-stat-tile is-score"><span>${scoreLabel}</span><strong>${finalScore.toLocaleString()} pts</strong></div>
    <div class="game-stat-tile"><span>Final Bracket</span><strong>[${format(fin.a, 4)}, ${format(fin.b, 4)}]</strong></div>
    <div class="game-stat-tile"><span>Midpoint x*</span><strong>${format(mid, 5)}</strong></div>
    <div class="game-stat-tile"><span>f(x*) Estimate</span><strong>${Number.isFinite(fMid) ? format(fMid, 5) : '—'}</strong></div>
    <div class="game-stat-tile"><span>Evals Saved</span><strong>${gameState.evalsSaved} reused ↻</strong></div>
  `;

  const nextRndBtn = element('game-vic-next-random');
  if (nextRndBtn) {
    const nextTier = GAME_DIFFICULTIES[gameState.activeDifficulty || gameState.selectedDifficulty || 'medium'];
    nextRndBtn.textContent = `🎲 Next Random (${nextTier.label})`;
  }

  element('game-victory').hidden = false;
  renderGameDrawer();
  drawGameArenaSvg();
  element('game-next-btn').hidden = true;
  element('game-slice-left').hidden = true;
  element('game-slice-right').hidden = true;
  gameSetActionStatus('Mission complete');

  const bossNote = gameState.isBossMission
    ? `Whoa — notice the deeper valley at x ≈ 0.28 got discarded because this curve had TWO valleys! Unimodality is essential.`
    : `Mission clear! Final bracket [${format(fin.a, 4)}, ${format(fin.b, 4)}] meets width ≤ ${format(res.input.tolerance, 4)} with midpoint x* ≈ ${format(mid, 4)}.`;
  gameTypeDialogue(bossNote, gameState.isBossMission ? 'shocked' : 'victory');

  const replayBtn = element('game-vic-replay');
  if (replayBtn) replayBtn.focus();
}

function renderGameDrawer() {
  if (!gameState.run) return;
  const res = gameState.run.result;
  const isGss = res.method === 'gss';
  const hideCurrentOutcome = gameState.phase === 'place' || gameState.phase === 'compare';
  element('game-drawer-head').innerHTML = isGss
    ? '<tr><th scope="col">i</th><th scope="col">a<sub>i+1</sub></th><th scope="col">b<sub>i+1</sub></th><th scope="col">f(a<sub>i+1</sub>)</th><th scope="col">f(b<sub>i+1</sub>)</th><th scope="col">Status</th></tr>'
    : '<tr><th scope="col">k</th><th scope="col">p<sub>k</sub></th><th scope="col">f(α)</th><th scope="col">f(β)</th><th scope="col">Retained</th><th scope="col">Status</th></tr>';

  if (isGss) {
    const maxIter = gameState.phase === 'done'
      ? res.tableRows.length - 1
      : Math.min(gameState.stepIdx, res.tableRows.length - 1);
    const visible = res.tableRows.slice(0, maxIter + 1);
    element('game-drawer-rows').innerHTML = visible.map((r, idx) => {
      const isCurrent = idx === gameState.stepIdx && gameState.phase !== 'done';
      const statusCell = isCurrent && hideCurrentOutcome
        ? '<span class="status-badge is-continue">—</span>'
        : `<span class="status-badge ${r.status === 'STOP' ? 'is-stop' : 'is-continue'}">${r.status}</span>`;
      return `<tr class="${isCurrent || (gameState.phase === 'done' && idx === visible.length - 1) ? 'active-row' : ''}">
        <td>${r.iteration}</td>
        <td>${format(r.aNext, 4)}</td>
        <td>${format(r.bNext, 4)}</td>
        <td>${format(r.fANext, 4)}</td>
        <td>${format(r.fBNext, 4)}</td>
        <td>${statusCell}</td>
      </tr>`;
    }).join('');
  } else {
    const tol = res.input.tolerance;
    const visible = res.steps.slice(0, gameState.stepIdx + 1);
    element('game-drawer-rows').innerHTML = visible.map((s, idx) => {
      const isCurrent = idx === gameState.stepIdx && gameState.phase !== 'done';
      const st = stepStatus(s, tol);
      const retainedCell = isCurrent && hideCurrentOutcome ? '—' : `[${format(s.after.a, 3)}, ${format(s.after.b, 3)}]`;
      const statusCell = isCurrent && hideCurrentOutcome
        ? '<span class="status-badge is-continue">—</span>'
        : `<span class="status-badge ${st === 'STOP' ? 'is-stop' : 'is-continue'}">${st}</span>`;
      return `<tr class="${isCurrent || (gameState.phase === 'done' && idx === visible.length - 1) ? 'active-row' : ''}">
        <td>${s.k}</td>
        <td>${format(s.ratio, 4)}</td>
        <td>${format(s.fAlpha, 4)}</td>
        <td>${format(s.fBeta, 4)}</td>
        <td>${retainedCell}</td>
        <td>${statusCell}</td>
      </tr>`;
    }).join('');
  }
}

function gameExportCsv() {
  if (!gameState.run) return;
  const res = gameState.run.result;
  if (res.method === 'gss') {
    const heading = 'Iteration,a,b,a_{i+1},b_{i+1},f(a_{i+1}),f(b_{i+1}),b-a,Decision,Status';
    const rows = res.tableRows.map(r => [r.iteration, r.a, r.b, r.aNext, r.bNext, r.fANext, r.fBNext, r.width, `"${r.decisionLabel}"`, r.status].join(','));
    downloadCsv(`golden-section-${res.input.goal}-iterations.csv`, [heading, ...rows]);
  } else {
    if (res.steps.length === 0) return;
    const tol = res.input.tolerance;
    const eps1 = res.input.perturbation;
    const heading = 'k,a_k,b_k,p_k,alpha_k,beta_k,f(alpha_k),f(beta_k),updated_width,a_next,b_next,decision,status,is_final,epsilon_1';
    const rows = res.steps.map(row => [
      ...stepValues(row), row.after.a, row.after.b, row.decision, stepStatus(row, tol), row.final, row.final ? eps1 : 0,
    ].join(','));
    downloadCsv('fibonacci-search-iterations.csv', [heading, ...rows]);
  }
}

function gameExportXlsx() {
  if (!gameState.run) return;
  if (gameState.run.result.method === 'gss') downloadGssExcel(gameState.run.result, gameState.run.expression);
  else downloadExcel(gameState.run.result, gameState.run.expression);
}

// ============================================================
// Arena SVG Renderer (Slice Curtain, Corner Peel, Sparks, Click Zones)
// ============================================================
function drawGameArenaSvg() {
  const svg = element('game-arena-svg');
  if (!svg || !gameState.run) return;
  const res = gameState.run.result;
  const isGss = res.method === 'gss';
  const isMax = isGss && res.input.goal === 'max';
  const s = res.steps.length ? gameStepData() : null;

  const compact = svg.clientWidth > 0 && svg.clientWidth < 560;
  const W = compact ? 520 : 880;
  const H = compact ? 310 : 340;
  const left = compact ? 58 : 72;
  const right = compact ? 500 : 848;
  const top = compact ? 26 : 28;
  const bottom = compact ? 266 : 294;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  const tickFs = compact ? 13 : 11;
  const axisFs = compact ? 13.5 : 11.5;
  const pillFs = compact ? 13 : 11.5;
  const tagFs = compact ? 12.5 : 11;

  const viewA = gameState.camera.a;
  const viewB = gameState.camera.b;

  const samples = [];
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i <= 150; i++) {
    const x = viewA + (viewB - viewA) * (i / 150);
    const y = gameState.run.evaluate(x);
    if (Number.isFinite(y)) {
      samples.push([x, y]);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const spanY = maxY - minY;
  const padY = spanY > 0 ? spanY * 0.18 : 0.25;
  const y0 = (Number.isFinite(minY) ? minY : -1) - padY;
  const y1 = (Number.isFinite(maxY) ? maxY : 1) + padY;
  const toX = x => left + ((x - viewA) / Math.max(1e-12, viewB - viewA)) * (right - left);
  const toY = y => bottom - ((y - y0) / Math.max(1e-12, y1 - y0)) * (bottom - top);

  const curveD = samples.map((p, i) => `${i === 0 ? 'M' : 'L'}${toX(p[0]).toFixed(1)} ${toY(p[1]).toFixed(1)}`).join(' ');

  // Nice ticks
  const xTickVals = niceTicks(viewA, viewB, compact ? 4 : 6);
  const yTickVals = niceTicks(y0, y1, compact ? 4 : 5);
  const xTicksSvg = xTickVals.map(v => {
    const tx = toX(v);
    if (tx < left - 1 || tx > right + 1) return '';
    return `<line x1="${tx}" y1="${top}" x2="${tx}" y2="${bottom}" stroke="var(--grid)" stroke-width="1"/>
            <text x="${tx}" y="${bottom + (compact ? 20 : 18)}" text-anchor="middle" font-size="${tickFs}" fill="var(--muted)">${format(v, 3)}</text>`;
  }).join('');
  const yTicksSvg = yTickVals.map(v => {
    const ty = toY(v);
    if (ty < top - 1 || ty > bottom + 1) return '';
    return `<line x1="${left}" y1="${ty}" x2="${right}" y2="${ty}" stroke="var(--grid)" stroke-width="1"/>
            <text x="${left - 8}" y="${ty + 4}" text-anchor="end" font-size="${tickFs}" fill="var(--muted)">${format(v, 3)}</text>`;
  }).join('');

  if (!s) {
    svg.innerHTML = `${xTicksSvg}${yTicksSvg}
      <path d="${curveD}" fill="none" stroke="var(--accent)" stroke-width="3"/>
      <line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="var(--panel-line)" stroke-width="1.5"/>
      <line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="var(--panel-line)" stroke-width="1.5"/>
      <text x="${right}" y="${bottom + (compact ? 36 : 33)}" text-anchor="end" font-size="${axisFs}" font-weight="700" fill="var(--muted)">x</text>
      <text x="${left - 10}" y="${top - 8}" text-anchor="end" font-size="${axisFs}" font-weight="700" fill="var(--muted)">f(x)</text>`;
    return;
  }

  const xA = toX(s.before.a);
  const xB = toX(s.before.b);
  const xAlpha = toX(s.alpha);
  const xBeta = toX(s.beta);
  const yAlpha = toY(s.fAlpha);
  const yBeta = toY(s.fBeta);
  const discardSide = gameDiscardSide(s, isGss);
  const p1 = isGss ? 'a₁' : 'α';
  const p2 = isGss ? 'b₁' : 'β';
  const reuse = gameState.stepIdx > 0 ? reusedPoint(res.steps[gameState.stepIdx - 1], s) : null;

  // Unified bladeX discard curtain + corner peel + geometric sparks
  const pEase = easeInOutCubic(clamp01(gameState.sliceProgress));
  let discL = 0, discW = 0, keepL = xA, keepR = xB, bladeX = null;
  if (gameState.sliceProgress > 0) {
    if (discardSide === 'left') {
      bladeX = lerp(xA, xAlpha, pEase);
      discL = xA;
      discW = Math.max(0, bladeX - xA);
      keepL = bladeX;
      keepR = xB;
    } else {
      bladeX = lerp(xB, xBeta, pEase);
      discL = bladeX;
      discW = Math.max(0, xB - bladeX);
      keepL = xA;
      keepR = bladeX;
    }
  }

  const visKeepL = Math.max(left, keepL);
  const visKeepR = Math.min(right, keepR);
  const visDiscL = Math.max(left, discL);
  const visDiscR = Math.min(right, discL + discW);
  const visDiscW = Math.max(0, visDiscR - visDiscL);

  const sparksSvg = bladeX !== null && gameState.sliceProgress > 0.04 && gameState.sliceProgress < 0.96
    ? (() => {
        const dir = discardSide === 'left' ? 1 : -1;
        return `<g fill="var(--accent)" stroke="var(--discard-line)" stroke-width="1.2">
          <rect x="${bladeX + dir * 10}" y="${top + 60}" width="7" height="7" transform="rotate(45 ${bladeX + dir * 13} ${top + 63})"/>
          <rect x="${bladeX + dir * 18}" y="${top + 130}" width="9" height="9" transform="rotate(45 ${bladeX + dir * 22} ${top + 134})"/>
          <rect x="${bladeX + dir * 8}" y="${top + 205}" width="6" height="6" transform="rotate(45 ${bladeX + dir * 11} ${top + 208})"/>
        </g>`;
      })()
    : '';

  const peelSvg = bladeX !== null && visDiscW > 18
    ? (() => {
        const dir = discardSide === 'left' ? -1 : 1;
        return `<path d="M${bladeX} ${bottom} Q${bladeX + dir * 14} ${bottom - 18} ${bladeX + dir * 18} ${bottom - 2} Z" fill="var(--discard-line)" opacity="0.35"/>`;
      })()
    : '';

  // Drop-in point animation
  const pDrop = clamp01(gameState.placeProgress);
  const curYAlpha = lerp(top + 8, yAlpha, pDrop);
  const curYBeta = lerp(top + 8, yBeta, pDrop);

  // Do NOT spoil the winning point during interactive compare or initial placement
  const revealWinner = (gameState.phase === 'slicing' || gameState.phase === 'resolved' || gameState.phase === 'done' || (gameState.phase === 'compare' && gameState.autoPlay));
  const alphaWins = discardSide === 'right';
  const colAlpha = revealWinner && alphaWins ? 'var(--success)' : 'var(--accent)';
  const colBeta = revealWinner && !alphaWins ? 'var(--success)' : 'var(--beta)';
  const rAlpha = revealWinner ? (alphaWins ? 8.5 : 6.5) : 7;
  const rBeta = revealWinner ? (!alphaWins ? 8.5 : 6.5) : 7;

  // On-plot numeric comparison badge (shown only once winner is revealed)
  const cmpBadgeSvg = revealWinner
    ? (() => {
        const cmpSym = s.fAlpha < s.fBeta ? '<' : s.fAlpha > s.fBeta ? '>' : '=';
        const cmpTxt = `${format(s.fAlpha, 4)} ${cmpSym} ${format(s.fBeta, 4)}`;
        const cw = Math.max(136, Math.ceil(cmpTxt.length * (compact ? 8 : 7.2) + 22));
        const cx = Math.min(right - cw - 6, Math.max(left + 6, (visKeepL + visKeepR) / 2 - cw / 2));
        const cy = top + 28;
        return `<g>
          <rect x="${cx}" y="${cy}" width="${cw}" height="22" rx="2" fill="var(--success-soft)" stroke="var(--success-line)" stroke-width="1.3"/>
          <text x="${cx + cw / 2}" y="${cy + 15}" text-anchor="middle" font-size="${tagFs}" font-weight="700" fill="var(--success-ink)">${cmpTxt}</text>
        </g>`;
      })()
    : '';

  // Interactive clickable slice zones with curve-clear full-contrast tags
  const midY = (top + bottom) / 2;
  const clickZonesSvg = gameState.phase === 'compare' && !gameState.autoPlay
    ? (() => {
        const leftZoneL = Math.max(left, xA);
        const leftZoneW = Math.max(0, xAlpha - leftZoneL);
        const leftMidVal = (Math.max(viewA, s.before.a) + s.alpha) / 2;
        const leftCurveY = toY(gameState.run.evaluate(leftMidVal));
        const tagYL = Number.isFinite(leftCurveY) && leftCurveY > midY ? top + 46 : bottom - 34;
        const tagWL = compact ? 98 : 92;

        const rightZoneR = Math.min(right, xB);
        const rightZoneW = Math.max(0, rightZoneR - xBeta);
        const rightMidVal = (s.beta + Math.min(viewB, s.before.b)) / 2;
        const rightCurveY = toY(gameState.run.evaluate(rightMidVal));
        const tagYR = Number.isFinite(rightCurveY) && rightCurveY > midY ? top + 46 : bottom - 34;
        const tagWR = compact ? 104 : 96;

        return `<g class="game-slice-zone" data-plot-slice="left">
          <rect class="zone-bg" x="${leftZoneL}" y="${top + 26}" width="${leftZoneW}" height="${bottom - top - 26}" fill="var(--discard-line)" opacity="0.05"/>
          ${leftZoneW > 64 ? `<g class="zone-tag" opacity="1"><rect x="${leftZoneL + leftZoneW / 2 - tagWL / 2}" y="${tagYL - 12}" width="${tagWL}" height="24" rx="2" fill="var(--surface)" stroke="var(--discard-line)" stroke-width="1.5" stroke-dasharray="3 2"/><text x="${leftZoneL + leftZoneW / 2}" y="${tagYL + 4}" text-anchor="middle" font-size="${tagFs}" font-weight="700" fill="var(--discard-line)">✂ SLICE LEFT</text></g>` : ''}
        </g>
        <g class="game-slice-zone" data-plot-slice="right">
          <rect class="zone-bg" x="${xBeta}" y="${top + 26}" width="${rightZoneW}" height="${bottom - top - 26}" fill="var(--discard-line)" opacity="0.05"/>
          ${rightZoneW > 64 ? `<g class="zone-tag" opacity="1"><rect x="${xBeta + rightZoneW / 2 - tagWR / 2}" y="${tagYR - 12}" width="${tagWR}" height="24" rx="2" fill="var(--surface)" stroke="var(--discard-line)" stroke-width="1.5" stroke-dasharray="3 2"/><text x="${xBeta + rightZoneW / 2}" y="${tagYR + 4}" text-anchor="middle" font-size="${tagFs}" font-weight="700" fill="var(--discard-line)">✂ SLICE RIGHT</text></g>` : ''}
        </g>`;
      })()
    : '';

  // Reuse floating tag (correctly checks reuse.to === 'alpha')
  const reuseSvg = reuse && pDrop > 0.85
    ? (() => {
        const isAlphaReused = reuse.to === 'alpha';
        const rx = isAlphaReused ? xAlpha : xBeta;
        const ry = isAlphaReused ? yAlpha : yBeta;
        const rw = compact ? 142 : 132;
        const bx = Math.min(right - rw - 6, Math.max(left + 6, rx - rw / 2));
        const by = Math.max(top + 30, ry - 42);
        return `<g transform="translate(${bx}, ${by})">
          <rect width="${rw}" height="23" rx="2" fill="var(--success-soft)" stroke="var(--success-line)" stroke-width="1.4"/>
          <text x="${rw / 2}" y="15.5" text-anchor="middle" font-size="${tagFs}" font-weight="700" fill="var(--success-ink)">↻ REUSED · -1 EVAL!</text>
        </g>`;
      })()
    : '';

  // Dynamic-width, de-collided alpha/beta callout pills
  const lblAlpha = `${p1}: ${format(s.fAlpha, 4)}`;
  const lblBeta = `${p2}: ${format(s.fBeta, 4)}`;
  const pillWAlpha = Math.max(compact ? 112 : 104, Math.ceil(lblAlpha.length * (compact ? 8.2 : 7.4) + 20));
  const pillWBeta = Math.max(compact ? 112 : 104, Math.ceil(lblBeta.length * (compact ? 8.2 : 7.4) + 20));
  const pillH = compact ? 24 : 22;

  const pillAlphaX = Math.min(right - pillWAlpha - 4, Math.max(left + 4, xAlpha - pillWAlpha / 2));
  const pillBetaX = Math.min(right - pillWBeta - 4, Math.max(left + 4, xBeta - pillWBeta / 2));
  const pillAlphaY = Math.min(bottom - pillH - 6, Math.max(top + 34, curYAlpha + 14));
  let pillBetaY = Math.min(bottom - pillH - 6, Math.max(top + 34, curYBeta + 14));
  if (Math.abs((pillBetaX + pillWBeta / 2) - (pillAlphaX + pillWAlpha / 2)) < (pillWAlpha + pillWBeta) / 2 + 6 && Math.abs(pillBetaY - pillAlphaY) < pillH + 6) {
    pillBetaY = pillAlphaY - pillH - 10 >= top + 34 ? pillAlphaY - pillH - 10 : Math.min(bottom - pillH - 6, pillAlphaY + pillH + 8);
  }

  // Dynamic width pill
  const widthLabel = `width = ${format(gameState.phase === 'resolved' ? s.width : (s.before.b - s.before.a), 4)}`;
  const widthPillW = Math.max(compact ? 128 : 118, Math.ceil(widthLabel.length * (compact ? 7.8 : 7.0) + 18));
  const widthPillX = Math.min(right - widthPillW - 4, Math.max(left + 4, (visKeepL + visKeepR) / 2 - widthPillW / 2));

  const burstSvg = gameState.phase === 'done'
    ? (() => {
        const fin = res.finalInterval;
        const midX = fin.a + (fin.b - fin.a) / 2;
        const midY = gameState.run.evaluate(midX);
        if (!Number.isFinite(midY)) return '';
        const bx = toX(midX);
        const by = toY(midY);
        const pts = [
          [-26, -16], [26, -16], [-32, 6], [32, 6], [0, -30], [-16, 22], [16, 22],
        ];
        return `<g class="game-burst" opacity="0.9">
          <circle cx="${bx}" cy="${by}" r="16" fill="none" stroke="var(--success)" stroke-width="2" stroke-dasharray="4 3"/>
          <circle cx="${bx}" cy="${by}" r="6.5" fill="var(--success)" stroke="var(--surface)" stroke-width="2"/>
          ${pts.map(([dx, dy], idx) => `<rect x="${bx + dx - 3}" y="${by + dy - 3}" width="6" height="6" fill="${idx % 2 === 0 ? 'var(--accent)' : 'var(--success)'}" transform="rotate(45 ${bx + dx} ${by + dy})"/>`).join('')}
        </g>`;
      })()
    : '';

  svg.innerHTML = `
    <defs>
      <clipPath id="g-plot-clip"><rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}"/></clipPath>
      <clipPath id="g-keep-clip"><rect x="${visKeepL}" y="${top}" width="${Math.max(0, visKeepR - visKeepL)}" height="${bottom - top}"/></clipPath>
      <pattern id="g-disc-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="10" stroke="var(--discard-line)" stroke-width="2" opacity="0.32"/>
      </pattern>
    </defs>
    ${xTicksSvg}${yTicksSvg}
    <g clip-path="url(#g-plot-clip)">
      <rect x="${visKeepL}" y="${top}" width="${Math.max(0, visKeepR - visKeepL)}" height="${bottom - top}" fill="var(--keep-fill)"/>
      <rect x="${visDiscL}" y="${top}" width="${visDiscW}" height="${bottom - top}" fill="var(--discard-fill)"/>
      <rect x="${visDiscL}" y="${top}" width="${visDiscW}" height="${bottom - top}" fill="url(#g-disc-hatch)"/>
      ${visDiscW > 90 ? `<text x="${visDiscL + visDiscW / 2}" y="${(top + bottom) / 2}" text-anchor="middle" font-size="14" font-weight="700" letter-spacing="2" fill="var(--discard-line)" opacity="0.72">DISCARDED</text>` : ''}
      ${bladeX !== null ? `<line x1="${bladeX}" y1="${top}" x2="${bladeX}" y2="${bottom}" stroke="var(--discard-line)" stroke-width="2.6"/>` : ''}
      ${peelSvg}
      ${sparksSvg}
      ${clickZonesSvg}
      <path d="${curveD}" fill="none" stroke="var(--accent)" stroke-width="2.2" opacity="0.22"/>
      <path d="${curveD}" fill="none" stroke="var(--accent)" stroke-width="3.1" clip-path="url(#g-keep-clip)"/>
      <line x1="${visKeepL}" y1="${top + 14}" x2="${visKeepR}" y2="${top + 14}" stroke="var(--accent-ink)" stroke-width="1.5"/>
      <rect x="${widthPillX}" y="${top + 3}" width="${widthPillW}" height="21" rx="2" fill="var(--surface)" stroke="var(--accent-line)"/>
      <text x="${widthPillX + widthPillW / 2}" y="${top + 17.5}" text-anchor="middle" font-size="${tagFs}" font-weight="700" fill="var(--accent-ink)">${widthLabel}</text>
      ${cmpBadgeSvg}
      <line x1="${xAlpha}" y1="${curYAlpha}" x2="${xAlpha}" y2="${bottom}" stroke="${colAlpha}" stroke-width="1.5" stroke-dasharray="4 4"/>
      <line x1="${xBeta}" y1="${curYBeta}" x2="${xBeta}" y2="${bottom}" stroke="${colBeta}" stroke-width="1.5" stroke-dasharray="4 4"/>
      ${revealWinner && alphaWins ? `<circle cx="${xAlpha}" cy="${curYAlpha}" r="12.5" fill="none" stroke="var(--success)" stroke-width="1.8" opacity="0.6"/>` : ''}
      ${revealWinner && !alphaWins ? `<circle cx="${xBeta}" cy="${curYBeta}" r="12.5" fill="none" stroke="var(--success)" stroke-width="1.8" opacity="0.6"/>` : ''}
      <circle cx="${xAlpha}" cy="${curYAlpha}" r="${rAlpha}" fill="${colAlpha}" stroke="var(--surface)" stroke-width="2.3"/>
      <circle cx="${xBeta}" cy="${curYBeta}" r="${rBeta}" fill="${colBeta}" stroke="var(--surface)" stroke-width="2.3"/>
      <rect x="${pillAlphaX}" y="${pillAlphaY}" width="${pillWAlpha}" height="${pillH}" rx="2" fill="${colAlpha}"/>
      <text x="${pillAlphaX + pillWAlpha / 2}" y="${pillAlphaY + pillH * 0.68}" text-anchor="middle" font-size="${pillFs}" font-weight="700" fill="var(--on-accent)">${lblAlpha}</text>
      <rect x="${pillBetaX}" y="${pillBetaY}" width="${pillWBeta}" height="${pillH}" rx="2" fill="${colBeta}"/>
      <text x="${pillBetaX + pillWBeta / 2}" y="${pillBetaY + pillH * 0.68}" text-anchor="middle" font-size="${pillFs}" font-weight="700" fill="var(--on-accent)">${lblBeta}</text>
      ${reuseSvg}
      ${burstSvg}
    </g>
    <line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="var(--panel-line)" stroke-width="1.5"/>
    <line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="var(--panel-line)" stroke-width="1.5"/>
    <text x="${right}" y="${bottom + (compact ? 36 : 33)}" text-anchor="end" font-size="${axisFs}" font-weight="700" fill="var(--muted)">x</text>
    <text x="${left - 10}" y="${top - 8}" text-anchor="end" font-size="${axisFs}" font-weight="700" fill="var(--muted)">f(x)</text>
  `;
}

// ============================================================
// Public Hooks & Event Wiring
// ============================================================
function openGameView(withTransition = true) {
  const activate = () => {
    renderGameSetupScreen();
    gameSyncAudioButtons();
    GameAudio.startBgm(activeMethod);
  };
  if (withTransition) playGameTransition(activate);
  else activate();
}

function closeGameView() {
  gameClearTimers();
  closeGameCutscene(false);
  clearTimeout(gameState.transitionMidTimer);
  clearTimeout(gameState.transitionTimer);
  gameState.transitionMidTimer = 0;
  gameState.transitionTimer = 0;
  const overlay = element('game-transition');
  if (overlay) {
    overlay.hidden = true;
    overlay.classList.remove('is-active');
  }
  GameAudio.stopBgm();
}

function onGameMethodChanged() {
  closeGameCutscene(false);
  gameState.activeDifficulty = null;
  gameState.activeRandomSpeech = '';
  GameAudio.setBgmMethod(activeMethod);
  renderGameSetupScreen();
}

function setGameDrawerOpen(open, restoreFocus = false) {
  const drawer = element('game-table-drawer');
  const tblBtn = element('game-table-btn');
  if (!drawer || !tblBtn) return;
  drawer.hidden = !open;
  tblBtn.setAttribute('aria-pressed', String(open));
  tblBtn.setAttribute('aria-expanded', String(open));
  if (open) {
    element('game-drawer-close')?.focus();
  } else if (restoreFocus) {
    tblBtn.focus();
  }
}

// Setup listeners
const diffTiersEl = element('game-diff-tiers');
if (diffTiersEl) {
  diffTiersEl.onclick = event => {
    const btn = event.target.closest('button[data-game-diff]');
    if (!btn) return;
    applyRandomGameMission(btn.dataset.gameDiff, false);
  };
}
const randomBtnEl = element('game-random-btn');
if (randomBtnEl) {
  randomBtnEl.onclick = () => {
    applyRandomGameMission(gameState.activeDifficulty || gameState.selectedDifficulty || 'medium', false);
  };
}

const missionGridEl = element('game-mission-grid');
if (missionGridEl) {
  missionGridEl.onclick = event => {
    const btn = event.target.closest('button[data-mission-idx]');
    if (!btn) return;
    GameAudio.sfx.blip();
    const idx = Number(btn.dataset.missionIdx);
    gameState.missionIdx[activeMethod] = idx;
    gameState.activeDifficulty = null;
    gameState.activeRandomSpeech = '';
    renderGameSetupScreen();
    const restored = missionGridEl.querySelector(`button[data-mission-idx="${idx}"]`);
    if (restored) restored.focus();
  };
}

element('game-goal-toggle').onclick = event => {
  const btn = event.target.closest('button[data-game-goal]');
  if (!btn) return;
  GameAudio.sfx.blip();
  gameState.isBossMission = false;
  gameState.goal = btn.dataset.gameGoal === 'max' ? 'max' : 'min';
  for (const b of element('game-goal-toggle').querySelectorAll('button[data-game-goal]')) {
    b.setAttribute('aria-pressed', String(b.dataset.gameGoal === gameState.goal));
  }
  if (typeof updateMathLivePreview === 'function') {
    updateMathLivePreview('game-fx', 'game-math-preview');
  }
  renderGameSetupPreview();
};

for (const id of GAME_INPUT_IDS) {
  const inp = element(id);
  if (inp) inp.oninput = () => {
    gameState.isBossMission = false;
    gameState.missionIdx[activeMethod] = -1;
    gameState.activeDifficulty = null;
    gameState.activeRandomSpeech = '';
    syncGameDifficultyButtons();
    renderGameSetupPreview();
  };
}

if (element('game-clear-btn')) element('game-clear-btn').onclick = clearGameSetup;
if (element('game-intro-btn')) {
  element('game-intro-btn').onclick = () => {
    GameAudio.sfx.blip();
    openGameCutscene(null);
  };
}
if (element('cutscene-skip-btn')) {
  element('cutscene-skip-btn').onclick = () => {
    GameAudio.sfx.blip();
    closeGameCutscene(true);
  };
}
if (element('cutscene-enter-btn')) {
  element('cutscene-enter-btn').onclick = () => {
    GameAudio.sfx.blip();
    closeGameCutscene(true);
  };
}
if (element('cutscene-skip-next')) {
  element('cutscene-skip-next').onchange = event => {
    gameState.skipCutscene = Boolean(event.currentTarget.checked);
  };
}

const interactiveChk = element('game-interactive-chk');
if (interactiveChk) {
  interactiveChk.onchange = () => renderGameSetupPreview();
}

element('game-start-btn').onclick = () => startGameMission(false);
element('game-back-setup').onclick = () => { GameAudio.sfx.blip(); renderGameSetupScreen(); };
element('game-vic-setup').onclick = () => { GameAudio.sfx.blip(); renderGameSetupScreen(); };
const vicNextRandomBtn = element('game-vic-next-random');
if (vicNextRandomBtn) {
  vicNextRandomBtn.onclick = () => {
    applyRandomGameMission(gameState.activeDifficulty || gameState.selectedDifficulty || 'medium', true);
  };
}
element('game-vic-replay').onclick = () => { GameAudio.sfx.blip(); resetGameArena(); };
element('game-restart-btn').onclick = () => { GameAudio.sfx.blip(); resetGameArena(); };
element('game-slice-left').onclick = () => handleGameSliceChoice('left');
element('game-slice-right').onclick = () => handleGameSliceChoice('right');
element('game-next-btn').onclick = () => { GameAudio.sfx.blip(); advanceGameStep(); };

const vicCloseBtn = element('game-vic-close');
if (vicCloseBtn) {
  vicCloseBtn.onclick = () => {
    GameAudio.sfx.blip();
    element('game-victory').hidden = true;
    element('game-restart-btn')?.focus();
  };
}

const dialogueMid = document.querySelector('#game-dialogue-bar .game-dialogue-mid');
if (dialogueMid) {
  dialogueMid.addEventListener('click', finishGameTypewriter);
}

element('game-arena-svg').onclick = event => {
  const zone = event.target.closest('[data-plot-slice]');
  if (zone && gameState.phase === 'compare' && !gameState.autoPlay) {
    handleGameSliceChoice(zone.dataset.plotSlice);
  }
};

element('game-table-btn').onclick = () => {
  GameAudio.sfx.blip();
  const drawer = element('game-table-drawer');
  setGameDrawerOpen(drawer.hidden, true);
};
element('game-drawer-close').onclick = () => {
  GameAudio.sfx.blip();
  setGameDrawerOpen(false, true);
};

for (const id of ['game-bgm-btn', 'game-setup-bgm-btn']) {
  const btn = element(id);
  if (btn) btn.onclick = () => {
    GameAudio.toggleBgm();
    gameSyncAudioButtons();
  };
}
for (const id of ['game-sfx-btn', 'game-setup-sfx-btn']) {
  const btn = element(id);
  if (btn) btn.onclick = () => {
    GameAudio.toggleSfx();
    gameSyncAudioButtons();
  };
}

element('game-auto-btn').onclick = () => {
  GameAudio.sfx.blip();
  gameState.autoPlay = !gameState.autoPlay;
  element('game-auto-btn').setAttribute('aria-pressed', String(gameState.autoPlay));
  element('game-auto-btn').textContent = gameState.autoPlay ? '⏸ Auto-Play' : '▶ Auto-Play';
  clearTimeout(gameState.autoTimer);
  if (gameState.autoPlay) {
    if (gameState.phase === 'compare') executeSlice(false);
    else if (gameState.phase === 'resolved') advanceGameStep();
  } else {
    drawGameArenaSvg();
  }
};

if (element('game-export-csv')) element('game-export-csv').onclick = gameExportCsv;
element('game-export-xlsx').onclick = gameExportXlsx;
element('game-vic-xlsx').onclick = gameExportXlsx;

// Keyboard shortcuts when Game Arena or Derivation Cutscene is active
document.addEventListener('keydown', event => {
  const cutscene = element('game-cutscene');
  if (cutscene && !cutscene.hidden) {
    if (event.key === 'Escape' || event.code === 'Space') {
      const tag = event.target?.tagName;
      if (event.code === 'Space' && tag === 'INPUT') return;
      event.preventDefault();
      GameAudio.sfx.blip();
      closeGameCutscene(true);
    }
    return;
  }

  const gameRoot = element('game');
  if (!gameRoot || gameRoot.hidden || gameState.screen !== 'arena') return;
  const tag = event.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return;

  const vic = element('game-victory');
  const drawer = element('game-table-drawer');

  if (event.key === 'Escape') {
    if (vic && !vic.hidden) {
      event.preventDefault();
      GameAudio.sfx.blip();
      vic.hidden = true;
      element('game-restart-btn')?.focus();
      return;
    }
    if (drawer && !drawer.hidden) {
      event.preventDefault();
      GameAudio.sfx.blip();
      setGameDrawerOpen(false, true);
      return;
    }
    return;
  }

  if ((vic && !vic.hidden) || (drawer && !drawer.hidden)) return;

  if (event.key === 'ArrowLeft' && gameState.phase === 'compare' && !gameState.autoPlay) {
    event.preventDefault();
    handleGameSliceChoice('left');
  } else if (event.key === 'ArrowRight' && gameState.phase === 'compare' && !gameState.autoPlay) {
    event.preventDefault();
    handleGameSliceChoice('right');
  } else if (event.key === 'Enter' && gameState.phase === 'resolved' && tag !== 'BUTTON') {
    event.preventDefault();
    GameAudio.sfx.blip();
    advanceGameStep();
  }
});

// rAF-coalesced responsive SVG redraw on viewport resize
window.addEventListener('resize', () => {
  const gameRoot = element('game');
  if (!gameRoot || gameRoot.hidden || gameState.screen !== 'arena') return;
  if (gameState.resizeRafId) return;
  gameState.resizeRafId = requestAnimationFrame(() => {
    gameState.resizeRafId = 0;
    if (!gameRoot.hidden && gameState.screen === 'arena') {
      drawGameArenaSvg();
    }
  });
});
