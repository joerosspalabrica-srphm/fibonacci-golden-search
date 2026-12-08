// True deceptive 2-valley curve on [0, 2]: deeper global min (-1.25) at x = 0.28 gets discarded because f(α) > f(β)!
const NON_UNIMODAL_EXPR = '-1.25*exp(-((x - 0.28)/0.16)^2) - 0.55*exp(-((x - 1.32)/0.34)^2)';
const NON_UNIMODAL_MAX_EXPR = '1.25*exp(-((x - 0.28)/0.16)^2) + 0.55*exp(-((x - 1.32)/0.34)^2)';
const NON_UNIMODAL_FN = compileObjective(NON_UNIMODAL_EXPR).evaluate;
const NON_UNIMODAL_MAX_FN = compileObjective(NON_UNIMODAL_MAX_EXPR).evaluate;

const LEARN_PLOT_METRICS_CACHE = [];
const LEARN_PLOT_METRICS_LIMIT = 8;

function safeLearnEval(fn, x, fallback = 0) {
  try {
    const y = fn(x);
    return Number.isFinite(y) ? y : fallback;
  } catch {
    return fallback;
  }
}

function learnFractionHtml(num, den, slashNum = false, slashDen = false) {
  return `<span class="math-frac"><span class="frac-num${slashNum ? ' is-slashed' : ''}">${num}</span><span class="frac-den${slashDen ? ' is-slashed' : ''}">${den}</span></span>`;
}

function learnCurveSegment(evalFn, xFrom, xTo, toX, toY, top, bottom) {
  let d = '';
  let pen = false;
  for (let i = 0; i <= 28; i++) {
    const x = lerp(xFrom, xTo, i / 28);
    const y = safeLearnEval(evalFn, x, NaN);
    if (!Number.isFinite(y)) { pen = false; continue; }
    const px = toX(x).toFixed(2);
    const py = Math.max(top - 16, Math.min(bottom + 16, toY(y))).toFixed(2);
    d += `${pen ? 'L' : 'M'}${px} ${py} `;
    pen = true;
  }
  return d;
}

function learnPlotMetrics(evalFn, a, b) {
  for (let i = LEARN_PLOT_METRICS_CACHE.length - 1; i >= 0; i--) {
    const entry = LEARN_PLOT_METRICS_CACHE[i];
    if (entry.evalFn === evalFn && entry.a === a && entry.b === b) {
      return entry.metrics;
    }
  }

  const span = Math.max(1e-6, b - a);
  const pad = span * 0.16;
  const viewA = a - pad;
  const viewB = b + pad;
  const w = 640;
  const h = 296;
  const left = 54;
  const right = 608;
  const top = 22;
  const bottom = 248;
  const plotW = right - left;
  const plotH = bottom - top;

  const samples = [];
  let yMinRaw = Infinity;
  let yMaxRaw = -Infinity;
  for (let i = 0; i <= 200; i++) {
    const x = viewA + ((viewB - viewA) * i) / 200;
    const y = safeLearnEval(evalFn, x, NaN);
    if (Number.isFinite(y)) {
      samples.push({ x, y });
      if (y < yMinRaw) yMinRaw = y;
      if (y > yMaxRaw) yMaxRaw = y;
    } else {
      samples.push(null);
    }
  }
  if (!Number.isFinite(yMinRaw) || !Number.isFinite(yMaxRaw)) {
    yMinRaw = -1;
    yMaxRaw = 1;
  }
  const ySpanRaw = Math.max(1e-6, yMaxRaw - yMinRaw);
  const yMin = yMinRaw - ySpanRaw * 0.16;
  const yMax = yMaxRaw + ySpanRaw * 0.16;
  const toX = x => left + ((x - viewA) / (viewB - viewA)) * plotW;
  const toY = y => bottom - ((y - yMin) / (yMax - yMin)) * plotH;

  let curvePath = '';
  let pen = false;
  for (const pt of samples) {
    if (!pt) { pen = false; continue; }
    curvePath += `${pen ? 'L' : 'M'}${toX(pt.x).toFixed(2)} ${toY(pt.y).toFixed(2)} `;
    pen = true;
  }

  // D3-style nice ticks along y-axis and subtle gridlines
  const yTicks = typeof niceTicks === 'function' ? niceTicks(yMin, yMax, 4) : [];
  const xTicks = typeof niceTicks === 'function' ? niceTicks(viewA, viewB, 5) : [];
  const gridParts = [];
  for (const yv of yTicks) {
    const ly = toY(yv);
    if (ly < top + 6 || ly > bottom - 6) continue;
    gridParts.push(`<line class="learn-grid-line" x1="${left}" x2="${right}" y1="${ly.toFixed(1)}" y2="${ly.toFixed(1)}"/><text class="learn-tick-text" x="${left - 6}" y="${(ly + 3.5).toFixed(1)}" text-anchor="end">${format(yv, 3)}</text>`);
  }
  for (const xv of xTicks) {
    const lx = toX(xv);
    if (lx < left + 12 || lx > right - 12) continue;
    gridParts.push(`<line class="learn-grid-line" x1="${lx.toFixed(1)}" x2="${lx.toFixed(1)}" y1="${top}" y2="${bottom}" opacity="0.55"/>`);
  }
  const gridMarkup = gridParts.join('');

  const metrics = { w, h, left, right, top, bottom, plotW, plotH, viewA, viewB, toX, toY, curvePath, gridMarkup };
  LEARN_PLOT_METRICS_CACHE.push({ evalFn, a, b, metrics });
  if (LEARN_PLOT_METRICS_CACHE.length > LEARN_PLOT_METRICS_LIMIT) {
    LEARN_PLOT_METRICS_CACHE.shift();
  }
  return metrics;
}

