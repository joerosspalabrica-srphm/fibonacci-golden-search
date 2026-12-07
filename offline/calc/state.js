const element = id => document.getElementById(id);
const form = element('setup');
function isInstantMode() {
  const modeEl = element('mode');
  return Boolean(modeEl && modeEl.value === 'instant');
}

const BLANK_FIB_DRAFT = {
  expression: '',
  a: '',
  b: '',
  tolerance: '',
  perturbation: '',
};

const BLANK_GSS_DRAFT = {
  expression: '',
  a: '',
  b: '',
  tolerance: '',
  goal: 'min',
};

const GSS_DEFAULT_DRAFT = {
  expression: '3x^2 - 6x + 5',
  a: '0.5',
  b: '2',
  tolerance: '0.1',
  goal: 'min',
};

let activeMethod = 'fib'; // 'fib' | 'gss'
let gssGoal = 'min';      // 'min' | 'max'
const methodState = {
  fib: {
    draft: { ...BLANK_FIB_DRAFT },
    run: null,
    step: 0,
    elapsed: 0,
    follow: true,
  },
  gss: {
    draft: { ...BLANK_GSS_DRAFT },
    run: null,
    step: 0,
    elapsed: 0,
    follow: true,
  },
};

function toSubscript(n) {
  const digits = '₀₁₂₃₄₅₆₇₈₉';
  return String(n).replace(/[0-9]/g, ch => digits[Number(ch)]);
}

function parseGssNumber(text, label) {
  const trimmed = String(text ?? '').trim();
  if (!trimmed) throw new Error(`Enter a numeric value for ${label}.`);
  const normalized = trimmed.replaceAll('−', '-').replace(',', '.');
  if (/^[+-]?0[xbo]/i.test(normalized)) {
    throw new Error(`${label} must be a decimal number, not hex, binary, or octal.`);
  }
  if (/^[+-]?\d+\/\d+$/.test(normalized)) {
    const [num, den] = normalized.split('/').map(Number);
    if (!den) throw new Error(`${label} cannot divide by zero.`);
    return num / den;
  }
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)) {
    throw new Error(`${label} must be a finite decimal number.`);
  }
  const value = Number(normalized);
  if (!Number.isFinite(value)) throw new Error(`${label} must be a finite number.`);
  return value;
}

function runGssSearch(draft) {
  const expression = String(draft.expression ?? '').trim();
  const { evaluate } = compileObjective(expression);
  const input = {
    a: parseGssNumber(draft.a, 'lower bound a₀'),
    b: parseGssNumber(draft.b, 'upper bound b₀'),
    tolerance: parseGssNumber(draft.tolerance, 'tolerance ε'),
    goal: draft.goal === 'max' ? 'max' : 'min',
  };
  const result = goldenSectionSearch(input, evaluate);
  return { expression, evaluate, result };
}

let run;
let step = 0;
let elapsed = 0;
let playing = false;
let playOnce = false;
let follow = true;
let rafId = 0;
let reducedTimer = 0;
let camRafId = 0;
let lastNow = 0;
let holdUntil = 0;
let camera = null;
let lastModeScale = 1;
let lastCueKey = '';
let enteredRow = 0;
let ui = null;
let currentView = null;
const yCache = new Map();

function currentModeScale() {
  return element('mode').value === 'quick' ? quickScale : 1;
}

function getTimeline(stepIndex = step) {
  const count = run ? run.result.steps.length : 0;
  return buildStepTimeline(stepIndex || 1, count, currentModeScale());
}

function currentSpeed() {
  return Number(element('speed').value) || 1;
}

function lerp(from, to, progress) {
  return from + (to - from) * progress;
}

function updatePlayButton() {
  const btn = element('play');
  const count = run ? run.result.steps.length : 0;
  const tl = getTimeline();
  if (playing) btn.textContent = 'Pause';
  else if (count > 0 && step === count && elapsed >= tl.total) btn.textContent = 'Replay';
  else btn.textContent = 'Play';
}

function updateControls() {
  const count = run ? run.result.steps.length : 0;
  element('previous').disabled = step <= 0;
  element('next').disabled = step >= count;
  element('reset').disabled = step === 0 && elapsed === 0 && !playing;
  element('play').disabled = !count;
  element('zoom').setAttribute('aria-pressed', String(follow));
  element('zoom-reset').disabled = !follow;
  updatePlayButton();
}

