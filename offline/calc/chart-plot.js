function svgEl(parent, selector) {
  return parent.querySelector(selector);
}

function buildChart() {
  const chart = element('chart');
  const frame = element('chart-frame');
  if (!frame.clientWidth || !frame.clientHeight) {
    ui = null;
    return;
  }
  const w = Math.max(235, frame.clientWidth);
  const h = Math.max(140, frame.clientHeight);
  if (ui && ui.w === w && ui.h === h) return;
  const left = w < 380 ? 58 : 74;
  const right = w - 23;
  const top = 28;
  const bottom = h - 43;
  const plotW = Math.max(1, right - left);
  const plotH = Math.max(1, bottom - top);

  chart.setAttribute('viewBox', `0 0 ${w} ${h}`);
  chart.innerHTML = `<defs>
      <pattern id="plot-grid" width="12" height="12" patternUnits="userSpaceOnUse"><path class="plot-microgrid" d="M12 0H0V12"/></pattern>
      <pattern id="discard-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path class="discard-hatch" d="M0 0V7"/></pattern>
      <clipPath id="plot-clip"><rect x="${left}" y="${top}" width="${plotW}" height="${plotH}"/></clipPath>
      <clipPath id="keep-clip"><rect data-keep-clip x="${left}" y="${top}" width="${plotW}" height="${plotH}"/></clipPath>
    </defs>
    <rect class="plot-bg" x="${left}" y="${top}" width="${plotW}" height="${plotH}"/>
    <rect x="${left}" y="${top}" width="${plotW}" height="${plotH}" fill="url(#plot-grid)"/>
    <g data-grid></g>
    <g data-discard clip-path="url(#plot-clip)" opacity="0">
      <rect class="discard-fill" y="${top}" height="${plotH}"/>
      <rect data-hatch y="${top}" height="${plotH}" fill="url(#discard-hatch)"/>
      <line class="sweep-blade" data-sweep y1="${top}" y2="${bottom}" opacity="0"/>
    </g>
    <rect class="keep-fill" data-keep clip-path="url(#plot-clip)" y="${top}" height="${plotH}"/>
    <rect class="active-outline" data-outline clip-path="url(#plot-clip)" y="${top}" height="${plotH}"/>
    <g class="dimension-group" data-dim clip-path="url(#plot-clip)" opacity="0">
      <line class="bound-tick" data-tick-a y1="${top}" y2="${bottom}"/>
      <line class="bound-tick" data-tick-b y1="${top}" y2="${bottom}"/>
      <text class="bound-label" data-label-a y="${top + 14}"></text>
      <text class="bound-label" data-label-b y="${top + 14}"></text>
      <path class="dim-line" data-dim-line/>
      <text class="dim-label" data-dim-label y="${top + 14}" text-anchor="middle"></text>
    </g>
    <path class="objective-curve-dim" data-curve-dim clip-path="url(#plot-clip)"/>
    <path class="objective-curve" data-curve clip-path="url(#keep-clip)"/>
    <path class="glide-trail alpha" data-glide="alpha" clip-path="url(#plot-clip)" opacity="0"/>
    <path class="glide-trail beta" data-glide="beta" clip-path="url(#plot-clip)" opacity="0"/>
    <g class="ratio-bar-group" data-ratio-bar clip-path="url(#plot-clip)" opacity="0">
      <rect class="rb-left" data-rb-left y="${bottom - 26}" height="18" rx="2"/>
      <rect class="rb-right" data-rb-right y="${bottom - 26}" height="18" rx="2"/>
      <line class="rb-split" data-rb-split y1="${bottom - 30}" y2="${bottom - 4}"/>
      <text class="rb-text" data-rb-tleft y="${bottom - 13}" text-anchor="middle"></text>
      <text class="rb-text muted" data-rb-tright y="${bottom - 13}" text-anchor="middle"></text>
      <text class="rb-pill-text" data-rb-label y="${bottom - 32}" text-anchor="middle"></text>
    </g>
    <g class="eps-split-group" data-eps-split clip-path="url(#plot-clip)" opacity="0">
      <line class="eps-mid" data-eps-mid y1="${bottom - 36}" y2="${bottom}"/>
      <path class="eps-arrows" data-eps-arrows/>
      <circle class="trial-point alpha" data-eps-l cy="${bottom - 14}" r="4"/>
      <circle class="trial-point beta" data-eps-r cy="${bottom - 14}" r="4"/>
      <text class="rb-pill-text" data-eps-label y="${bottom - 32}" text-anchor="middle"></text>
    </g>
    <g class="rulers-group" clip-path="url(#plot-clip)">
      <g class="ruler alpha" data-ruler="alpha" opacity="0">
        <line class="ruler-line" y1="${bottom - 18}" y2="${bottom - 18}"/>
        <path class="ruler-ticks"/>
        <text class="ruler-label" y="${bottom - 24}" text-anchor="middle"></text>
      </g>
      <g class="ruler beta" data-ruler="beta" opacity="0">
        <line class="ruler-line" y1="${bottom - 18}" y2="${bottom - 18}"/>
        <path class="ruler-ticks"/>
        <text class="ruler-label" y="${bottom - 24}" text-anchor="middle"></text>
      </g>
    </g>
    ${['alpha', 'beta'].map(key => `<g data-trial="${key}" opacity="0">
      <line class="guide ${key}" data-guide/>
      <line class="y-guide ${key}" data-y-guide/>
      <g data-marker>
        <circle class="ripple-ring ${key}" data-ripple r="6" opacity="0"/>
        <circle class="glow-ring ${key}" data-glow r="6" opacity="0"/>
        <circle class="glow-ring ${key}" data-glow2 r="6" opacity="0"/>
        <circle class="trial-point ${key}" data-dot r="5.5"><title></title></circle>
        <text class="trial-label ${key}" data-label><tspan data-sym></tspan><tspan class="point-tag" data-tag></tspan></text>
        <text class="trial-label" data-alt-label opacity="0"><tspan data-alt-sym></tspan><tspan class="point-tag reuse-tag" data-alt-tag></tspan></text>
      </g>
    </g>`).join('')}
    <g class="cmp-gap-group" data-cmp-gap opacity="0">
      <path class="cmp-gap-line" data-cmp-line/>
      <text class="cmp-gap-text" data-cmp-text text-anchor="start"></text>
    </g>
    ${['alpha', 'beta'].map(key => `<g class="y-pill ${key}" data-ypill="${key}" opacity="0">
      <rect class="y-pill-bg ${key}" rx="3" ry="3" height="16" y="-8"/>
      <text class="y-pill-text ${key}" y="3.5" text-anchor="end"></text>
    </g>`).join('')}
    <g class="compare-badge" data-badge opacity="0">
      <rect class="badge-bg" rx="3" ry="3" height="24"/>
      <rect class="badge-hold-bar" data-badge-hold y="20.5" height="2.5" rx="1" opacity="0"/>
      <text class="badge-text" text-anchor="middle" y="15"></text>
    </g>
    <g class="final-star" data-star opacity="0">
      <circle class="star-wave" data-star-w1 r="8" opacity="0"/>
      <circle class="star-wave" data-star-w2 r="8" opacity="0"/>
      <circle class="star-wave" data-star-w3 r="8" opacity="0"/>
      <path class="star-shape" d="M0 -10 L2.7 -3.2 L10 -2.6 L4.4 2.2 L6.2 9.4 L0 5.5 L-6.2 9.4 L-4.4 2.2 L-10 -2.6 L-2.7 -3.2 Z"/>
      <text class="star-label" y="-14" text-anchor="middle"></text>
    </g>
    <path class="chart-axis" d="M${left} ${top}V${bottom}H${right}"/>
    <text class="axis-name" x="${right}" y="${h - 5}" text-anchor="end">x</text>
    <text class="axis-name" x="${left}" y="${top - 10}">f(x)</text>`;

  const readTrial = key => {
    const g = svgEl(chart, `[data-trial="${key}"]`);
    return {
      g,
      guide: svgEl(g, '[data-guide]'),
      yGuide: svgEl(g, '[data-y-guide]'),
      marker: svgEl(g, '[data-marker]'),
      ripple: svgEl(g, '[data-ripple]'),
      glow: svgEl(g, '[data-glow]'),
      glow2: svgEl(g, '[data-glow2]'),
      dot: svgEl(g, '[data-dot]'),
      title: svgEl(g, 'title'),
      label: svgEl(g, '[data-label]'),
      labelSym: svgEl(g, '[data-sym]'),
      labelTag: svgEl(g, '[data-tag]'),
      altLabel: svgEl(g, '[data-alt-label]'),
      altLabelSym: svgEl(g, '[data-alt-sym]'),
      altLabelTag: svgEl(g, '[data-alt-tag]'),
    };
  };

  const readYPill = key => {
    const g = svgEl(chart, `[data-ypill="${key}"]`);
    return { g, bg: svgEl(g, '.y-pill-bg'), text: svgEl(g, '.y-pill-text') };
  };

  const readRuler = key => {
    const g = svgEl(chart, `[data-ruler="${key}"]`);
    return {
      g,
      line: svgEl(g, '.ruler-line'),
      ticks: svgEl(g, '.ruler-ticks'),
      label: svgEl(g, '.ruler-label'),
    };
  };

  const dim = svgEl(chart, '[data-dim]');
  const discard = svgEl(chart, '[data-discard]');
  const ratioBar = svgEl(chart, '[data-ratio-bar]');
  const epsSplit = svgEl(chart, '[data-eps-split]');
  const cmpGap = svgEl(chart, '[data-cmp-gap]');
  const badge = svgEl(chart, '[data-badge]');
  const star = svgEl(chart, '[data-star]');

  ui = {
    chart,
    w, h, left, right, top, bottom, plotW, plotH,
    lastGridKey: '',
    yTickLabels: [],
    gridGroup: svgEl(chart, '[data-grid]'),
    curveDim: svgEl(chart, '[data-curve-dim]'),
    curve: svgEl(chart, '[data-curve]'),
    glides: {
      alpha: svgEl(chart, '[data-glide="alpha"]'),
      beta: svgEl(chart, '[data-glide="beta"]'),
    },
    keepClip: svgEl(chart, '[data-keep-clip]'),
    keep: svgEl(chart, '[data-keep]'),
    outline: svgEl(chart, '[data-outline]'),
    discard,
    discardFill: svgEl(discard, '.discard-fill'),
    discardHatch: svgEl(discard, '[data-hatch]'),
    sweep: svgEl(discard, '[data-sweep]'),
    dim,
    tickA: svgEl(dim, '[data-tick-a]'),
    tickB: svgEl(dim, '[data-tick-b]'),
    labelA: svgEl(dim, '[data-label-a]'),
    labelB: svgEl(dim, '[data-label-b]'),
    dimLine: svgEl(dim, '[data-dim-line]'),
    dimLabel: svgEl(dim, '[data-dim-label]'),
    ratioBar,
    rbLeft: svgEl(ratioBar, '[data-rb-left]'),
    rbRight: svgEl(ratioBar, '[data-rb-right]'),
    rbSplit: svgEl(ratioBar, '[data-rb-split]'),
    rbTLeft: svgEl(ratioBar, '[data-rb-tleft]'),
    rbTRight: svgEl(ratioBar, '[data-rb-tright]'),
    rbLabel: svgEl(ratioBar, '[data-rb-label]'),
    epsSplit,
    epsMid: svgEl(epsSplit, '[data-eps-mid]'),
    epsArrows: svgEl(epsSplit, '[data-eps-arrows]'),
    epsL: svgEl(epsSplit, '[data-eps-l]'),
    epsR: svgEl(epsSplit, '[data-eps-r]'),
    epsLabel: svgEl(epsSplit, '[data-eps-label]'),
    cmpGap,
    cmpLine: svgEl(cmpGap, '[data-cmp-line]'),
    cmpText: svgEl(cmpGap, '[data-cmp-text]'),
    rulers: { alpha: readRuler('alpha'), beta: readRuler('beta') },
    trials: { alpha: readTrial('alpha'), beta: readTrial('beta') },
    yPills: { alpha: readYPill('alpha'), beta: readYPill('beta') },
    badge,
    badgeBg: svgEl(badge, '.badge-bg'),
    badgeHold: svgEl(badge, '[data-badge-hold]'),
    badgeText: svgEl(badge, '.badge-text'),
    star,
    starW1: svgEl(star, '[data-star-w1]'),
    starW2: svgEl(star, '[data-star-w2]'),
    starW3: svgEl(star, '[data-star-w3]'),
    starLabel: svgEl(star, '.star-label'),
  };
}