function learnSvgChrome(metrics) {
  const { left, right, top, bottom, plotW, plotH, gridMarkup } = metrics;
  const defs = `<defs>
    <pattern id="learn-grid" width="14" height="14" patternUnits="userSpaceOnUse"><path class="plot-microgrid" d="M14 0H0V14"/></pattern>
    <pattern id="learn-discard-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path class="discard-hatch" d="M0 0V7"/></pattern>
    <clipPath id="learn-clip"><rect x="${left}" y="${top}" width="${plotW}" height="${plotH}"/></clipPath>
    <marker id="learn-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1 1 L9 5 L1 9 Z" class="learn-arrow-head"/>
    </marker>
  </defs>`;
  const baseBg = `<rect class="plot-bg" x="${left}" y="${top}" width="${plotW}" height="${plotH}"/>
    <rect x="${left}" y="${top}" width="${plotW}" height="${plotH}" fill="url(#learn-grid)"/>
    ${gridMarkup}`;
  const axes = `<path class="chart-axis" d="M${left} ${top}V${bottom}H${right}"/>
    <text class="axis-name" x="${left}" y="${top - 7}">f(x)</text>
    <text class="axis-name" x="${right}" y="${bottom + 18}" text-anchor="end">x</text>`;
  return { defs, baseBg, axes };
}

function decollideLearnYPills(yA, yB, minSep = 18) {
  let pyA = yA;
  let pyB = yB;
  if (Math.abs(pyA - pyB) < minSep) {
    const mid = (pyA + pyB) / 2;
    const half = minSep / 2 + 0.5;
    if (pyA <= pyB) { pyA = mid - half; pyB = mid + half; }
    else { pyA = mid + half; pyB = mid - half; }
  }
  return [pyA, pyB];
}

function learnYPillMarkup(key, py, val, op, left, top, bottom, digits = 3) {
  const lbl = format(val, digits);
  const pw = Math.max(digits >= 3 ? 40 : 38, lbl.length * 6.5 + 10);
  const cy = Math.max(top + 9, Math.min(bottom - 9, py));
  return `<g transform="translate(${left - 5} ${cy})" opacity="${op}">
    <rect class="y-pill-bg ${key}" x="${-pw}" y="-8" width="${pw}" height="16" rx="3"/>
    <text class="learn-ypill-text" x="-5" y="3.5" text-anchor="end">${lbl}</text>
  </g>`;
}

