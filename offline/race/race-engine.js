/* ============================================================
   Head-to-Head Race Mode — Prof. Gemino (Fib) vs. Prof. Ferrariz (GSS)
   Synchronized side-by-side solver comparison on the exact same f(x)
   ============================================================ */

const RACE_PRESETS = [
  { label: 'Lecture Quartic', fx: 'x^4 - 14x^3 + 60x^2 - 70x', a: '0', b: '2', tol: '0.2', eps1: '0.05' },
  { label: 'Quadratic Valley', fx: '3x^2 - 6x + 5', a: '0.5', b: '2', tol: '0.1', eps1: '0.02' },
  { label: 'Trig Bowl', fx: 'x^2 + 4cos(x)', a: '1', b: '3', tol: '0.1', eps1: '0.02' },
];

const RACE_FALLBACK_RANDOMS = [
  { fx: 'exp(x) - 3*x + 2', a: '0', b: '2', tol: '0.15', eps1: '0.05' },
  { fx: '(x - 1.3)^4 + 2*(x - 1.3)^2 + 1', a: '0', b: '2.5', tol: '0.18', eps1: '0.05' },
  { fx: 'x^2 - 3.4*x + 4', a: '0', b: '3', tol: '0.2', eps1: '0.05' },
  { fx: 'ln((x - 0.6)^2 + 1) + 0.4*x', a: '-1', b: '2', tol: '0.15', eps1: '0.04' },
  { fx: 'exp(0.6*x) + 3/(x + 1)', a: '0', b: '3', tol: '0.18', eps1: '0.05' },
];

const RACE_SPEED_MS = {
  0.5: 1200,
  1: 650,
  2: 320,
};

const raceState = {
  fibRun: null,
  gssRun: null,
  step: 0,
  maxSteps: 0,
  playing: false,
  timer: 0,
  pick: null, // 'fib' | 'gss' | 'tie' | null
  speed: 1,
  sfxEnabled: true,
  lastRandomExpr: '',
};

function racePlaySfx(kind, arg) {
  if (!raceState.sfxEnabled || typeof GameAudio === 'undefined' || !GameAudio || !GameAudio.sfx) return;
  if (kind === 'tick' && typeof GameAudio.sfx.fibTick === 'function') {
    GameAudio.sfx.fibTick(arg);
  } else if (kind === 'victory' && typeof GameAudio.sfx.victory === 'function') {
    GameAudio.sfx.victory();
  } else if (kind === 'wrong' && typeof GameAudio.sfx.wrong === 'function') {
    GameAudio.sfx.wrong();
  } else if (kind === 'blip' && typeof GameAudio.sfx.blip === 'function') {
    GameAudio.sfx.blip();
  }
}

function getRaceIntervalMs() {
  if (typeof isInstantMode === 'function' && isInstantMode()) return 180;
  return RACE_SPEED_MS[raceState.speed] || 650;
}

function getRacePickLabel(pick) {
  if (pick === 'fib') return 'Prof. Gemino (Fib)';
  if (pick === 'gss') return 'Prof. Ferrariz (GSS)';
  if (pick === 'tie') return 'Tie';
  return '';
}

function getRaceOutcome(fibRun, gssRun) {
  const fibTotal = fibRun.result.steps.length;
  const gssTotal = gssRun.result.steps.length;
  const fibFinalW = fibTotal > 0 ? fibRun.result.steps[fibTotal - 1].width : (fibRun.result.input.b - fibRun.result.input.a);
  const gssFinalW = gssTotal > 0 ? gssRun.result.steps[gssTotal - 1].width : (gssRun.result.input.b - gssRun.result.input.a);

  if (fibTotal < gssTotal) {
    return { winner: 'fib', reason: 'steps', fibTotal, gssTotal, fibFinalW, gssFinalW };
  }
  if (gssTotal < fibTotal) {
    return { winner: 'gss', reason: 'steps', fibTotal, gssTotal, fibFinalW, gssFinalW };
  }
  if (fibFinalW < gssFinalW - 1e-9) {
    return { winner: 'fib', reason: 'width', fibTotal, gssTotal, fibFinalW, gssFinalW };
  }
  if (gssFinalW < fibFinalW - 1e-9) {
    return { winner: 'gss', reason: 'width', fibTotal, gssTotal, fibFinalW, gssFinalW };
  }
  return { winner: 'tie', reason: 'tie', fibTotal, gssTotal, fibFinalW, gssFinalW };
}

