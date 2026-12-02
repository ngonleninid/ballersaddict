let lifted = false;
const waiting = new Set<() => void>();

/** Called by the loading screen once the site starts to show through it. */
export function liftLoading() {
  if (lifted) return;
  lifted = true;
  for (const run of waiting) run();
  waiting.clear();
}

/**
 * Run `run` once the loading screen starts to lift, or right away if it has.
 * Entrances wait for this so they aren't spent behind the screen.
 */
export function onLoadingLifted(run: () => void): () => void {
  if (lifted) {
    run();
    return () => {};
  }
  waiting.add(run);
  return () => {
    waiting.delete(run);
  };
}