/** D3 / Wilkinson nice-tick generator (1, 2, 5 × 10^n) so axis ticks glide smoothly like Desmos/D3 while zooming. */

function updateCurveAndGrid(view) {
  const key = [view.a, view.b, view.yMin, view.yMax, ui.w, ui.h].join(',');
  if (key === ui.lastGridKey) return;
  ui.lastGridKey = key;

  const { left, right, top, bottom, plotW, plotH } = ui;
  const width = view.b - view.a;
  const ySpan = view.yMax - view.yMin || 1;
  const toX = x => left + ((x - view.a) / width) * plotW;
  const toY = y => bottom - ((y - view.yMin) / ySpan) * plotH;

  let path = '';
  let penDown = false;
  for (let i = 0; i <= 240; i++) {
    const x = i === 240 ? view.b : view.a + width * (i / 240);
    let y;
    try { y = run.evaluate(x); } catch { y = undefined; }
    if (y === undefined || !Number.isFinite(y)) {
      penDown = false;
      continue;
    }
    path += `${penDown ? 'L' : 'M'}${toX(x).toFixed(2)} ${toY(y).toFixed(2)} `;
    penDown = true;
  }
  ui.curveDim.setAttribute('d', path);
  ui.curve.setAttribute('d', path);

  const xTicks = niceTicks(view.a, view.b, ui.w < 390 ? 4 : 6);
  const yTicks = niceTicks(view.yMin, view.yMax, ui.h < 220 ? 4 : 5);
  const parts = [];
  for (const xv of xTicks) {
    const lx = toX(xv);
    const edgeDist = Math.min(lx - left, right - lx);
    const fade = edgeDist >= -1 ? 1 : clamp01((edgeDist + 10) / 9);
    const anchor = lx < left + 12 ? 'start' : lx > right - 12 ? 'end' : 'middle';
    parts.push(`<g opacity="${fade.toFixed(2)}"><path class="grid-line" d="M${lx.toFixed(1)} ${top}V${bottom}"/><text x="${lx.toFixed(1)}" y="${bottom + 20}" text-anchor="${anchor}">${format(xv, 5)}</text></g>`);
  }
  for (const yv of yTicks) {
    const ly = toY(yv);
    const edgeDist = Math.min(ly - top, bottom - ly);
    const fade = edgeDist >= -1 ? 1 : clamp01((edgeDist + 10) / 9);
    parts.push(`<g opacity="${fade.toFixed(2)}"><path class="grid-line" d="M${left} ${ly.toFixed(1)}H${right}"/><text data-ytick-y="${ly.toFixed(1)}" x="${left - 7}" y="${(ly + 4).toFixed(1)}" text-anchor="end">${format(yv, 4)}</text></g>`);
  }
  ui.gridGroup.innerHTML = parts.join('');
  ui.yTickLabels = Array.from(ui.gridGroup.querySelectorAll('text[data-ytick-y]'), node => ({
    node,
    y: Number(node.dataset.ytickY),
    hidden: false,
  }));
}

function syncYTickCollisions(activePillYs) {
  if (!ui || !ui.yTickLabels) return;
  for (const item of ui.yTickLabels) {
    const collide = activePillYs.some(py => Math.abs(item.y - py) < 14);
    if (item.hidden !== collide) {
      item.hidden = collide;
      item.node.setAttribute('opacity', collide ? '0' : '1');
    }
  }
}