function captureLearnFocus(container) {
  return Boolean(container && document.activeElement && container.contains(document.activeElement));
}

function restoreLearnFocus(container, selector, shouldFocus = true) {
  if (!shouldFocus || !container || !selector) return;
  const target = container.querySelector(selector);
  if (target && typeof target.focus === 'function') {
    target.focus({ preventScroll: true });
  }
}

async function copyTextWithButtonFeedback(btn, text, statusEl) {
  if (!btn) return;
  const origLabel = btn.dataset.origLabel || btn.textContent.trim();
  btn.dataset.origLabel = origLabel;
  clearTimeout(btn._copyTimer);
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    ok = false;
  }
  btn.textContent = ok ? '✓ Copied to clipboard' : 'Copy unavailable';
  if (statusEl) {
    statusEl.textContent = '';
    statusEl.textContent = ok ? 'Formulas copied to clipboard.' : 'Clipboard copy unavailable.';
  }
  btn._copyTimer = setTimeout(() => {
    if (btn.isConnected) btn.textContent = origLabel;
  }, 1800);
}

function learnIntervalRange(a, b, defMin, defMax) {
  const span = Math.max(b - a, 1e-6);
  const pad = Math.max(1, span * 0.25);
  const min = Math.min(defMin, Math.floor(a - pad));
  const max = Math.max(defMax, Math.ceil(b + pad));
  let step = 0.1;
  if (span < 0.5) step = Math.max(1e-6, Number((span / 50).toPrecision(1)));
  else if (max - min > 40) step = Number(((max - min) / 200).toPrecision(1));
  return { min, max, step };
}

function learnRangeBounds(val, defMin, defMax, defStep, floorMin = -Infinity, ceilMax = Infinity) {
  const min = Math.max(floorMin, Math.min(defMin, val));
  const max = Math.min(ceilMax, Math.max(defMax, val));
  let step = defStep;
  if (val > 0 && val < defStep) {
    step = Math.max(1e-6, Number((val / 10).toPrecision(1)));
  } else if (max - min > 0 && (max - min) / step > 400) {
    step = Number(((max - min) / 200).toPrecision(1));
  }
  return { min, max, step };
}

function learnSpeedScale() {
  const v = Number(element('learn-speed')?.value);
  return Number.isFinite(v) && v > 0 ? v : 1;
}

function lcbCoachHtml(method, text = '') {
  const avatar = typeof renderGameCharacterSvg === 'function'
    ? renderGameCharacterSvg(method, 'thinking')
    : '';
  const name = typeof getGameHostInfo === 'function'
    ? getGameHostInfo(method).name
    : (method === 'gss' ? 'Prof. Ferrariz' : 'Prof. Gemino');
  return `<div class="lcb-coach" role="note" aria-label="${name} coaching tip">
    <div class="lcb-coach-avatar" aria-hidden="true">${avatar}</div>
    <div class="lcb-coach-body">
      <span class="lcb-coach-name">${name}</span>
      <div class="lcb-coach-text" id="lcb-coach-text">${text}</div>
    </div>
  </div>`;
}

function lcbPillsHtml(labels) {
  if (!Array.isArray(labels) || !labels.length) return '';
  return `<div class="lcb-pills" role="group" aria-label="Jump to calculation sub-step">${labels.map((label, idx) =>
    `<button type="button" class="lcb-pill" data-lcb-jump="${idx}" aria-pressed="false">${label}</button>`
  ).join('')}</div>`;
}

function lcbSeekProgressForStep(board, jumpIdx) {
  if (!board) return 1;
  const stepEl = board.querySelector(`.lcb-step[data-lcb-jump="${jumpIdx}"]`);
  if (!stepEl) return 1;
  if (stepEl.dataset.lcbSeek !== undefined) {
    return clamp01(Number(stepEl.dataset.lcbSeek));
  }
  const tHot = Number(stepEl.dataset.lcbHot);
  return Number.isFinite(tHot) && tHot < 1 ? clamp01(tHot - 0.005) : 1;
}

