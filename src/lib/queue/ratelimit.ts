// Rate limiter: min interval between calls
let last = 0;
export async function rateLimit(minIntervalMs = 1100) {
  const now = Date.now();
  const wait = minIntervalMs - (now - last);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  last = Date.now();
}