function paintDimension(xA, xB, aVal, bVal, pb, placed) {
  const { top, left, right } = ui;
  const visL = Math.max(left, xA);
  const visR = Math.min(right, xB);
  const visSpan = Math.max(0, visR - visL);
  const visCx = (visL + visR) / 2;
  const curL = lerp(visCx, visL, pb);
  const curR = lerp(visCx, visR, pb);
  const lineY = top + 19;
  const labelY = top + 14;
  const visible = pb > 0 && visSpan > 1;
  ui.dim.setAttribute('opacity', visible ? 1 : 0);

  const leftInView = xA >= left - 1 && xA <= right + 1;
  const rightInView = xB >= left - 1 && xB <= right + 1;
  ui.tickA.setAttribute('x1', xA);
  ui.tickA.setAttribute('x2', xA);
  ui.tickA.setAttribute('opacity', leftInView ? pb * 0.65 : 0);
  ui.tickB.setAttribute('x1', xB);
  ui.tickB.setAttribute('x2', xB);
  ui.tickB.setAttribute('opacity', rightInView ? pb * 0.65 : 0);

  let arrow = '';
  if (curR - curL > 18) {
    if (xA >= left - 1) arrow += `M${curL + 5} ${lineY - 3}L${curL} ${lineY}L${curL + 5} ${lineY + 3} `;
    if (xB <= right + 1) arrow += `M${curR - 5} ${lineY - 3}L${curR} ${lineY}L${curR - 5} ${lineY + 3} `;
  }
  ui.dimLine.setAttribute('d', visible ? `${arrow}M${curL} ${lineY}H${curR}` : '');

  const dimText = `b − a = ${format(bVal - aVal)}`;
  const aText = `a=${format(aVal)}`;
  const bText = `b=${format(bVal)}`;
  const dimW = dimText.length * 11 * 0.62;
  const aW = aText.length * 10.5 * 0.62;
  const bW = bText.length * 10.5 * 0.62;

  const showA = visible && xA >= left - 2 && xA <= right - aW - 8;
  const showB = visible && xB <= right + 2 && xB >= left + bW + 8;
  const showDim = visible && visSpan >= dimW + 12;
  const canShowEndsWithDim = visSpan >= dimW + (showA ? aW + 12 : 0) + (showB ? bW + 12 : 0) + 12;
  const finalShowA = showA && (!showDim || canShowEndsWithDim);
  const finalShowB = showB && (!showDim || canShowEndsWithDim);

  const dimMinX = visL + (finalShowA ? aW + 12 : 4) + dimW / 2;
  const dimMaxX = visR - (finalShowB ? bW + 12 : 4) - dimW / 2;
  const dimX = dimMinX <= dimMaxX
    ? Math.max(dimMinX, Math.min(dimMaxX, visCx))
    : Math.max(left + dimW / 2 + 4, Math.min(right - dimW / 2 - 4, visCx));

  ui.dimLabel.textContent = dimText;
  ui.dimLabel.setAttribute('x', dimX);
  ui.dimLabel.setAttribute('y', labelY);
  ui.dimLabel.setAttribute('opacity', showDim ? clamp01(pb * 1.4) : 0);

  const aX = xA + 4;
  const bX = xB - 4;
  ui.labelA.textContent = aText;
  ui.labelA.setAttribute('x', aX);
  ui.labelA.setAttribute('y', labelY);
  ui.labelA.setAttribute('text-anchor', 'start');
  ui.labelA.setAttribute('opacity', finalShowA ? pb : 0);

  ui.labelB.textContent = bText;
  ui.labelB.setAttribute('x', bX);
  ui.labelB.setAttribute('y', labelY);
  ui.labelB.setAttribute('text-anchor', 'end');
  ui.labelB.setAttribute('opacity', finalShowB ? pb : 0);

  if (placed && pb > 0.05) {
    if (showDim) placed.push({ x0: dimX - dimW / 2, y0: labelY - 12, x1: dimX + dimW / 2, y1: lineY + 4 });
    if (finalShowA) placed.push({ x0: aX, y0: labelY - 11, x1: aX + aW, y1: labelY + 3 });
    if (finalShowB) placed.push({ x0: bX - bW, y0: labelY - 11, x1: bX, y1: labelY + 3 });
  }
}

function paintRuler(ruler, xOrigin, xTarget, progress, fadeOut, labelText, labelY) {
  const y = ui.bottom - 18;
  const opacity = progress > 0 ? fadeOut : 0;
  ruler.g.setAttribute('opacity', opacity);
  if (opacity <= 0) return null;
  const xEnd = lerp(xOrigin, xTarget, easeOutCubic(progress));
  ruler.line.setAttribute('x1', xOrigin);
  ruler.line.setAttribute('x2', xEnd);
  ruler.ticks.setAttribute('d', `M${xOrigin} ${y - 5}V${y + 5} M${xEnd} ${y - 5}V${y + 5}`);
  const mid = Math.max(ui.left + 32, Math.min(ui.right - 32, (xOrigin + xEnd) / 2));
  ruler.label.textContent = labelText;
  ruler.label.setAttribute('x', mid);
  ruler.label.setAttribute('y', labelY);
  ruler.label.setAttribute('opacity', clamp01(progress * 2));
  const lw = labelText.length * 10.5 * 0.62;
  return {
    lineBox: { x0: Math.min(xOrigin, xEnd), y0: y - 5, x1: Math.max(xOrigin, xEnd), y1: y + 5 },
    labelBox: { x0: mid - lw / 2, y0: labelY - 11, x1: mid + lw / 2, y1: labelY + 3 },
  };
}

function setTeacherCue(key, text, converged = false) {
  const fullKey = `${key}|${converged ? 1 : 0}`;
  if (fullKey === lastCueKey) return;
  lastCueKey = fullKey;
  const el = element('teacher-cue');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('is-active', key !== '0' && !converged);
  el.classList.toggle('is-converged', converged);
}

function phaseBadgeFor(beat, isFinal) {
  if (isFinal && (beat === 'reuse' || beat === 'camera')) return 'CONVERGED';
  return {
    bracket: 'BRACKET',
    ratio: 'RATIO',
    place: 'SLIDE',
    evaluate: 'HEIGHTS',
    compare: 'COMPARE',
    discard: 'DISCARD',
    reuse: 'REUSE',
    camera: 'ZOOM',
  }[beat] || 'STEP';
}

function setPlotNarration(text, stateClass = '') {
  const el = element('plot-narration');
  if (!el) return;
  if (el.textContent !== text) el.textContent = text;
  el.classList.toggle('is-compare', stateClass === 'compare');
  el.classList.toggle('is-converged', stateClass === 'converged');
}

let summaryDom = null;
const summaryLast = { label: '', val: '', isFinal: null };

function updateSummaryHeader(stepIndex, el, tl) {
  if (!summaryDom) {
    summaryDom = {
      summary: element('summary'),
      label: element('summary-label'),
      val: element('final-bracket'),
    };
  }
  const { summary: summaryEl, label: labelEl, val: valEl } = summaryDom;
  if (!summaryEl || !labelEl || !valEl || !run) return;
  const { result } = run;
  const count = result.steps.length;
  const isExplain = element('mode').value === 'explain';
  const cur = stepIndex > 0 ? result.steps[stepIndex - 1] : undefined;
  const pDisc = cur ? beatProgress(tl, el, 'discard') : 0;
  const pReuse = cur ? beatProgress(tl, el, 'reuse') : 0;
  const isFinalRevealed = !isExplain || count === 0 || (cur?.final && pReuse >= 0.25);

  const nextLabel = isFinalRevealed ? 'Final bracket' : 'Current bracket';
  const nextVal = isFinalRevealed
    ? interval(result.finalInterval)
    : interval(!cur ? result.input : (pDisc >= 0.9 ? cur.after : cur.before));
  if (summaryLast.label !== nextLabel) { labelEl.textContent = nextLabel; summaryLast.label = nextLabel; }
  if (summaryLast.val !== nextVal) { valEl.textContent = nextVal; summaryLast.val = nextVal; }
  if (summaryLast.isFinal !== isFinalRevealed) { summaryEl.classList.toggle('is-final', isFinalRevealed); summaryLast.isFinal = isFinalRevealed; }
}

