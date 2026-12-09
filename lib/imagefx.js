// Canvas diye chhobi er kaj (kono AI service lage na): enhance, sticker, wanted poster, movie poster, logo.
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const FONT = '"DejaVu Sans", "Segoe UI", Arial, sans-serif';
const SERIF = '"DejaVu Serif", Georgia, "Times New Roman", serif';
const noEmoji = (s) => String(s || "").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim();
// Server er font e Bangla horof nai, tai chhobir upor lekhar age Bangla horof bad dei
const latinOnly = (s) => noEmoji(s).replace(/[ঀ-৿]+/g, "").replace(/\s+/g, " ").trim();

function wrap(ctx, text, maxW) {
  const words = String(text).split(" ");
  const lines = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

/** Lekha boro theke choto kore jotokkhon na maxLines e fit kore. */
function fitLines(ctx, text, maxW, maxLines, size, minSize, weight, family) {
  for (let s = size; s >= minSize; s -= 2) {
    ctx.font = `${weight} ${s}px ${family}`;
    const lines = wrap(ctx, text, maxW);
    if (lines.length <= maxLines) return { lines, size: s };
  }
  ctx.font = `${weight} ${minSize}px ${family}`;
  return { lines: wrap(ctx, text, maxW).slice(0, maxLines), size: minSize };
}

// ---------- Enhance: boro kora + sharp + color/contrast thik ----------
function clamp(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Chhobi ke porishkar kore: choto hole 2x boro (max 1600px), auto-levels (contrast), halka saturation,
 * ar unsharp-mask diye sharp. Shob local, kono AI na.
 */
async function enhance(buf) {
  const img = await loadImage(buf);
  const target = Math.min(1600, Math.max(img.width, img.height) * 2);
  const scale = Math.max(1, target / Math.max(img.width, img.height));
  const W = Math.round(img.width * scale);
  const H = Math.round(img.height * scale);
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, W, H);
  const id = ctx.getImageData(0, 0, W, H);
  const d = id.data;
  const n = W * H;

  // 1) Auto levels: 0.5% andhokar ar 0.5% ujjol pixel bad diye range ta 0-255 e tene dei
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) hist[(d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8]++;
  let lo = 0, hi = 255, acc = 0;
  const cut = n * 0.005;
  while (lo < 255 && (acc += hist[lo]) < cut) lo++;
  acc = 0;
  while (hi > 0 && (acc += hist[hi]) < cut) hi--;
  if (hi - lo < 30) { lo = 0; hi = 255; }
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) lut[v] = clamp(((v - lo) * 255) / (hi - lo));

  // 2) Levels + halka saturation boost
  const SAT = 1.12;
  for (let i = 0; i < d.length; i += 4) {
    const r = lut[d[i]], g = lut[d[i + 1]], b = lut[d[i + 2]];
    const gray = (r * 77 + g * 150 + b * 29) >> 8;
    d[i] = clamp(gray + (r - gray) * SAT);
    d[i + 1] = clamp(gray + (g - gray) * SAT);
    d[i + 2] = clamp(gray + (b - gray) * SAT);
  }

  // 3) Unsharp mask (3x3 box blur er shathe tulona kore edge gula tikkho kori)
  const src = new Uint8ClampedArray(d);
  const AMT = scale > 1 ? 0.9 : 0.6;
  const row = W * 4;
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * row + x * 4;
      for (let ch = 0; ch < 3; ch++) {
        const k = i + ch;
        const blur =
          (src[k - row - 4] + src[k - row] + src[k - row + 4] +
            src[k - 4] + src[k] + src[k + 4] +
            src[k + row - 4] + src[k + row] + src[k + row + 4]) / 9;
        d[k] = clamp(src[k] + (src[k] - blur) * AMT);
      }
    }
  }
  ctx.putImageData(id, 0, 0);
  return { buf: c.toBuffer("image/jpeg", 92), width: W, height: H, upscaled: scale > 1 };
}