function syncRacePredictUi() {
  const lockedByRace = Boolean(raceState.playing || raceState.step > 0);
  const bar = element('race-predict-bar');
  if (bar) {
    for (const btn of bar.querySelectorAll('button[data-race-pick]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.racePick === raceState.pick));
      btn.disabled = lockedByRace;
    }
  }
  const statusEl = element('race-predict-status');
  if (statusEl) {
    statusEl.hidden = false;
    statusEl.classList.toggle('is-locked', Boolean(raceState.pick));
    if (raceState.pick) {
      statusEl.textContent = `✓ Bet locked: ${getRacePickLabel(raceState.pick)}`;
    } else {
      statusEl.textContent = 'Pick a winner to unlock ▶ Start Race!';
    }
  }
}

function syncRaceSfxButton() {
  const btn = element('race-sfx-btn');
  if (!btn) return;
  btn.setAttribute('aria-pressed', String(raceState.sfxEnabled));
  btn.textContent = raceState.sfxEnabled ? '🔊 SFX' : '🔇 SFX';
}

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
      <text x="${(left + right) / 2}" y="${(top + bottom) / 2}" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--muted)">Enter f(x) above, pick a preset, or roll 🎲 Random Race</text>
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

  const brkLabel = `[${format(curBracket.a, 3)}, ${format(curBracket.b, 3)}]`;
  const brkW = Math.max(76, Math.ceil(brkLabel.length * 6.4 + 14));
  const brkCx = Math.max(left + brkW / 2 + 4, Math.min(right - brkW / 2 - 4, (xKeepA + xKeepB) / 2));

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
    <rect x="${(brkCx - brkW / 2).toFixed(1)}" y="${top + 3}" width="${brkW}" height="18" rx="2" fill="var(--surface)" stroke="${accentColor}" stroke-width="1.1"/>
    <text x="${brkCx.toFixed(1)}" y="${top + 15.5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${accentColor}">${brkLabel}</text>
  `;
}

function renderRaceTables(fibStep, gssStep) {
  const fibRowsEl = element('race-fib-rows');
  const gssRowsEl = element('race-gss-rows');
  const fibWrap = element('race-fib-table-wrap');
  const gssWrap = element('race-gss-table-wrap');
  const { fibRun, gssRun } = raceState;

  if (fibRowsEl) {
    if (!fibRun || fibStep <= 0) {
      fibRowsEl.innerHTML = `<tr><td colspan="5" class="race-table-empty">${fibRun ? 'Press Play or Step to reveal Fibonacci iterations.' : 'Start a race to reveal Fibonacci iterations.'}</td></tr>`;
    } else {
      const tol = fibRun.result.input.tolerance;
      const visible = fibRun.result.steps.slice(0, fibStep);
      fibRowsEl.innerHTML = visible.map((s, idx) => {
        const st = stepStatus(s, tol);
        const isLast = idx === visible.length - 1;
        return `<tr class="${isLast ? 'is-active' : ''}">
          <td>${s.k}</td>
          <td>${format(s.ratio, 4)}</td>
          <td>[${format(s.after.a, 4)}, ${format(s.after.b, 4)}]</td>
          <td>${format(s.width, 5)}</td>
          <td><span class="status-badge ${st === 'STOP' ? 'is-stop' : 'is-continue'}">${st}</span></td>
        </tr>`;
      }).join('');
      if (fibWrap) fibWrap.scrollTop = fibWrap.scrollHeight;
    }
  }

  if (gssRowsEl) {
    if (!gssRun || gssStep <= 0) {
      gssRowsEl.innerHTML = `<tr><td colspan="4" class="race-table-empty">${gssRun ? 'Press Play or Step to reveal Golden Section iterations.' : 'Start a race to reveal Golden Section iterations.'}</td></tr>`;
    } else {
      const visible = gssRun.result.steps.slice(0, gssStep);
      const total = gssRun.result.steps.length;
      gssRowsEl.innerHTML = visible.map((s, idx) => {
        const isStop = idx === total - 1 && gssStep >= total;
        const st = isStop ? 'STOP' : 'CONTINUE';
        const isLast = idx === visible.length - 1;
        return `<tr class="${isLast ? 'is-active' : ''}">
          <td>${s.iteration ?? idx}</td>
          <td>[${format(s.after.a, 4)}, ${format(s.after.b, 4)}]</td>
          <td>${format(s.width, 5)}</td>
          <td><span class="status-badge ${isStop ? 'is-stop' : 'is-continue'}">${st}</span></td>
        </tr>`;
      }).join('');
      if (gssWrap) gssWrap.scrollTop = gssWrap.scrollHeight;
    }
  }
}

function updateRaceLeadBanner(text, tone = '') {
  const banner = element('race-lead-banner');
  if (!banner) return;
  banner.textContent = text;
  banner.classList.remove('is-fib', 'is-gss', 'is-tie');
  if (tone) banner.classList.add(tone);
}

function renderRaceFrame() {
  const { fibRun, gssRun, step: k, maxSteps } = raceState;
  const fibLane = element('race-fib-lane');
  const gssLane = element('race-gss-lane');

  if (!fibRun || !gssRun) {
    if (element('race-fib-avatar')) element('race-fib-avatar').innerHTML = renderGameCharacterSvg('fib', 'idle');
    if (element('race-gss-avatar')) element('race-gss-avatar').innerHTML = renderGameCharacterSvg('gss', 'idle');
    if (fibLane) fibLane.classList.remove('is-winner');
    if (gssLane) gssLane.classList.remove('is-winner');
    drawRacePlot('race-fib-svg', null, 0, '#145bc5', false);
    drawRacePlot('race-gss-svg', null, 0, '#b45309', true);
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
    const playBtn = element('race-play-btn');
    playBtn.disabled = !raceState.pick;
    playBtn.title = raceState.pick ? 'Start the head-to-head race' : 'Pick a winner above to unlock Start Race';
    if (element('race-prev-btn')) element('race-prev-btn').disabled = true;
    element('race-step-btn').disabled = true;
    element('race-reset-btn').disabled = true;
    element('race-step-badge').textContent = 'READY · ENTER f(x) OR PICK A PRESET';
    updateRaceLeadBanner(
      raceState.pick ? `Bet locked: ${getRacePickLabel(raceState.pick)} · Start race!` : 'Standby · Pick a winner & start!',
      raceState.pick ? `is-${raceState.pick}` : ''
    );
    renderRaceTables(0, 0);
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
  const raceFinished = k >= maxSteps && maxSteps > 0;
  const outcome = getRaceOutcome(fibRun, gssRun);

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

  if (k > 0) {
    element('race-fib-sub').textContent = `Planned N = ${fibRun.result.plan.count} (F${toSubscript(fibRun.result.plan.count + 1)} = ${fibRun.result.plan.fib[fibRun.result.plan.count + 1]})`;
    element('race-gss-sub').textContent = `p ≈ 0.382 · ${gssRun.result.steps.length} shrinks to reach ε`;
  }

  // Dynamic avatar moods & live lead banner
  let fibMood = 'idle';
  let gssMood = 'idle';

  if (raceFinished) {
    if (outcome.winner === 'fib') {
      fibMood = 'victory';
      gssMood = 'shocked';
      updateRaceLeadBanner('★ Prof. Gemino (Fib) takes the checkered flag!', 'is-fib');
    } else if (outcome.winner === 'gss') {
      fibMood = 'shocked';
      gssMood = 'victory';
      updateRaceLeadBanner('★ Prof. Ferrariz (GSS) takes the checkered flag!', 'is-gss');
    } else {
      fibMood = 'victory';
      gssMood = 'victory';
      updateRaceLeadBanner('★ Dead heat — Exact Tie at the finish!', 'is-tie');
    }
  } else if (k === 0) {
    fibMood = 'idle';
    gssMood = 'idle';
    updateRaceLeadBanner(
      raceState.pick ? `Ready! Your pick: ${getRacePickLabel(raceState.pick)}` : 'At the starting line · Press Play or Step →',
      raceState.pick ? `is-${raceState.pick}` : ''
    );
  } else {
    const diff = Math.abs(fibW - gssW);
    if (fibDone && !gssDone) {
      fibMood = 'excited';
      gssMood = 'thinking';
      updateRaceLeadBanner(`Prof. Gemino converged first! Waiting on Ferrariz…`, 'is-fib');
    } else if (gssDone && !fibDone) {
      fibMood = 'thinking';
      gssMood = 'excited';
      updateRaceLeadBanner(`Prof. Ferrariz converged first! Waiting on Gemino…`, 'is-gss');
    } else if (fibW < gssW - 1e-9) {
      fibMood = 'excited';
      gssMood = 'thinking';
      updateRaceLeadBanner(`Prof. Gemino leads · tighter width by ${format(diff, 4)}`, 'is-fib');
    } else if (gssW < fibW - 1e-9) {
      fibMood = 'thinking';
      gssMood = 'excited';
      updateRaceLeadBanner(`Prof. Ferrariz pulls ahead · tighter width by ${format(diff, 4)}`, 'is-gss');
    } else {
      fibMood = 'excited';
      gssMood = 'excited';
      updateRaceLeadBanner(`Dead heat! Both at width ${format(fibW, 4)}`, 'is-tie');
    }
  }

  if (fibLane) fibLane.classList.toggle('is-winner', raceFinished && (outcome.winner === 'fib' || outcome.winner === 'tie'));
  if (gssLane) gssLane.classList.toggle('is-winner', raceFinished && (outcome.winner === 'gss' || outcome.winner === 'tie'));

  element('race-fib-avatar').innerHTML = renderGameCharacterSvg('fib', fibMood);
  element('race-gss-avatar').innerHTML = renderGameCharacterSvg('gss', gssMood);

  drawRacePlot('race-fib-svg', fibRun, fibStep, '#145bc5', false);
  drawRacePlot('race-gss-svg', gssRun, gssStep, '#b45309', true);
  renderRaceTables(fibStep, gssStep);

  element('race-step-badge').textContent = `RACE STEP ${k} / ${maxSteps}`;
  syncRacePredictUi();
  const playBtn = element('race-play-btn');
  playBtn.disabled = !raceState.pick;
  playBtn.title = raceState.pick ? 'Play or pause the race' : 'Pick a winner above to unlock Start Race';
  if (element('race-prev-btn')) element('race-prev-btn').disabled = k <= 0;
  element('race-step-btn').disabled = !raceState.pick || k >= maxSteps;
  element('race-reset-btn').disabled = k === 0;
  element('race-pill').textContent = `Race · Step ${k}/${maxSteps}`;

  if (raceFinished) {
    const verdict = element('race-verdict');
    verdict.hidden = false;
    let headline = 'Photo Finish — Exact Tie on Steps & Width!';
    if (outcome.winner === 'fib') {
      headline = outcome.reason === 'steps'
        ? `Prof. Gemino (Fibonacci) Wins in ${fibTotal} Steps!`
        : `Prof. Gemino (Fibonacci) Wins on Tighter Final Bracket!`;
    } else if (outcome.winner === 'gss') {
      headline = outcome.reason === 'steps'
        ? `Prof. Ferrariz (Golden Section) Wins in ${gssTotal} Steps!`
        : `Prof. Ferrariz (Golden Section) Wins on Tighter Final Bracket!`;
    }

    const badge = element('race-predict-badge');
    if (badge) {
      badge.classList.remove('is-correct', 'is-missed');
      if (raceState.pick) {
        badge.hidden = false;
        if (raceState.pick === outcome.winner) {
          badge.textContent = '✓ Prediction Correct!';
          badge.classList.add('is-correct');
        } else {
          const winnerName = outcome.winner === 'tie' ? 'a Tie' : getRacePickLabel(outcome.winner);
          badge.textContent = `× Prediction Missed — ${winnerName} took it!`;
          badge.classList.add('is-missed');
        }
      } else {
        badge.hidden = true;
      }
    }

    const fibFin = fibRun.result.finalInterval;
    const fibMid = (fibFin.a + fibFin.b) / 2;
    const fibF = fibRun.evaluate(fibMid);
    const gssMid = gssRun.result.approxOptimum;
    const gssF = gssRun.result.approxValue;
    element('race-verdict-title').textContent = headline;
    element('race-verdict-detail').textContent =
      `Fibonacci: ${fibTotal} steps (${fibTotal + 1} evals, w = ${format(fibW, 5)}, x* ≈ ${format(fibMid, 5)}, f(x*) = ${Number.isFinite(fibF) ? format(fibF, 5) : '—'})  vs.  Golden Section: ${gssTotal} steps (${gssTotal + 1} evals, w = ${format(gssW, 5)}, x* ≈ ${format(gssMid, 5)}, f(x*) = ${Number.isFinite(gssF) ? format(gssF, 5) : '—'}).`;
  } else {
    element('race-verdict').hidden = true;
  }
}

function startRaceFromForm(autoPlay = true) {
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
    element('race-fib-sub').textContent = autoPlay
      ? `Planned N = ${fibRun.result.plan.count} (F${toSubscript(fibRun.result.plan.count + 1)} = ${fibRun.result.plan.fib[fibRun.result.plan.count + 1]})`
      : 'Ready at [a₀, b₀] — place your bet & hit Play!';
    element('race-gss-sub').textContent = autoPlay
      ? `p ≈ 0.382 · ${gssRun.result.steps.length} shrinks to reach ε`
      : 'Ready at [a₀, b₀] — constant ratio p ≈ 0.382';
    renderRaceFrame();
    if (autoPlay) {
      toggleRacePlay();
    }
  } catch (err) {
    errEl.textContent = err instanceof Error ? err.message : 'Check your race inputs.';
    errEl.hidden = false;
    racePlaySfx('wrong');
  }
}

function stepRaceOnce() {
  if (!raceState.fibRun || raceState.step >= raceState.maxSteps) {
    stopRacePlayback();
    return;
  }
  raceState.step++;
  racePlaySfx('tick', raceState.step);
  renderRaceFrame();
  if (raceState.step >= raceState.maxSteps) {
    stopRacePlayback();
    racePlaySfx('victory');
  }
}

function stepRacePrev() {
  stopRacePlayback();
  if (!raceState.fibRun || raceState.step <= 0) return;
  raceState.step--;
  racePlaySfx('blip');
  renderRaceFrame();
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
  raceState.timer = setInterval(stepRaceOnce, getRaceIntervalMs());
}

function rollRandomRace() {
  let candidate = null;
  if (typeof generateRandomGameMission === 'function') {
    for (let i = 0; i < 6; i++) {
      const generated = generateRandomGameMission('fib', 'medium', 'min');
      if (generated && generated.draft && generated.draft.expression) {
        const d = generated.draft;
        if (d.expression !== raceState.lastRandomExpr || i === 5) {
          candidate = {
            fx: d.expression,
            a: String(d.a),
            b: String(d.b),
            tol: String(d.tolerance),
            eps1: String(d.perturbation || '0.05'),
          };
          break;
        }
      }
    }
  }
  if (!candidate) {
    const pool = RACE_FALLBACK_RANDOMS.filter(item => item.fx !== raceState.lastRandomExpr);
    candidate = pool[Math.floor(Math.random() * pool.length)] || RACE_FALLBACK_RANDOMS[0];
  }
  raceState.lastRandomExpr = candidate.fx;
  element('race-fx').value = candidate.fx;
  element('race-a').value = candidate.a;
  element('race-b').value = candidate.b;
  element('race-tol').value = candidate.tol;
  element('race-eps1').value = candidate.eps1;
  raceState.pick = null;
  syncRacePredictUi();
  racePlaySfx('blip');
  startRaceFromForm(false);
}

function clearRaceSetup() {
  stopRacePlayback();
  for (const id of ['race-fx', 'race-a', 'race-b', 'race-tol', 'race-eps1']) {
    const inp = element(id);
    if (inp) inp.value = '';
  }
  element('race-error').hidden = true;
  raceState.pick = null;
  raceState.fibRun = null;
  raceState.gssRun = null;
  raceState.step = 0;
  raceState.maxSteps = 0;
  syncRacePredictUi();
  renderRaceFrame();
}

function openRaceView() {
  renderRacePresets();
  syncRacePredictUi();
  syncRaceSfxButton();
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
    startRaceFromForm(Boolean(raceState.pick));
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
    raceState.pick = null;
    syncRacePredictUi();
    startRaceFromForm(false);
  };
}
if (element('race-random-btn')) {
  element('race-random-btn').onclick = rollRandomRace;
}
if (element('race-predict-bar')) {
  element('race-predict-bar').onclick = event => {
    const btn = event.target.closest('button[data-race-pick]');
    if (!btn) return;
    const pick = btn.dataset.racePick;
    raceState.pick = raceState.pick === pick ? null : pick;
    racePlaySfx('blip');
    syncRacePredictUi();
    renderRaceFrame();
  };
}
if (element('race-speed')) {
  element('race-speed').addEventListener('change', event => {
    const val = Number(event.target.value);
    raceState.speed = RACE_SPEED_MS[val] ? val : 1;
    if (raceState.playing) {
      clearInterval(raceState.timer);
      raceState.timer = setInterval(stepRaceOnce, getRaceIntervalMs());
    }
  });
}
if (element('race-sfx-btn')) {
  element('race-sfx-btn').onclick = () => {
    raceState.sfxEnabled = !raceState.sfxEnabled;
    syncRaceSfxButton();
    if (raceState.sfxEnabled) racePlaySfx('blip');
  };
}
if (element('race-play-btn')) {
  element('race-play-btn').onclick = () => {
    if (!raceState.pick) return;
    const fx = element('race-fx')?.value.trim();
    const curExpr = raceState.fibRun?.expression;
    if (!raceState.fibRun || (fx && fx !== curExpr)) {
      startRaceFromForm(true);
    } else {
      toggleRacePlay();
    }
  };
}
if (element('race-prev-btn')) element('race-prev-btn').onclick = stepRacePrev;
if (element('race-step-btn')) element('race-step-btn').onclick = () => { stopRacePlayback(); stepRaceOnce(); };
if (element('race-reset-btn')) element('race-reset-btn').onclick = () => { stopRacePlayback(); raceState.step = 0; renderRaceFrame(); };
if (element('race-replay-btn')) element('race-replay-btn').onclick = () => { stopRacePlayback(); raceState.step = 0; renderRaceFrame(); toggleRacePlay(); };
if (element('race-clear-btn')) element('race-clear-btn').onclick = clearRaceSetup;
