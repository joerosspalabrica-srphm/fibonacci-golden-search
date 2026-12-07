export const stepInterval = 1450;
export const trialDuration = 360;
export const decisionDelay = 380;
export const decisionDuration = 480;

export function phase(elapsed: number, delay: number, duration: number) {
  const progress = Math.max(0, Math.min(1, (elapsed - delay) / duration));
  return progress * progress * (3 - 2 * progress);
}
