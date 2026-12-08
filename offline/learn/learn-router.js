const LEARN_HANDLERS = {
  fib: {
    goTo: target => goToLearnStep(target),
    step: () => learnState.step,
    togglePlay: () => toggleLearnPlay(),
    replayAll: () => startLearnReplayAll(),
    setSource: mode => setFibLearnSource(mode),
  },
  gss: {
    goTo: target => goToGssLearnStep(target),
    step: () => gssLearnState.step,
    togglePlay: () => toggleGssLearnPlay(),
    replayAll: () => startGssLearnReplayAll(),
    setSource: mode => setGssLearnSource(mode),
  },
};

function activeLearnHandler() {
  return activeMethod === 'gss' ? LEARN_HANDLERS.gss : LEARN_HANDLERS.fib;
}

element('learn-stepper').onclick = event => {
  const btn = event.target.closest('button[data-learn-step]');
  if (!btn) return;
  activeLearnHandler().goTo(Number(btn.dataset.learnStep));
};
element('learn-prev').onclick = () => {
  const handler = activeLearnHandler();
  handler.goTo(handler.step() - 1);
};
element('learn-next').onclick = () => {
  const handler = activeLearnHandler();
  handler.goTo(handler.step() + 1);
};
element('learn-play').onclick = () => activeLearnHandler().togglePlay();
element('learn-replay-all').onclick = () => activeLearnHandler().replayAll();
if (element('learn-use-lecture')) element('learn-use-lecture').onclick = () => activeLearnHandler().setSource('lecture');
if (element('learn-use-calc')) element('learn-use-calc').onclick = () => activeLearnHandler().setSource('calc');