function paintAt(stepIndex, el) {
  if (!run) {
    ui = null;
    const chart = element('chart');
    const frame = element('chart-frame');
    if (chart && frame && frame.clientWidth && frame.clientHeight) {
      const w = Math.max(235, frame.clientWidth);
      const h = Math.max(140, frame.clientHeight);
      const left = w < 380 ? 36 : 56;
      const right = w - 24;
      const top = 24;
      const bottom = h - 28;
      const plotW = Math.max(1, right - left);
      const plotH = Math.max(1, bottom - top);
      const cx = left + plotW / 2;
      const cy = top + plotH / 2;
      const isGssBlank = activeMethod === 'gss';
      const titleText = isGssBlank ? 'Golden Section Search — Ready for Input' : 'Fibonacci Search — Ready for Input';
      const subText = 'Enter f(x), [a₀, b₀], and ε in Set-up — or click a Quick Preset — then press Calculate.';
      chart.setAttribute('viewBox', `0 0 ${w} ${h}`);
      chart.innerHTML = `<defs>
          <pattern id="plot-grid-empty" width="16" height="16" patternUnits="userSpaceOnUse"><path class="plot-microgrid" d="M16 0H0V16"/></pattern>
        </defs>
        <rect class="plot-bg" x="${left}" y="${top}" width="${plotW}" height="${plotH}"/>
        <rect x="${left}" y="${top}" width="${plotW}" height="${plotH}" fill="url(#plot-grid-empty)"/>
        <rect class="active-outline" x="${left}" y="${top}" width="${plotW}" height="${plotH}" stroke-dasharray="6 5" opacity="0.55"/>
        <text x="${cx}" y="${cy - 8}" text-anchor="middle" fill="var(--text)" font-size="14" font-weight="700">${titleText}</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" fill="var(--muted)" font-size="11.5">${subText}</text>`;
    }
    const eqEl = element('equation');
    if (eqEl) eqEl.innerHTML = '<i>f</i>(<i>x</i>) = &hellip;';
    const fbEl = element('final-bracket');
    if (fbEl) fbEl.textContent = '—';
    const seqEl = element('sequence');
    if (seqEl) seqEl.innerHTML = '';
    const cntEl = element('count');
    if (cntEl) cntEl.textContent = 'N = —';
    const bndEl = element('bound');
    if (bndEl) bndEl.textContent = '—';
    const gpEl = element('gss-p-val');
    if (gpEl) gpEl.textContent = '0.381966';
    const g1El = element('gss-1mp-val');
    if (g1El) g1El.textContent = '0.618034';
    const gcEl = element('gss-count');
    if (gcEl) gcEl.textContent = 'Iter —';
    if (element('minimap-a')) element('minimap-a').textContent = 'a₀';
    if (element('minimap-b')) element('minimap-b').textContent = 'b₀';
    if (element('minimap-zoom')) {
      element('minimap-zoom').textContent = '1.0×';
      element('minimap-zoom').classList.remove('is-zoomed');
    }
    setTeacherCue('blank', 'AWAITING INPUT', false);
    setPlotNarration('Enter your objective function and interval bounds on the left — or pick a quick preset to begin.');
    return;
  }
  if (!ui) buildChart();
  if (!ui) return;

  const tl = getTimeline(stepIndex);
  const { result } = run;
  const cur = stepIndex > 0 ? result.steps[stepIndex - 1] : undefined;
  const prev = stepIndex > 1 ? result.steps[stepIndex - 2] : undefined;
  const next = stepIndex > 0 ? result.steps[stepIndex] : undefined;
  const reuseIn = reusedPoint(prev, cur);
  const reuseOut = reusedPoint(cur, next);

  const view = viewAt(stepIndex, el);
  currentView = view;
  updateCurveAndGrid(view);

  const { left, right, top, bottom, plotW, plotH } = ui;
  const width = view.b - view.a;
  const ySpan = view.yMax - view.yMin || 1;
  const toX = x => left + ((x - view.a) / width) * plotW;
  const toY = y => bottom - ((y - view.yMin) / ySpan) * plotH;

  updateInspectorProgress(tl, el, stepIndex, cur, reuseIn);
  updateSummaryHeader(stepIndex, el, tl);

  const count = result.steps.length;
  const timeline = element('timeline');
  const scrubVal = stepIndex <= 0 ? 0 : (stepIndex - 1) + (tl.total > 0 ? clamp01(el / tl.total) : 1);
  timeline.value = scrubVal.toFixed(3);
  timeline.style.background = `linear-gradient(to right, var(--accent) ${count ? (scrubVal / count) * 100 : 0}%, var(--track) 0)`;

  if (!cur) {
    clearFibHot();
    updateMinimap(view, result.input.a, result.input.b);
    ui.chart.classList.remove('converged');
    const xA = toX(result.input.a);
    const xB = toX(result.input.b);
    ui.keepClip.setAttribute('x', left);
    ui.keepClip.setAttribute('width', plotW);
    ui.curveDim.setAttribute('opacity', 0);
    ui.glides.alpha.setAttribute('opacity', 0);
    ui.glides.beta.setAttribute('opacity', 0);
    ui.keep.setAttribute('x', xA);
    ui.keep.setAttribute('width', Math.max(0, xB - xA));
    ui.keep.setAttribute('opacity', 1);
    ui.outline.setAttribute('x', xA);
    ui.outline.setAttribute('width', Math.max(0, xB - xA));
    ui.outline.setAttribute('stroke-dasharray', '4 4');
    ui.outline.setAttribute('stroke-dashoffset', 0);
    ui.outline.setAttribute('opacity', 1);
    ui.discard.setAttribute('opacity', 0);
    ui.sweep.setAttribute('opacity', 0);
    ui.ratioBar.setAttribute('opacity', 0);
    ui.epsSplit.setAttribute('opacity', 0);
    ui.cmpGap.setAttribute('opacity', 0);
    paintDimension(xA, xB, result.input.a, result.input.b, 1, null);
    ui.rulers.alpha.g.setAttribute('opacity', 0);
    ui.rulers.beta.g.setAttribute('opacity', 0);
    ui.trials.alpha.g.setAttribute('opacity', 0);
    ui.trials.beta.g.setAttribute('opacity', 0);
    ui.yPills.alpha.g.setAttribute('opacity', 0);
    ui.yPills.beta.g.setAttribute('opacity', 0);
    syncYTickCollisions([]);
    ui.badge.setAttribute('opacity', 0);
    ui.badgeHold.setAttribute('opacity', 0);
    ui.star.setAttribute('opacity', 0);
    const isGss0 = result.method === 'gss';
    const isMax0 = isGss0 && result.input.goal === 'max';
    const readyCue = count === 0
      ? 'CONVERGED'
      : isGss0 ? (isMax0 ? 'READY · MAX' : 'READY · MIN') : 'READY';
    setTeacherCue('0', readyCue, count === 0);
    const startNarration = count > 0
      ? (isGss0
        ? `${isMax0 ? 'Maximize' : 'Minimize'} f(x) on ${interval(result.input)} (width ${format(result.input.b - result.input.a)}). Press Play to begin.`
        : `Start with the full interval ${interval(result.input)} (width ${format(result.input.b - result.input.a)}). Press Play to begin.`)
      : `Tolerance already met on ${interval(result.input)} (width ${format(result.input.b - result.input.a)} ≤ ε = ${format(result.input.tolerance)}).`;
    setPlotNarration(startNarration, count === 0 ? 'converged' : '');
    return;
  }

  const loc = locate(tl, el);
  const isFinalDone = Boolean(cur.final && (loc.beat === 'reuse' || loc.beat === 'camera'));
  const approxBar = element('gss-approx-bar');
  if (approxBar) {
    const showResultStrip = (typeof showAllRows !== 'undefined' && showAllRows)
      || (stepIndex >= count && (isFinalDone || el >= tl.total - 1));
    approxBar.hidden = !showResultStrip;
  }
  setTeacherCue(`${cur.k}-${loc.beat}`, phaseBadgeFor(loc.beat, cur.final), isFinalDone);
  const narState = isFinalDone
    ? 'converged'
    : (loc.beat === 'compare' || loc.beat === 'discard') ? 'compare' : '';
  setPlotNarration(narrationFor(loc.beat, loc.progress, cur, result, reuseIn, reuseOut), narState);

  const pBracket = beatProgress(tl, el, 'bracket');
  const pRatio = beatProgress(tl, el, 'ratio');
  const pPlace = beatProgress(tl, el, 'place');
  const pEval = beatProgress(tl, el, 'evaluate');
  const pComp = beatProgress(tl, el, 'compare');
  const pDisc = beatProgress(tl, el, 'discard');
  const pReuse = beatProgress(tl, el, 'reuse');
  const pCam = beatProgress(tl, el, 'camera');

  const pb = easeOutCubic(pBracket);
  const pd = easeInOutCubic(pDisc);

  const isGss = result.method === 'gss';
  const isMax = isGss && result.input.goal === 'max';
  const keepRight = isGss ? cur.decision !== 'left' : cur.decision === 'right';
  const subCur = isGss ? toSubscript((cur.iteration ?? cur.k - 1) + 1) : '';
  const subNext = isGss ? toSubscript((cur.iteration ?? cur.k - 1) + 2) : '';

  // Fibonacci list highlight during ratio beat
  const fibLis = element('sequence').children;
  if (!isGss && !cur.final && pRatio > 0 && pRatio < 1) {
    const j = result.plan.count - cur.k + 2;
    for (let idx = 0; idx < fibLis.length; idx++) {
      fibLis[idx].classList.toggle('fib-hot', idx === j - 1 || idx === j);
    }
  } else {
    clearFibHot();
  }

  const placed = [];
  const textBox = (x, y, text, size, anchor) => {
    const w = text.length * size * 0.62;
    const x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
    return { x0, y0: y - size, x1: x0 + w, y1: y + 3 };
  };
  const hit = (a, b) => a.x0 < b.x1 + 2 && b.x0 < a.x1 + 2 && a.y0 < b.y1 + 2 && b.y0 < a.y1 + 2;
  const insidePlot = box => box.x0 >= left + 2 && box.x1 <= right - 2 && box.y0 >= top + 2 && box.y1 <= bottom - 2;
  const hitsAny = box => placed.some(obs => hit(box, obs));

  // Beat 1: Bracket outline, kept band, & curve spotlight clip
  const xBeforeA = toX(cur.before.a);
  const xBeforeB = toX(cur.before.b);
  const xAlpha = toX(cur.alpha);
  const xBeta = toX(cur.beta);
  const yAlpha = toY(cur.fAlpha);
  const yBeta = toY(cur.fBeta);
  const rectW = Math.max(0, xBeforeB - xBeforeA);
  const perim = 2 * (rectW + plotH);

  ui.outline.setAttribute('x', xBeforeA);
  ui.outline.setAttribute('width', rectW);
  if (pBracket < 1) {
    ui.outline.setAttribute('stroke-dasharray', perim);
    ui.outline.setAttribute('stroke-dashoffset', perim * (1 - pb));
    ui.outline.setAttribute('opacity', pBracket > 0 ? 1 : 0);
  } else {
    ui.outline.setAttribute('stroke-dasharray', '4 4');
    ui.outline.setAttribute('stroke-dashoffset', 0);
    ui.outline.setAttribute('opacity', 1);
  }

  // Unified advancing discard/keep seam (zero overlap strip, zero unshaded gap)
  let bladeX, discL, discR, keepL, keepR;
  if (keepRight) {
    bladeX = lerp(xBeforeA, xAlpha, pd);
    discL = xBeforeA;
    discR = bladeX;
    keepL = bladeX;
    keepR = xBeforeB;
  } else {
    bladeX = lerp(xBeforeB, xBeta, pd);
    discL = bladeX;
    discR = xBeforeB;
    keepL = xBeforeA;
    keepR = bladeX;
  }
  updateMinimap(view, lerp(cur.before.a, cur.after.a, pd), lerp(cur.before.b, cur.after.b, pd));
  ui.keep.setAttribute('x', keepL);
  ui.keep.setAttribute('width', Math.max(0, keepR - keepL));
  ui.keep.setAttribute('opacity', pb);

  // Curve spotlight: bright inside active/retained interval, dimmed outside during discard
  if (pDisc > 0) {
    ui.keepClip.setAttribute('x', keepL);
    ui.keepClip.setAttribute('width', Math.max(0, keepR - keepL));
    ui.curveDim.setAttribute('opacity', lerp(0.95, 0.24, pd));
  } else {
    ui.keepClip.setAttribute('x', left);
    ui.keepClip.setAttribute('width', plotW);
    ui.curveDim.setAttribute('opacity', 0);
  }

  paintDimension(xBeforeA, xBeforeB, cur.before.a, cur.before.b, pb, placed);

  // Beat 2: Live Fibonacci Proportion Bar / Golden Section Bar OR Final ε₁ Midpoint Split visual
  const ratioFade = pRatio > 0 ? (pPlace > 0 ? Math.max(0, 1 - pPlace * 12) : 1) : 0;
  if (ratioFade > 0.02 && rectW > 36) {
    const pr = easeOutCubic(pRatio);
    if (isGss || !cur.final) {
      ui.epsSplit.setAttribute('opacity', 0);
      ui.ratioBar.setAttribute('opacity', ratioFade);
      const splitX = xAlpha;
      const curWLeft = Math.max(0, (splitX - xBeforeA) * clamp01(pr * 1.4));
      const curWRight = Math.max(0, (xBeforeB - splitX) * clamp01((pr - 0.2) * 1.35));
      ui.rbLeft.setAttribute('x', xBeforeA);
      ui.rbLeft.setAttribute('width', curWLeft);
      ui.rbRight.setAttribute('x', splitX);
      ui.rbRight.setAttribute('width', curWRight);
      ui.rbSplit.setAttribute('x1', splitX);
      ui.rbSplit.setAttribute('x2', splitX);
      ui.rbSplit.setAttribute('opacity', clamp01(pr * 2));
      const showNums = rectW > 78;
      if (isGss) {
        ui.rbTLeft.textContent = showNums ? 'p (38.2%)' : '';
        ui.rbTRight.textContent = showNums ? '1−p (61.8%)' : '';
        ui.rbLabel.textContent = `p = (3−√5)/2 ≈ ${format(cur.ratio, 4)}`;
      } else {
        const j = result.plan.count - cur.k + 2;
        const fSmall = result.plan.fib[j - 2];
        const fBig = result.plan.fib[j - 1];
        const fTot = result.plan.fib[j];
        ui.rbTLeft.textContent = showNums ? String(fSmall) : '';
        ui.rbTRight.textContent = showNums ? String(fBig) : '';
        ui.rbLabel.textContent = `p${cur.k} = ${fSmall}/${fTot} = ${format(cur.ratio, 4)}`;
      }
      ui.rbTLeft.setAttribute('x', xBeforeA + curWLeft / 2);
      ui.rbTLeft.setAttribute('opacity', clamp01((pr - 0.25) * 2.5));
      ui.rbTRight.setAttribute('x', splitX + curWRight / 2);
      ui.rbTRight.setAttribute('opacity', clamp01((pr - 0.4) * 2.5));
      ui.rbLabel.setAttribute('x', Math.max(left + 68, Math.min(right - 68, splitX)));
      ui.rbLabel.setAttribute('opacity', clamp01((pr - 0.2) * 2));
    } else {
      ui.ratioBar.setAttribute('opacity', 0);
      ui.epsSplit.setAttribute('opacity', ratioFade);
      const midX = (xBeforeA + xBeforeB) / 2;
      const splitP = easeInOutCubic(clamp01((pRatio - 0.25) / 0.65));
      const lx = lerp(midX, xAlpha, splitP);
      const rx = lerp(midX, xBeta, splitP);
      ui.epsMid.setAttribute('x1', midX);
      ui.epsMid.setAttribute('x2', midX);
      ui.epsL.setAttribute('cx', lx);
      ui.epsR.setAttribute('cx', rx);
      ui.epsArrows.setAttribute('d', `M${midX} ${bottom - 14}H${lx} M${midX} ${bottom - 14}H${rx}`);
      ui.epsLabel.textContent = splitP < 0.15 ? 'p = 1/2 coincides!' : `split by ±ε₁ (${format(result.input.perturbation)})`;
      ui.epsLabel.setAttribute('x', Math.max(left + 64, Math.min(right - 64, midX)));
      ui.epsLabel.setAttribute('opacity', clamp01(pr * 2));
    }
  } else {
    ui.ratioBar.setAttribute('opacity', 0);
    ui.epsSplit.setAttribute('opacity', 0);
  }

  // Beat 3: Slide trial points along f(x) from the bounds (reused point stays pinned on curve!)
  const rulerFade = 1 - clamp01(pEval * 2.4);
  const offsetText = `p(b−a)=${format(cur.ratio * (cur.before.b - cur.before.a))}`;

  let placeA = 0;
  let placeB = 0;
  let rulerABoxes = null;
  let rulerBBoxes = null;
  if (!reuseIn) {
    placeA = clamp01(pPlace / 0.86);
    placeB = clamp01((pPlace - 0.14) / 0.86);
    rulerABoxes = paintRuler(ui.rulers.alpha, xBeforeA, xAlpha, placeA, rulerFade, offsetText, bottom - 24);
    rulerBBoxes = paintRuler(ui.rulers.beta, xBeforeB, xBeta, placeB, rulerFade, offsetText, bottom - 24);
    if (rulerABoxes && rulerBBoxes && hit(rulerABoxes.labelBox, rulerBBoxes.labelBox)) {
      rulerBBoxes = paintRuler(ui.rulers.beta, xBeforeB, xBeta, placeB, rulerFade, offsetText, bottom - 38);
    }
  } else if (reuseIn.to === 'beta') {
    placeA = pPlace;
    placeB = 1;
    rulerABoxes = paintRuler(ui.rulers.alpha, xBeforeA, xAlpha, placeA, rulerFade, offsetText, bottom - 24);
    ui.rulers.beta.g.setAttribute('opacity', 0);
  } else {
    placeA = 1;
    placeB = pPlace;
    ui.rulers.alpha.g.setAttribute('opacity', 0);
    rulerBBoxes = paintRuler(ui.rulers.beta, xBeforeB, xBeta, placeB, rulerFade, offsetText, bottom - 24);
  }
  if (rulerFade > 0.05) {
    if (rulerABoxes) placed.push(rulerABoxes.lineBox, rulerABoxes.labelBox);
    if (rulerBBoxes) placed.push(rulerBBoxes.lineBox, rulerBBoxes.labelBox);
  }

  const safeCurveY = (x, fallbackY) => {
    try {
      const y = run.evaluate(x);
      if (Number.isFinite(y)) return Math.max(top - 16, Math.min(bottom + 16, toY(y)));
    } catch {}
    return fallbackY;
  };

  const curveSegmentPath = (xFrom, xTo) => {
    const steps = 32;
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const x = lerp(xFrom, xTo, i / steps);
      try {
        const y = run.evaluate(x);
        if (!Number.isFinite(y)) continue;
        const px = toX(x).toFixed(2);
        const py = Math.max(top - 24, Math.min(bottom + 24, toY(y))).toFixed(2);
        d += (d ? 'L' : 'M') + px + ' ' + py;
      } catch {}
    }
    return d;
  };

  // Beat 4: Extend horizontal height sightlines & y-axis pills after beads land on curve
  const evalWindow = key => {
    const isReused = reuseIn?.to === key;
    if (isReused) {
      return {
        horizP: easeInOutCubic(clamp01(pEval / 0.45)),
        pillP: easeOutCubic(clamp01((pEval - 0.15) / 0.35)),
      };
    }
    if (!reuseIn) {
      if (key === 'alpha') {
        return {
          horizP: easeInOutCubic(clamp01(pEval / 0.46)),
          pillP: easeOutCubic(clamp01((pEval - 0.20) / 0.30)),
        };
      }
      return {
        horizP: easeInOutCubic(clamp01((pEval - 0.34) / 0.48)),
        pillP: easeOutCubic(clamp01((pEval - 0.56) / 0.32)),
      };
    }
    return {
      horizP: easeInOutCubic(clamp01((pEval - 0.08) / 0.56)),
      pillP: easeOutCubic(clamp01((pEval - 0.42) / 0.36)),
    };
  };

  const finalDeclutter = cur.final && pReuse > 0 ? lerp(1, 0.35, easeOutCubic(pReuse)) : 1;
  const finalLabelFade = cur.final && pReuse > 0 ? 1 - easeOutCubic(pReuse) : 1;

  const prepTrial = (key, boundX, targetX, xVal, targetY, fVal, val, placeP) => {
    const isReuseIn = reuseIn?.to === key;
    const isReuseOut = reuseOut?.from === key;
    const isWinner = (cur.decision === 'left' && key === 'alpha') || (cur.decision === 'right' && key === 'beta');
    const isLoser = (cur.decision === 'left' && key === 'beta') || (cur.decision === 'right' && key === 'alpha') || (cur.decision === 'tie' && (keepRight ? key === 'alpha' : key === 'beta'));
    const ew = evalWindow(key);
    const slideP = isReuseIn ? 1 : easeInOutCubic(clamp01(placeP));

    let dotOpacity = 0;
    let dotScale = 1;
    let dotX = xVal;
    let dotY = targetY;
    let guideOpacity = 0;
    let yGuideOpacity = 0;
    let yGuideEndX = xVal;
    let rippleP = 0;

    // Curve-glide trail for newly sliding point
    const glideEl = ui.glides[key];
    if (!isReuseIn && placeP > 0.01 && pEval < 0.85) {
      const curMathX = lerp(boundX, targetX, slideP);
      const trailOp = clamp01(placeP * 4) * (1 - clamp01(pEval * 1.5)) * 0.62;
      glideEl.setAttribute('d', curveSegmentPath(boundX, curMathX));
      glideEl.setAttribute('opacity', trailOp);
    } else {
      glideEl.setAttribute('opacity', 0);
    }

    if (isReuseIn) {
      dotOpacity = 1;
      dotX = xVal;
      dotY = targetY;
      guideOpacity = 0.72;
      yGuideOpacity = ew.horizP > 0 ? 0.68 : 0.22;
      yGuideEndX = ew.horizP > 0 ? lerp(xVal, left, ew.horizP) : xVal;
      // Subtle pinned pulse at the start of place beat to spotlight reuse
      if (pPlace > 0 && pPlace < 0.45) rippleP = pPlace / 0.45;
    } else if (placeP > 0.01) {
      const curMathX = lerp(boundX, targetX, slideP);
      dotX = toX(curMathX);
      dotY = slideP >= 0.999 ? targetY : safeCurveY(curMathX, targetY);
      dotOpacity = clamp01(placeP * 6);
      dotScale = slideP < 0.18 ? lerp(0.55, 1.06, easeOutCubic(slideP / 0.18)) : 1;
      guideOpacity = 0.68 * dotOpacity;
      yGuideOpacity = ew.horizP > 0 ? 0.68 : 0;
      yGuideEndX = lerp(xVal, left, ew.horizP);
      // Landing ripple as the bead settles into place on the curve
      if (placeP >= 0.84 && pEval < 0.35) {
        rippleP = clamp01((placeP - 0.84) / 0.16 * 0.55 + (pEval / 0.35) * 0.45);
      }
    }

    if (isReuseOut && pReuse > 0 && pReuse < 1) {
      rippleP = pReuse;
    }

    if (isLoser && pd > 0) {
      dotOpacity *= lerp(1, 0.25, pd);
      guideOpacity *= lerp(1, 0.22, pd);
      yGuideOpacity *= lerp(1, 0.18, pd);
    }

    if (cur.final && pReuse > 0) {
      dotOpacity = Math.min(dotOpacity, finalDeclutter);
      guideOpacity = Math.min(guideOpacity, finalDeclutter);
      yGuideOpacity = Math.min(yGuideOpacity, finalDeclutter);
    }

    if (dotOpacity > 0.05) {
      placed.push({ x0: dotX - 7, y0: dotY - 7, x1: dotX + 7, y1: dotY + 7 });
    }

    return {
      key, xVal: dotX, targetXVal: xVal, targetY, fVal, val, ew,
      isReuseIn, isReuseOut, isWinner, isLoser,
      dotOpacity, dotScale, dotY, guideOpacity, yGuideOpacity, yGuideEndX, rippleP,
    };
  };

  const alphaState = prepTrial('alpha', cur.before.a, cur.alpha, xAlpha, yAlpha, cur.fAlpha, cur.alpha, placeA);
  const betaState = prepTrial('beta', cur.before.b, cur.beta, xBeta, yBeta, cur.fBeta, cur.beta, placeB);

  // Y-axis height value pills (de-collided when f(α) ≈ f(β))
  let yPillA = yAlpha;
  let yPillB = yBeta;
  if (Math.abs(yPillA - yPillB) < 18) {
    const midY = (yPillA + yPillB) / 2;
    if (yPillA <= yPillB) { yPillA = midY - 9.5; yPillB = midY + 9.5; }
    else { yPillA = midY + 9.5; yPillB = midY - 9.5; }
  }
  const activePillYs = [];
  const paintYPill = (st, py) => {
    const pill = ui.yPills[st.key];
    let op = st.ew.pillP;
    if (st.isLoser && pd > 0) op *= lerp(1, 0.25, pd);
    if (cur.final && pReuse > 0) op *= 1 - easeOutCubic(pReuse);
    pill.g.setAttribute('opacity', op);
    if (op <= 0.02) return;
    const label = format(st.fVal, 3);
    const pw = Math.max(38, label.length * 6.8 + 12);
    const clampedY = Math.max(top + 8, Math.min(bottom - 8, py));
    if (op > 0.2) activePillYs.push(clampedY);
    pill.bg.setAttribute('x', -pw);
    pill.bg.setAttribute('width', pw);
    pill.text.textContent = label;
    pill.text.setAttribute('x', -6);
    pill.g.setAttribute('transform', `translate(${left - 6} ${clampedY})`);
  };
  paintYPill(alphaState, yPillA);
  paintYPill(betaState, yPillB);
  syncYTickCollisions(activePillYs);

  // Beat 5: Vertical height-difference comparison bracket along y-axis
  const gapVis = pComp > 0 ? easeOutCubic(clamp01(pComp * 1.6)) * (1 - pd * 0.85) : 0;
  if (gapVis > 0.02 && Math.abs(yAlpha - yBeta) > 10) {
    const gx = left + 10;
    const yTop = Math.min(yAlpha, yBeta);
    const yBot = Math.max(yAlpha, yBeta);
    const curYBot = lerp(yTop, yBot, easeInOutCubic(clamp01(pComp * 1.3)));
    ui.cmpGap.setAttribute('opacity', gapVis);
    ui.cmpLine.setAttribute('d', `M${gx - 4} ${yTop}H${gx + 3} M${gx} ${yTop}V${curYBot} M${gx - 4} ${curYBot}H${gx + 3}`);
    const gapSpan = yBot - yTop;
    let labelY;
    if (gapSpan >= 24) {
      labelY = (yTop + yBot) / 2 + 4;
    } else if (isMax) {
      labelY = yTop - 7 >= top + 14 ? yTop - 7 : Math.min(bottom - 6, yBot + 14);
    } else {
      labelY = yBot + 14 <= bottom - 6 ? yBot + 14 : Math.max(top + 14, yTop - 7);
    }
    ui.cmpText.textContent = cur.decision === 'tie' ? 'equal' : (isMax ? '↑ higher' : '↓ lower');
    ui.cmpText.setAttribute('x', gx + 7);
    ui.cmpText.setAttribute('y', Math.max(top + 14, Math.min(bottom - 6, labelY)));
  } else {
    ui.cmpGap.setAttribute('opacity', 0);
  }

  // Final convergence star coords & obstacle
  let starCoords = null;
  if (cur.final) {
    const xStarVal = (cur.after.a + cur.after.b) / 2;
    let yStarVal;
    try { yStarVal = run.evaluate(xStarVal); } catch { yStarVal = undefined; }
    if (yStarVal === undefined || !Number.isFinite(yStarVal)) yStarVal = (cur.fAlpha + cur.fBeta) / 2;
    const sx = toX(xStarVal);
    const sy = Math.max(top + 16, Math.min(bottom - 14, toY(yStarVal)));
    starCoords = { xStarVal, sx, sy };
    if (pReuse > 0.05) {
      placed.push({ x0: sx - 12, y0: sy - 12, x1: sx + 12, y1: sy + 12 });
    }
  }

  // Beat 5: Compare badge right beside the points with ACTUAL computed numbers (main event!)
  if (pComp > 0) {
    const symbol = cur.fAlpha < cur.fBeta ? '<' : cur.fAlpha > cur.fBeta ? '>' : '=';
    const fAStr = format(cur.fAlpha, 4);
    const fBStr = format(cur.fBeta, 4);
    const badgeStr = `${fAStr} ${symbol} ${fBStr}`;
    const badgeW = Math.max(106, Math.round(badgeStr.length * 7.2 + 22));
    const badgeH = 24;
    const midX = Math.max(left + badgeW / 2 + 4, Math.min(right - badgeW / 2 - 4, (xAlpha + xBeta) / 2));
    const topPtY = Math.min(yAlpha, yBeta);
    const badgeYs = [topPtY - 36, topPtY - 62, topPtY - 88];
    const badgeCands = [];
    for (const bx of [midX, midX + 76, midX - 76]) {
      for (const by of badgeYs) badgeCands.push({ bx, by });
    }
    let chosenBadge = badgeCands.find(c => {
      const box = { x0: c.bx - badgeW / 2, y0: c.by, x1: c.bx + badgeW / 2, y1: c.by + badgeH };
      return insidePlot(box) && !hitsAny(box);
    });
    if (!chosenBadge) {
      chosenBadge = {
        bx: midX,
        by: Math.max(top + 24, Math.min(bottom - badgeH - 8, topPtY - 36)),
      };
    }
    placed.push({
      x0: chosenBadge.bx - badgeW / 2,
      y0: chosenBadge.by,
      x1: chosenBadge.bx + badgeW / 2,
      y1: chosenBadge.by + badgeH,
    });
    const badgeScale = pComp < 1 ? lerp(0.84, 1, easeSpring(clamp01(pComp * 4.5))) : 1;
    ui.badgeText.textContent = badgeStr;
    ui.badgeBg.setAttribute('x', -badgeW / 2);
    ui.badgeBg.setAttribute('width', badgeW);
    const holdTrackW = Math.max(0, badgeW - 8);
    const holdFillP = clamp01((pComp - 0.1) / 0.9);
    ui.badgeHold.setAttribute('x', -badgeW / 2 + 4);
    ui.badgeHold.setAttribute('width', holdTrackW * holdFillP);
    ui.badgeHold.setAttribute('opacity', pComp < 1 ? 0.9 : 0);
    ui.badge.setAttribute('transform', `translate(${chosenBadge.bx} ${chosenBadge.by}) scale(${badgeScale})`);
    ui.badge.setAttribute('opacity', easeOutCubic(clamp01(pComp * 5)) * finalLabelFade);
  } else {
    ui.badge.setAttribute('opacity', 0);
    ui.badgeHold.setAttribute('opacity', 0);
  }

  // Paint trial points & lay out winner/kept label first
  const labelOffsets = [[9, -10, 'start'], [-9, -10, 'end'], [9, 18, 'start'], [-9, 18, 'end'], [0, -24, 'middle'], [0, 30, 'middle']];
  const renderTrial = st => {
    const tr = ui.trials[st.key];
    tr.g.setAttribute('opacity', st.dotOpacity > 0 ? 1 : 0);
    if (st.dotOpacity <= 0) return;

    const otherRole = st.key === 'alpha' ? 'beta' : 'alpha';
    const activeRole = st.isReuseOut && pReuse > 0.5 ? reuseOut.to : st.key;
    tr.dot.classList.toggle('alpha', activeRole === 'alpha');
    tr.dot.classList.toggle('beta', activeRole === 'beta');
    tr.dot.classList.toggle('winner', st.isWinner && pComp > 0.15);
    tr.guide.classList.toggle('alpha', activeRole === 'alpha');
    tr.guide.classList.toggle('beta', activeRole === 'beta');
    tr.yGuide.classList.toggle('alpha', activeRole === 'alpha');
    tr.yGuide.classList.toggle('beta', activeRole === 'beta');
    tr.ripple.classList.toggle('alpha', activeRole === 'alpha');
    tr.ripple.classList.toggle('beta', activeRole === 'beta');
    tr.glow.classList.toggle('alpha', st.key === 'alpha');
    tr.glow.classList.toggle('beta', st.key === 'beta');
    tr.glow2.classList.toggle('alpha', st.key === 'alpha');
    tr.glow2.classList.toggle('beta', st.key === 'beta');

    tr.dot.setAttribute('opacity', st.dotOpacity);
    tr.guide.setAttribute('x1', st.xVal);
    tr.guide.setAttribute('x2', st.xVal);
    tr.guide.setAttribute('y1', st.dotY);
    tr.guide.setAttribute('y2', bottom);
    tr.guide.setAttribute('opacity', st.guideOpacity);

    tr.yGuide.setAttribute('x1', st.xVal);
    tr.yGuide.setAttribute('x2', st.yGuideEndX);
    tr.yGuide.setAttribute('y1', st.targetY);
    tr.yGuide.setAttribute('y2', st.targetY);
    tr.yGuide.setAttribute('opacity', st.yGuideOpacity);

    tr.marker.setAttribute('transform', `translate(${st.xVal} ${st.dotY}) scale(${st.dotScale})`);

    // Impact / landing / reuse morph ripple
    if (st.rippleP > 0 && st.rippleP < 1) {
      tr.ripple.setAttribute('r', lerp(6, 22, easeOutCubic(st.rippleP)));
      tr.ripple.setAttribute('opacity', (1 - st.rippleP) * 0.85);
    } else {
      tr.ripple.setAttribute('opacity', 0);
    }

    const sym = isGss ? (st.key === 'alpha' ? `a${subCur}` : `b${subCur}`) : (st.key === 'alpha' ? 'α' : 'β');
    const altSym = isGss ? (otherRole === 'alpha' ? `a${subNext}` : `b${subNext}`) : (otherRole === 'alpha' ? 'α' : 'β');
    tr.title.textContent = `${sym} = ${format(st.val)}, f(${sym}) = ${format(st.fVal, 6)}`;

    const reuseInVis = st.isReuseIn && pd < 1 ? 1 - pd : 0;
    const reuseOutVis = st.isReuseOut && pReuse > 0 ? easeOutCubic(pReuse) : 0;
    const newVis = !st.isReuseIn && pPlace >= 0.92 && pd < 1 ? 1 - pd : 0;

    let tagText = '';
    let tagClass = 'point-tag';
    if (reuseOutVis > 0.15 || reuseInVis > 0.15) {
      tagText = ' ↻ reused';
      tagClass = 'point-tag reuse-tag';
    } else if (newVis > 0.15) {
      tagText = ' new';
      tagClass = 'point-tag new-tag';
    }

    const baseWidthText = sym + tagText;
    const altFullText = altSym + ' ↻ reused';
    const boxSampleText = st.isReuseOut && pReuse > 0 && altFullText.length > baseWidthText.length ? altFullText : baseWidthText;

    let chosen = null;
    for (const [dx, dy, anchor] of labelOffsets) {
      const box = textBox(st.xVal + dx, st.dotY + dy, boxSampleText, 12, anchor);
      if (insidePlot(box) && !hitsAny(box)) {
        chosen = { dx, dy, anchor, box };
        break;
      }
    }

    let labelOpacity = st.dotOpacity * finalLabelFade;
    if (!chosen) {
      if (st.isLoser && pDisc > 0) {
        labelOpacity = 0;
        chosen = { dx: 9, dy: -10, anchor: 'start', box: null };
      } else {
        for (const [dx, dy, anchor] of labelOffsets) {
          const box = textBox(st.xVal + dx, st.dotY + dy, boxSampleText, 12, anchor);
          if (insidePlot(box)) {
            chosen = { dx, dy, anchor, box };
            break;
          }
        }
        if (!chosen) chosen = { dx: 9, dy: -10, anchor: 'start', box: null };
      }
    }

    if (chosen.box && labelOpacity > 0.05) placed.push(chosen.box);

    tr.labelSym.textContent = sym;
    tr.labelTag.textContent = tagText;
    tr.labelTag.setAttribute('class', tagClass);
    tr.label.setAttribute('x', chosen.dx);
    tr.label.setAttribute('y', chosen.dy);
    tr.label.setAttribute('text-anchor', chosen.anchor);
    tr.label.setAttribute('opacity', st.isReuseOut ? (1 - easeInOutCubic(pReuse)) * labelOpacity : labelOpacity);

    tr.altLabelSym.textContent = altSym;
    tr.altLabelTag.textContent = ' ↻ reused';
    tr.altLabel.setAttribute('x', chosen.dx);
    tr.altLabel.setAttribute('y', chosen.dy);
    tr.altLabel.setAttribute('text-anchor', chosen.anchor);
    tr.altLabel.setAttribute('class', `trial-label ${otherRole}`);
    tr.altLabel.setAttribute('opacity', st.isReuseOut ? easeInOutCubic(pReuse) * labelOpacity : 0);

    // Winner gentle breathing double-halo pulse during comparison pause
    if (st.isWinner && pComp > 0 && pComp < 1) {
      const cycle = (pComp * 2) % 1;
      const p1 = clamp01(cycle * 1.2);
      const p2 = clamp01((cycle - 0.2) * 1.25);
      tr.glow.setAttribute('r', lerp(6, 25, easeOutCubic(p1)));
      tr.glow.setAttribute('opacity', Math.sin(Math.PI * p1) * 0.92);
      tr.glow2.setAttribute('r', lerp(6, 30, easeOutCubic(p2)));
      tr.glow2.setAttribute('opacity', p2 > 0 ? Math.sin(Math.PI * p2) * 0.65 : 0);
    } else {
      tr.glow.setAttribute('opacity', 0);
      tr.glow2.setAttribute('opacity', 0);
    }
  };

  const trialOrder = alphaState.isLoser && !betaState.isLoser ? [betaState, alphaState] : [alphaState, betaState];
  for (const st of trialOrder) renderTrial(st);

  // Beat 6: Elimination sweep blade + hatched discard curtain (synced to unified bladeX seam)
  if (pDisc > 0) {
    const wipeW = Math.max(0, discR - discL);
    ui.discardFill.setAttribute('x', discL);
    ui.discardFill.setAttribute('width', wipeW);
    ui.discardHatch.setAttribute('x', discL);
    ui.discardHatch.setAttribute('width', wipeW);
    ui.sweep.setAttribute('x1', bladeX);
    ui.sweep.setAttribute('x2', bladeX);
    ui.sweep.setAttribute('opacity', pDisc < 1 ? Math.sin(Math.PI * pDisc) * 0.95 : 0);
    ui.discard.setAttribute('opacity', 1);
  } else {
    ui.discard.setAttribute('opacity', 0);
    ui.sweep.setAttribute('opacity', 0);
  }

  // Beat 7: Final convergence star + spring landing + clear Midpoint estimate label
  if (starCoords && pReuse > 0) {
    const { xStarVal, sx, sy } = starCoords;
    const starScale = Math.max(0.2, easeSpring(pReuse));
    const starText = `Midpoint estimate: ${format(xStarVal)}`;
    const starCands = [
      [0, -16, 'middle'],
      [0, -30, 'middle'],
      [0, -44, 'middle'],
      [14, 4, 'start'],
      [-14, 4, 'end'],
      [0, 24, 'middle'],
    ];
    let starPlaced = starCands.find(([dx, dy, anchor]) => {
      const box = textBox(sx + dx, sy + dy, starText, 11.5, anchor);
      return insidePlot(box) && !hitsAny(box);
    });
    if (!starPlaced) {
      starPlaced = starCands.find(([dx, dy, anchor]) => insidePlot(textBox(sx + dx, sy + dy, starText, 11.5, anchor))) || starCands[0];
    }
    ui.starLabel.textContent = starText;
    ui.starLabel.setAttribute('x', starPlaced[0]);
    ui.starLabel.setAttribute('y', starPlaced[1]);
    ui.starLabel.setAttribute('text-anchor', starPlaced[2]);
    ui.star.setAttribute('transform', `translate(${sx} ${sy}) scale(${starScale})`);
    ui.star.setAttribute('opacity', 1);
    ui.chart.classList.toggle('converged', pReuse > 0.25);

    const waves = [
      [ui.starW1, clamp01(pReuse * 1.4)],
      [ui.starW2, clamp01((pReuse - 0.18) * 1.4)],
      [ui.starW3, clamp01((pReuse - 0.36) * 1.5)],
    ];
    for (const [ring, wp] of waves) {
      if (wp > 0 && wp < 1) {
        ring.setAttribute('r', lerp(8, 34, easeOutCubic(wp)));
        ring.setAttribute('opacity', (1 - wp) * 0.78);
      } else {
        ring.setAttribute('opacity', 0);
      }
    }
  } else {
    ui.star.setAttribute('opacity', 0);
    ui.starW1.setAttribute('opacity', 0);
    ui.starW2.setAttribute('opacity', 0);
    ui.starW3.setAttribute('opacity', 0);
    ui.chart.classList.remove('converged');
  }

  // Beat 8: History row enter flash
  if (pCam > 0 && enteredRow !== stepIndex) {
    enteredRow = stepIndex;
    for (const row of element('rows').children) {
      row.classList.toggle('row-enter', Number(row.dataset.step) === stepIndex);
    }
  }
}