// ---------- Sticker: transparent PNG ----------
function strokeText(ctx, text, x, y, fill = "#fff", stroke = "#000", lw = 10) {
  ctx.lineJoin = "round";
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/**
 * 512x512 transparent PNG sticker. photo dile gol kore kete shada border dey, text dile niche boro lekha.
 */
async function sticker({ text = "", photo = null }) {
  const S = 512;
  const c = createCanvas(S, S);
  const ctx = c.getContext("2d");
  const label = latinOnly(text).toUpperCase().slice(0, 60);
  if (photo) {
    const img = await loadImage(photo);
    const r = label ? 175 : 215;
    const cx = S / 2, cy = label ? 200 : S / 2;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    const sc = Math.max((r * 2) / img.width, (r * 2) / img.height);
    ctx.drawImage(img, cx - (img.width * sc) / 2, cy - (img.height * sc) / 2, img.width * sc, img.height * sc);
    ctx.restore();
  }
  if (label) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const area = photo ? { top: 400, h: 100, lines: 2 } : { top: 40, h: 432, lines: 5 };
    const { lines, size } = fitLines(ctx, label, S - 70, area.lines, photo ? 56 : 110, 26, "bold", FONT);
    const lh = size * 1.1;
    let y = area.top + area.h / 2 - ((lines.length - 1) * lh) / 2;
    const colors = ["#ffe14d", "#ffffff", "#7dffb2", "#ff8fd1", "#8fd3ff"];
    const fill = colors[Math.floor(Math.random() * colors.length)];
    for (const l of lines) {
      strokeText(ctx, l, S / 2, y, fill, "#111", Math.max(8, size / 5));
      y += lh;
    }
  }
  return c.toBuffer("image/png");
}

