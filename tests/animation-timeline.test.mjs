import assert from 'node:assert/strict';
import test from 'node:test';
import {
  beatDurations,
  beatOrder,
  beatProgress,
  buildStepTimeline,
  buildTimeline,
  captionFor,
  easeInOutCubic,
  easeInOutQuart,
  easeOutBack,
  easeOutCubic,
  easeSpring,
  locate,
  narrationFor,
  quickScale,
  reusedPoint,
} from '../src/animation-timeline.ts';
import { fibonacciSearch } from '../src/math/fibonacci.ts';

const lecture = { a: 0, b: 2, tolerance: 0.3, perturbation: 0.1 };
const quartic = x => x ** 4 - 14 * x ** 3 + 60 * x ** 2 - 70 * x;

test('buildTimeline sums beat durations and scales cleanly', () => {
  const expectedTotal = Object.values(beatDurations).reduce((sum, d) => sum + d, 0);
  const explain = buildTimeline(1);
  assert.equal(explain.total, expectedTotal);
  assert.deepEqual(explain.beats.map(b => b.id), beatOrder);

  const quick = buildTimeline(quickScale);
  assert.ok(Math.abs(quick.total - expectedTotal * quickScale) <= 1e-9);
});

test('locate and beatProgress map elapsed time across beats', () => {
  const tl = buildTimeline(1);
  assert.deepEqual(locate(tl, 0), { index: 0, beat: 'bracket', progress: 0 });
  assert.deepEqual(locate(tl, tl.total), { index: beatOrder.length - 1, beat: 'camera', progress: 1 });
  assert.deepEqual(locate(tl, tl.total + 250), { index: beatOrder.length - 1, beat: 'camera', progress: 1 });

  const ratioSlice = tl.beats[1];
  const mid = locate(tl, ratioSlice.start + ratioSlice.duration / 2);
  assert.equal(mid.index, 1);
  assert.equal(mid.beat, 'ratio');
  assert.ok(Math.abs(mid.progress - 0.5) <= 1e-12);

  assert.equal(beatProgress(tl, ratioSlice.start, 'ratio'), 0);
  assert.ok(Math.abs(beatProgress(tl, ratioSlice.start + ratioSlice.duration / 4, 'ratio') - 0.25) <= 1e-12);
  assert.equal(beatProgress(tl, ratioSlice.start + ratioSlice.duration, 'ratio'), 1);
  assert.equal(beatProgress(tl, ratioSlice.start, 'bracket'), 1);
  assert.equal(beatProgress(tl, ratioSlice.start, 'place'), 0);
});

test('easings satisfy boundary conditions', () => {
  for (const ease of [easeInOutCubic, easeOutCubic, easeOutBack]) {
    assert.equal(ease(0), 0);
    assert.equal(ease(1), 1);
  }
  assert.ok(easeOutBack(0.75) > 1);
});

test('reusedPoint detects carried trial points in the lecture exercise', () => {
  const result = fibonacciSearch(lecture, quartic);
  const [s1, s2, s3, s4] = result.steps;

  const r12 = reusedPoint(s1, s2);
  assert.ok(r12);
  assert.equal(r12.from, 'alpha');
  assert.equal(r12.to, 'beta');
  assert.ok(Math.abs(r12.value - 0.75) <= 1e-12);

  const r23 = reusedPoint(s2, s3);
  assert.ok(r23);
  assert.equal(r23.from, 'beta');
  assert.equal(r23.to, 'alpha');
  assert.ok(Math.abs(r23.value - 0.75) <= 1e-12);

  assert.equal(reusedPoint(s3, s4), null);
  assert.equal(reusedPoint(s4, undefined), null);
});

test('captionFor returns non-empty descriptions for every beat and step', () => {
  const result = fibonacciSearch(lecture, quartic);
  result.steps.forEach((step, idx) => {
    const reuse = reusedPoint(step, result.steps[idx + 1]);
    for (const beat of beatOrder) {
      const caption = captionFor(beat, step, result, reuse);
      assert.equal(typeof caption, 'string');
      assert.ok(caption.trim().length > 0, `Empty caption at step ${step.k} beat ${beat}`);
    }
  });
});

test('buildStepTimeline teaches Step 1 & final step fully while accelerating middle steps', () => {
  const s1 = buildStepTimeline(1, 4, 1);
  const s2 = buildStepTimeline(2, 4, 1);
  const s4 = buildStepTimeline(4, 4, 1);
  assert.ok(s2.total < s1.total * 0.8, 'Middle step should be noticeably faster than Step 1');
  assert.ok(s4.total > s2.total, 'Final step should slow back down for midpoint split & stopping');
  assert.equal(easeInOutQuart(0), 0);
  assert.equal(easeInOutQuart(1), 1);
  assert.equal(easeSpring(0), 0);
  assert.equal(easeSpring(1), 1);
});

test('narrationFor shows actual numeric comparison, discard instruction, and final tolerance message', () => {
  const result = fibonacciSearch(lecture, quartic);
  const [s1, , , s4] = result.steps;
  const cmpEarly = narrationFor('compare', 0.2, s1, result, null, reusedPoint(s1, result.steps[1]));
  const cmpLate = narrationFor('compare', 0.7, s1, result, null, reusedPoint(s1, result.steps[1]));
  const finalStop = narrationFor('camera', 1, s4, result, null, null);
  assert.match(cmpEarly, /-24\.3398.*<.*-18\.6523/);
  assert.match(cmpLate, /Keep \[0, 1\.25\]\. Discard everything to the right of β\./);
  assert.match(finalStop, /Tolerance reached\..*Midpoint estimate: 0\.85\./);
});
