// Yield to touch/paint during CPU-heavy startup, keeping the sync APIs for offline checks.
export async function prepare(steps) {
  let start = performance.now();
  for (;;) {
    const item = steps.next();
    if (item.done) return item.value;
    if (performance.now() - start < 10) continue;
    if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
    else await new Promise(resolve => setTimeout(resolve, 0));
    start = performance.now();
  }
}