function stopPlayback() {
  cancelAnimationFrame(rafId);
  clearTimeout(reducedTimer);
  rafId = 0;
  reducedTimer = 0;
  playing = false;
  playOnce = false;
  holdUntil = 0;
  updateControls();
}

function clearFibHot() {
  for (const li of element('sequence').children) li.classList.remove('fib-hot');
}

function followDomain(bounds) {
  const full = run.result.input;
  const span = bounds.b - bounds.a;
  const pad = span * 0.12;
  return {
    a: Math.max(full.a, bounds.a - pad),
    b: Math.min(full.b, bounds.b + pad),
  };
}

let minimapDom = null;
const minimapLast = { a: '', b: '', vL: '', vW: '', bL: '', bW: '', zoom: '', isZoomed: null };

function updateMinimap(view, keepA, keepB) {
  if (!run) return;
  const full = run.result.input;
  const fullW = full.b - full.a;
  if (!minimapDom) {
    minimapDom = {
      a: element('minimap-a'),
      b: element('minimap-b'),
      view: element('minimap-view'),
      bracket: element('minimap-bracket'),
      zoom: element('minimap-zoom'),
    };
  }
  const { a: mapA, b: mapB, view: mapView, bracket: mapBracket, zoom: mapZoom } = minimapDom;
  if (!mapView || !mapBracket || !mapZoom || !(fullW > 0)) return;

  const aText = format(full.a, 3);
  if (mapA && minimapLast.a !== aText) { mapA.textContent = aText; minimapLast.a = aText; }
  const bText = format(full.b, 3);
  if (mapB && minimapLast.b !== bText) { mapB.textContent = bText; minimapLast.b = bText; }

  const vL = clamp01((view.a - full.a) / fullW) * 100;
  const vR = clamp01((view.b - full.a) / fullW) * 100;
  const vLStr = vL.toFixed(2) + '%';
  const vWStr = Math.max(2, vR - vL).toFixed(2) + '%';
  if (minimapLast.vL !== vLStr) { mapView.style.left = vLStr; minimapLast.vL = vLStr; }
  if (minimapLast.vW !== vWStr) { mapView.style.width = vWStr; minimapLast.vW = vWStr; }

  const bL = clamp01((keepA - full.a) / fullW) * 100;
  const bR = clamp01((keepB - full.a) / fullW) * 100;
  const bLStr = bL.toFixed(2) + '%';
  const bWStr = Math.max(1.5, bR - bL).toFixed(2) + '%';
  if (minimapLast.bL !== bLStr) { mapBracket.style.left = bLStr; minimapLast.bL = bLStr; }
  if (minimapLast.bW !== bWStr) { mapBracket.style.width = bWStr; minimapLast.bW = bWStr; }

  const zoomRatio = fullW / Math.max(1e-12, view.b - view.a);
  const zoomText = zoomRatio >= 10 ? `${zoomRatio.toFixed(0)}×` : `${zoomRatio.toFixed(1)}×`;
  if (minimapLast.zoom !== zoomText) { mapZoom.textContent = zoomText; minimapLast.zoom = zoomText; }
  const isZoomed = zoomRatio > 1.05;
  if (minimapLast.isZoomed !== isZoomed) { mapZoom.classList.toggle('is-zoomed', isZoomed); minimapLast.isZoomed = isZoomed; }
}