function lcbNum(target, startP, endP, digits = 4, from = 0) {
  if (!Number.isFinite(target)) return '<strong>—</strong>';
  return `<strong class="lcb-num" data-lcb-roll="${target}" data-lcb-from="${from}" data-lcb-start="${startP}" data-lcb-end="${endP}" data-lcb-digits="${digits}">${format(from, digits)}</strong>`;
}

function updateLcbLiveMotion(board, p, coachLines = null) {
  if (!board) return;
  const instant = isInstantMode();
  for (const el of board.querySelectorAll('.lcb-num[data-lcb-roll]')) {
    const target = Number(el.dataset.lcbRoll);
    const from = Number(el.dataset.lcbFrom || 0);
    const t0 = Number(el.dataset.lcbStart || 0);
    const t1 = Number(el.dataset.lcbEnd || 1);
    const digits = Number(el.dataset.lcbDigits || 4);
    if (instant || p >= t1) {
      el.textContent = format(target, digits);
      el.classList.remove('is-solving');
      el.classList.add('is-solved');
    } else if (p <= t0) {
      el.textContent = format(from, digits);
      el.classList.remove('is-solving', 'is-solved');
    } else {
      const frac = easeOutCubic(clamp01((p - t0) / Math.max(0.01, t1 - t0)));
      const cur = from + (target - from) * frac;
      el.textContent = format(cur, digits);
      el.classList.add('is-solving');
      el.classList.remove('is-solved');
    }
  }
  for (const part of board.querySelectorAll('.lcb-part[data-part-at]')) {
    const tAt = Number(part.dataset.partAt || 0);
    part.classList.toggle('is-shown', instant || p >= tAt);
  }
  const chips = Array.from(board.querySelectorAll('.lcb-fib-chip[data-chip-at]'));
  for (let i = 0; i < chips.length; i++) {
    const chip = chips[i];
    const tAt = Number(chip.dataset.chipAt || 0);
    const nextAt = i + 1 < chips.length ? Number(chips[i + 1].dataset.chipAt || 1) : tAt + 0.08;
    const isTarget = chip.dataset.chipTarget === '1';
    const shown = instant || p >= tAt;
    chip.classList.toggle('is-shown', shown);
    chip.classList.toggle('is-computing', !instant && shown && p < nextAt && !isTarget);
    chip.classList.toggle('is-locked', shown && isTarget);
  }

  const steps = Array.from(board.querySelectorAll('.lcb-step[data-lcb-on]'));
  const pills = Array.from(board.querySelectorAll('.lcb-pill[data-lcb-jump]'));
  let activeIdx = 0;
  if (steps.length) {
    if (instant || p >= 0.999) {
      activeIdx = steps.length - 1;
    } else {
      let hotIdx = -1;
      let lastOnIdx = 0;
      for (let i = 0; i < steps.length; i++) {
        const tOn = Number(steps[i].dataset.lcbOn || 0);
        const tHot = Number(steps[i].dataset.lcbHot || 2);
        if (p >= tOn) lastOnIdx = i;
        if (p >= tOn && p < tHot) hotIdx = i;
      }
      activeIdx = hotIdx >= 0 ? hotIdx : lastOnIdx;
    }
  }
  for (const pill of pills) {
    const idx = Number(pill.dataset.lcbJump);
    const isActive = idx === activeIdx;
    pill.classList.toggle('is-active', isActive);
    pill.classList.toggle('is-done', idx < activeIdx);
    pill.setAttribute('aria-pressed', String(isActive));
  }
  if (Array.isArray(coachLines) && coachLines.length) {
    const coachEl = board.querySelector('#lcb-coach-text');
    if (coachEl) {
      const line = coachLines[Math.min(activeIdx, coachLines.length - 1)] || coachLines[0] || '';
      if (coachEl.dataset.lastLine !== line) {
        coachEl.dataset.lastLine = line;
        coachEl.innerHTML = line;
      }
    }
  }
}

