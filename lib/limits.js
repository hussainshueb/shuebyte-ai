// Choto rate limiter: dami kaj (AI chhobi, AI generator) e spam atkay. Shob kichu memory te, restart e reset.
const buckets = new Map(); // key -> [time]

/**
 * key er jonno windowMs er moddhe max bar allow kore.
 * @returns 0 hole cholbe, na hole koto second por abar parbe.
 */
function take(key, max, windowMs) {
  const now = Date.now();
  const list = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    buckets.set(key, list);
    return Math.max(1, Math.ceil((windowMs - (now - list[0])) / 1000));
  }
  list.push(now);
  buckets.set(key, list);
  return 0;
}

/** Ekta take() ferot dey (kaj fail korle user er quota kata jabe na). */
function refund(key) {
  const list = buckets.get(key);
  if (list?.length) list.pop();
}

const waitText = (sec) => (sec >= 90 ? `${Math.ceil(sec / 60)} minute` : `${sec} second`);

// Purono key gula majhe majhe pherot (memory bachate)
setInterval(() => {
  const now = Date.now();
  for (const [k, list] of buckets) if (!list.length || now - list[list.length - 1] > 3 * 3600_000) buckets.delete(k);
}, 30 * 60_000).unref();

module.exports = { take, refund, waitText };