function yRange(domain) {
  const key = domain.a.toPrecision(12) + ',' + domain.b.toPrecision(12);
  const cached = yCache.get(key);
  if (cached) return cached;
  const width = domain.b - domain.a;
  const samples = Array.from({ length: 241 }, (_, i) => {
    const x = i === 240 ? domain.b : domain.a + width * (i / 240);
    try {
      const y = run.evaluate(x);
      return Number.isFinite(y) ? y : undefined;
    } catch {
      return undefined;
    }
  });
  const values = samples.filter(v => v !== undefined);
  if (!values.length) {
    const fallback = { yMin: -1, yMax: 1, lower: -1, upper: 1, yScale: 1 };
    yCache.set(key, fallback);
    return fallback;
  }
  const maxAbs = Math.max(...values.map(Math.abs));
  const yScale = Number.isFinite(maxAbs) && maxAbs > 0 ? maxAbs : 1;
  const scaled = values.map(v => v / yScale);
  const low = Math.min(...scaled);
  const high = Math.max(...scaled);
  const padding = (high - low) * 0.12 || 0.2;
  const lower = low - padding;
  const upper = high + padding;
  let yMin = lower * yScale;
  let yMax = upper * yScale;
  if (!Number.isFinite(yMin) || !Number.isFinite(yMax) || !Number.isFinite(yMax - yMin) || !(yMax > yMin)) {
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    if (Number.isFinite(rawMin) && Number.isFinite(rawMax) && rawMax > rawMin && Number.isFinite(rawMax - rawMin)) {
      yMin = rawMin;
      yMax = rawMax;
    } else {
      const lim = Number.MAX_VALUE * 0.45;
      const cMin = Math.max(-lim, rawMin);
      const cMax = Math.min(lim, rawMax);
      if (Number.isFinite(cMin) && Number.isFinite(cMax) && cMax > cMin && Number.isFinite(cMax - cMin)) {
        yMin = cMin;
        yMax = cMax;
      } else {
        yMin = -1;
        yMax = 1;
      }
    }
  }
  const result = { yMin, yMax, lower, upper, yScale };
  yCache.set(key, result);
  return result;
}

function targetViewAt(stepIndex, el) {
  const full = run.result.input;
  const fullY = yRange(full);
  if (!follow || stepIndex <= 0) {
    return { a: full.a, b: full.b, yMin: fullY.yMin, yMax: fullY.yMax };
  }
  const cur = run.result.steps[stepIndex - 1];
  const startDom = stepIndex === 1 ? { a: full.a, b: full.b } : followDomain(cur.before);
  const endDom = followDomain(cur.after);
  const startY = yRange(startDom);
  const endY = yRange(endDom);
  const pCam = beatProgress(getTimeline(stepIndex), el, 'camera');
  // Silky GSAP/Manim-style quartic camera zoom — stays calmly zoomed on the final bracket (Full view button available anytime)
  const t = easeInOutQuart(pCam);
  return {
    a: lerp(startDom.a, endDom.a, t),
    b: lerp(startDom.b, endDom.b, t),
    yMin: lerp(startY.yMin, endY.yMin, t),
    yMax: lerp(startY.yMax, endY.yMax, t),
  };
}

function viewAt(stepIndex, el) {
  const target = targetViewAt(stepIndex, el);
  if (!camera) return target;
  const t = easeInOutCubic(clamp01((performance.now() - camera.start) / camera.duration));
  if (t >= 1) {
    camera = null;
    return target;
  }
  return {
    a: lerp(camera.from.a, target.a, t),
    b: lerp(camera.from.b, target.b, t),
    yMin: lerp(camera.from.yMin, target.yMin, t),
    yMax: lerp(camera.from.yMax, target.yMax, t),
  };
}

function cancelCameraTransition() {
  cancelAnimationFrame(camRafId);
  camRafId = 0;
  camera = null;
}

function startCameraTransition() {
  cancelCameraTransition();
  if (isInstantMode() || !currentView) {
    camera = null;
    paintAt(step, elapsed);
    return;
  }
  camera = { from: { ...currentView }, start: performance.now(), duration: 550 };
  if (playing) return;
  const pump = () => {
    paintAt(step, elapsed);
    if (camera) camRafId = requestAnimationFrame(pump);
    else camRafId = 0;
  };
  camRafId = requestAnimationFrame(pump);
}


function niceTicks(min, max, targetCount) {
  const span = max - min;
  if (!(span > 0) || !Number.isFinite(span)) return [];
  const rawStep = span / Math.max(2, targetCount);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  const niceStep = (norm >= 7.5 ? 10 : norm >= 3.5 ? 5 : norm >= 1.5 ? 2 : 1) * mag;
  const start = Math.ceil((min - 1e-12 * span) / niceStep);
  const stop = Math.floor((max + 1e-12 * span) / niceStep);
  const ticks = [];
  for (let i = start; i <= stop && ticks.length < 18; i++) {
    const val = i * niceStep;
    ticks.push(Math.abs(val) < 1e-12 * niceStep ? 0 : val);
  }
  return ticks;
}

