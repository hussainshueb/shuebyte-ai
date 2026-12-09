// AI chhobi banano. Kayekta provider ache, ekta fail korle porer ta try kore.
// 1) Cloudflare Workers AI (CF_ACCOUNT_ID + CF_API_TOKEN dile) - free daily quota ache
// 2) Pollinations key soho (POLLINATIONS_KEY dile) - free account, beshi limit, logo nai
// 3) Pollinations free (key chara) - ek shathe ekta, 45 second por por, chhobite logo thake
// Shob request ekta line (queue) e jay, jate free provider er limit na bhange.

const CF_ACCOUNT = process.env.CF_ACCOUNT_ID || "";
const CF_TOKEN = process.env.CF_API_TOKEN || "";
const POLL_KEY = process.env.POLLINATIONS_KEY || "";

class ImageGenError extends Error {
  constructor(code, msg) {
    super(msg || code);
    this.code = code;
  }
}

function isImage(buf) {
  if (!buf || buf.length < 1000) return false;
  const h = buf.subarray(0, 12);
  return (h[0] === 0xff && h[1] === 0xd8) || // jpeg
    (h[0] === 0x89 && h[1] === 0x50) || // png
    (h.toString("ascii", 0, 4) === "RIFF" && h.toString("ascii", 8, 12) === "WEBP");
}

async function fetchBinary(url, opts, timeoutMs) {
  const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) {
    const err = new ImageGenError(res.status === 429 || res.status === 402 ? "rate" : "http", `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (!isImage(buf)) throw new ImageGenError("bad", "chhobi na, onno kichu ashlo");
  return buf;
}

const providers = [];
if (CF_ACCOUNT && CF_TOKEN) {
  providers.push({
    name: "cloudflare",
    gapMs: 1000,
    async run(prompt, { seed }) {
      const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/ai/run/@cf/black-forest-labs/flux-1-schnell`, {
        method: "POST",
        headers: { Authorization: `Bearer ${CF_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.slice(0, 2000), steps: 6, seed }),
        signal: AbortSignal.timeout(60_000),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j?.result?.image) {
        const err = new ImageGenError(res.status === 429 ? "rate" : "http", `HTTP ${res.status}`);
        throw err;
      }
      const buf = Buffer.from(j.result.image, "base64");
      if (!isImage(buf)) throw new ImageGenError("bad");
      return buf;
    },
  });
}
if (POLL_KEY) {
  providers.push({
    name: "pollinations-key",
    gapMs: 2000,
    run: (prompt, { width, height, seed }) =>
      fetchBinary(
        `https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}?model=flux&width=${width}&height=${height}&seed=${seed}&nologo=true&safe=true`,
        { headers: { Authorization: `Bearer ${POLL_KEY}` } },
        120_000
      ),
  });
}
providers.push({
  name: "pollinations-free",
  gapMs: 46_000, // free te ek chhobi theke arek chhobi kom koreo 45 second
  run: (prompt, { width, height, seed }) =>
    fetchBinary(
      `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&seed=${seed}&nologo=true&safe=true`,
      {},
      120_000
    ),
});

const lastRun = new Map(); // provider -> last time
let chain = Promise.resolve();
let waiting = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Nongra/18+ chhobi chaile age-i mana (provider er safe filter o on ache)
const BLOCK = /\b(nude|naked|nsfw|porn|sex|sexy|boobs?|breasts?|nipples?|genitals?|lingerie|bikini|hentai|erotic|gore|beheaded|child\s*(model|bikini)|loli|nangta|lengta|choda)\b/i;

/** Prompt thik ache kina: faka, onek boro, ba nishiddho hole error. Porishkar prompt return kore. */
function cleanPrompt(prompt, maxLen = 400) {
  const p = String(prompt || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (p.length < 2) throw new ImageGenError("empty");
  if (BLOCK.test(p)) throw new ImageGenError("blocked");
  return p.slice(0, maxLen);
}

/** Line e koto jon age ache. */
const queueLength = () => waiting;

/**
 * Chhobi banay. { buf, provider } dey. Shob provider fail korle ImageGenError.
 * size: area 768x768 er moddhe rakho (free provider er limit).
 */
function generate(prompt, { width = 768, height = 768, seed } = {}) {
  const clean = cleanPrompt(prompt, 900);
  seed ??= Math.floor(Math.random() * 1e9);
  waiting += 1;
  const job = chain.then(async () => {
    let lastErr;
    for (const p of providers) {
      const wait = (lastRun.get(p.name) || 0) + p.gapMs - Date.now();
      if (wait > 0) {
        // Free provider er jonno opekkha. Onek beshi hole porer jon ke try kori na, ei ta-i opekkha kori.
        await sleep(wait);
      }
      try {
        lastRun.set(p.name, Date.now());
        let buf;
        try {
          buf = await p.run(clean, { width, height, seed });
        } catch (e) {
          // Shesh provider e server error (5xx) hole limit mene opekkha kore ekbar abar try
          if (!(e.status >= 500 && p === providers[providers.length - 1])) throw e;
          console.error(`[image] ${p.name} ${e.message}, ekbar abar try korchi`);
          await sleep(p.gapMs);
          lastRun.set(p.name, Date.now());
          buf = await p.run(clean, { width, height, seed: seed + 1 });
        }
        console.log(`[image] ${p.name} OK ${buf.length} bytes`);
        return { buf, provider: p.name };
      } catch (e) {
        lastErr = e;
        lastRun.set(p.name, Date.now());
        console.error(`[image] ${p.name} fail: ${e.message}`);
      }
    }
    throw lastErr?.code === "rate" ? new ImageGenError("rate") : new ImageGenError("fail", lastErr?.message);
  });
  // Ekta fail holeo line thambe na
  chain = job.catch(() => {}).finally(() => (waiting -= 1));
  return job;
}

function errorText(e) {
  switch (e?.code) {
    case "empty": return "✏️ Ki banabo seta likho to!";
    case "blocked": return "🙅 Ei dhoroner chhobi banai na. Onno kichu chao 😇";
    case "rate": return "🥵 Chhobi er server ekhon onek busy. 1-2 minute por abar try koro.";
    default: return "😵 Chhobi ta banate parlam na (server shara dilo na). Ektu por abar try koro.";
  }
}

const providerNames = () => providers.map((p) => p.name);

module.exports = { generate, cleanPrompt, queueLength, errorText, ImageGenError, providerNames, isImage };