// ---------- Wanted poster ----------
async function wantedPoster({ photo, name, crime, reward }) {
  const W = 800, H = 1100;
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  // Purono kagoj
  const g = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 750);
  g.addColorStop(0, "#f3dfb0");
  g.addColorStop(1, "#b98b4e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = `rgba(90,55,20,${Math.random() * 0.08})`;
    ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  ctx.strokeStyle = "#5a3612";
  ctx.lineWidth = 10;
  ctx.strokeRect(25, 25, W - 50, H - 50);
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  ctx.fillStyle = "#3b220a";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `bold 140px ${SERIF}`;
  ctx.fillText("WANTED", W / 2, 190);
  const sub = fitLines(ctx, "DEAD OR ALIVE (preferably with snacks)", W - 140, 1, 34, 20, "bold", SERIF);
  ctx.font = `bold ${sub.size}px ${SERIF}`;
  ctx.fillText(sub.lines[0], W / 2, 240);

  // Chhobi
  const px = 130, py = 270, pw = W - 260, ph = 470;
  ctx.fillStyle = "#2b1a08";
  ctx.fillRect(px - 8, py - 8, pw + 16, ph + 16);
  if (photo) {
    const img = await loadImage(photo);
    const sc = Math.max(pw / img.width, ph / img.height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();
    ctx.filter = "sepia(0.85) contrast(1.1)";
    ctx.drawImage(img, px + (pw - img.width * sc) / 2, py + (ph - img.height * sc) / 2, img.width * sc, img.height * sc);
    ctx.restore();
    ctx.filter = "none";
    // Sepia filter na cholle halka badami rong
    ctx.fillStyle = "rgba(150,95,35,0.25)";
    ctx.fillRect(px, py, pw, ph);
  } else {
    ctx.fillStyle = "#c9a46a";
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = "#3b220a";
    ctx.font = `bold 200px ${SERIF}`;
    ctx.fillText("?", W / 2, py + ph / 2 + 70);
  }

  ctx.fillStyle = "#3b220a";
  const nm = latinOnly(name).toUpperCase() || "UNKNOWN";
  let r = fitLines(ctx, nm, W - 140, 1, 72, 34, "bold", SERIF);
  ctx.font = `bold ${r.size}px ${SERIF}`;
  ctx.fillText(r.lines[0], W / 2, 830);

  r = fitLines(ctx, "Crime: " + latinOnly(crime), W - 160, 3, 34, 22, "italic", SERIF);
  ctx.font = `italic ${r.size}px ${SERIF}`;
  r.lines.forEach((l, i) => ctx.fillText(l, W / 2, 885 + i * r.size * 1.25));

  ctx.font = `bold 46px ${SERIF}`;
  const rw = latinOnly(reward) || "1 plate kacchi";
  r = fitLines(ctx, "REWARD: " + rw, W - 140, 1, 46, 26, "bold", SERIF);
  ctx.font = `bold ${r.size}px ${SERIF}`;
  ctx.fillText(r.lines[0], W / 2, 1035);
  return c.toBuffer("image/jpeg", 90);
}

// ---------- Movie poster: AI art er upor title, tagline, credit ----------
async function moviePoster({ art, title, tagline, credit = "A SHUEBYTE AI PRODUCTION" }) {
  const img = await loadImage(art);
  const W = 720, H = 1280;
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  const sc = Math.max(W / img.width, H / img.height);
  ctx.drawImage(img, (W - img.width * sc) / 2, (H - img.height * sc) / 2, img.width * sc, img.height * sc);
  // Upore-niche andhokar, jate lekha pora jay
  let g = ctx.createLinearGradient(0, 0, 0, 300);
  g.addColorStop(0, "rgba(0,0,0,0.75)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 300);
  g = ctx.createLinearGradient(0, H - 480, 0, H);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.92)");
  ctx.fillStyle = g;
  ctx.fillRect(0, H - 480, W, 480);

  ctx.textAlign = "center";
  ctx.fillStyle = "#e8e8e8";
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(latinOnly(credit).toUpperCase().slice(0, 50), W / 2, 60);
  let r = fitLines(ctx, latinOnly(tagline), W - 100, 2, 30, 20, "italic", SERIF);
  ctx.font = `italic ${r.size}px ${SERIF}`;
  r.lines.forEach((l, i) => ctx.fillText(l, W / 2, 110 + i * r.size * 1.3));

  const t = latinOnly(title).toUpperCase() || "UNTITLED";
  r = fitLines(ctx, t, W - 80, 2, 96, 40, "bold", SERIF);
  ctx.font = `bold ${r.size}px ${SERIF}`;
  ctx.shadowColor = "rgba(0,0,0,0.9)";
  ctx.shadowBlur = 20;
  const lh = r.size * 1.05;
  const baseY = H - 190 - (r.lines.length - 1) * lh;
  const tg = ctx.createLinearGradient(0, baseY - r.size, 0, baseY + lh * r.lines.length);
  tg.addColorStop(0, "#fff6d5");
  tg.addColorStop(1, "#f2b33d");
  ctx.fillStyle = tg;
  r.lines.forEach((l, i) => ctx.fillText(l, W / 2, baseY + i * lh));
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#bdbdbd";
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText("COMING SOON TO A GROUP CHAT NEAR YOU", W / 2, H - 90);
  ctx.font = `14px ${FONT}`;
  ctx.fillText("STARRING THE GROUP MEMBERS  ·  DIRECTED BY SHUEBYTE AI  ·  WRITTEN BY GEMINI", W / 2, H - 55);
  return c.toBuffer("image/jpeg", 90);
}

// ---------- Logo: AI icon + nicher naam ----------
async function logoCard({ icon, name, slogan = "" }) {
  const W = 900, H = 900;
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  const img = await loadImage(icon);
  const box = 560;
  const sc = Math.min(box / img.width, box / img.height);
  ctx.drawImage(img, (W - img.width * sc) / 2, 50 + (box - img.height * sc) / 2, img.width * sc, img.height * sc);
  ctx.textAlign = "center";
  ctx.fillStyle = "#151515";
  const nm = latinOnly(name) || "Brand";
  let r = fitLines(ctx, nm, W - 120, 1, 104, 40, "bold", FONT);
  ctx.font = `bold ${r.size}px ${FONT}`;
  ctx.fillText(r.lines[0], W / 2, 740);
  if (slogan) {
    r = fitLines(ctx, latinOnly(slogan), W - 160, 1, 34, 20, "normal", FONT);
    ctx.fillStyle = "#666";
    ctx.font = `${r.size}px ${FONT}`;
    ctx.fillText(r.lines[0], W / 2, 810);
  }
  return c.toBuffer("image/png");
}

module.exports = { enhance, sticker, wantedPoster, moviePoster, logoCard, latinOnly };
