// Love Test poster banay: 2 jon er profile pic + percent + comment -> PNG Buffer
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const W = 1200;
const H = 800;
const FONT = '"Segoe UI", "Arial", "DejaVu Sans", sans-serif';
const SERIF = '"Georgia", "Times New Roman", "DejaVu Serif", serif';

// Percent onujayi rong (kom = thanda neel/beguni, beshi = gaar golapi/lal)
function theme(p) {
  if (p >= 80) return { bg: ["#3a0418", "#8e0e3a", "#ff3d6e"], accent: "#ff4f81", glow: "#ff9ab5" };
  if (p >= 50) return { bg: ["#2a0630", "#7a1257", "#ff5c8a"], accent: "#ff6fa0", glow: "#ffb3cc" };
  if (p >= 30) return { bg: ["#1a0b33", "#4b1d6b", "#b04fc7"], accent: "#c77dff", glow: "#e0c3ff" };
  return { bg: ["#0b1026", "#1f2a5a", "#4a5fa8"], accent: "#7f9cff", glow: "#c8d4ff" };
}

function heartPath(ctx, cx, cy, size) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.9);
  ctx.bezierCurveTo(cx - s * 1.6, cy - s * 0.1, cx - s * 0.9, cy - s * 1.3, cx, cy - s * 0.45);
  ctx.bezierCurveTo(cx + s * 0.9, cy - s * 1.3, cx + s * 1.6, cy - s * 0.1, cx, cy + s * 0.9);
  ctx.closePath();
}

// Seed diye random, jate eki juti te eki design ashe
function rng(seed) {
  let x = seed || 1;
  return () => ((x = (x * 1103515245 + 12345) >>> 0) / 2 ** 32);
}

function drawBackground(ctx, t, seed) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, t.bg[0]);
  g.addColorStop(0.55, t.bg[1]);
  g.addColorStop(1, t.bg[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Majhkhane naram alo
  const r = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 650);
  r.addColorStop(0, "rgba(255,255,255,0.18)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, W, H);

  // Bhaste thaka choto choto heart (bokeh)
  const rand = rng(seed);
  for (let i = 0; i < 38; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const s = 10 + rand() * 46;
    ctx.save();
    ctx.globalAlpha = 0.05 + rand() * 0.18;
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 0.8);
    ctx.fillStyle = rand() > 0.5 ? "#ffffff" : t.glow;
    heartPath(ctx, 0, 0, s);
    ctx.fill();
    ctx.restore();
  }

  // Sparkle dots
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.2 + rand() * 0.6;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(rand() * W, rand() * H, rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function initialsAvatar(name, color) {
  const c = createCanvas(400, 400);
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 400, 400);
  g.addColorStop(0, color);
  g.addColorStop(1, "#2b0a2e");
  x.fillStyle = g;
  x.fillRect(0, 0, 400, 400);
  x.fillStyle = "#fff";
  x.font = `bold 180px ${FONT}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  const ini = (name || "?").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  x.fillText(ini || "?", 200, 210);
  return c;
}

function drawAvatar(ctx, img, cx, cy, r, t) {
  // Bahirer glow
  ctx.save();
  ctx.shadowColor = t.glow;
  ctx.shadowBlur = 45;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  const ring = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  ring.addColorStop(0, "#ffffff");
  ring.addColorStop(0.5, t.accent);
  ring.addColorStop(1, "#ffd166");
  ctx.fillStyle = ring;
  ctx.fill();
  ctx.restore();

  // Majhe sada border
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();

  // Chhobi (cover fit)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const s = Math.max((2 * r) / img.width, (2 * r) / img.height);
  const w = img.width * s;
  const h = img.height * s;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
}

function fitText(ctx, text, maxW, size, weight = "bold", family = FONT) {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${family}`;
    s -= 2;
  } while (ctx.measureText(text).width > maxW && s > 18);
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
  return t + "…";
}

function drawPill(ctx, x, y, w, h, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/**
 * @param {{name:string, avatar?:Buffer|string}} a
 * @param {{name:string, avatar?:Buffer|string}} b
 * @param {number} percent 0-100
 * @param {string} comment emoji chara choto line
 * @returns {Promise<Buffer>} PNG
 */
async function makeLoveCard(a, b, percent, comment) {
  const t = theme(percent);
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  const seed = [...(a.name + b.name)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

  drawBackground(ctx, t, seed);

  // Title
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = `600 22px ${FONT}`;
  ctx.letterSpacing = "8px";
  ctx.fillText("SHUEBYTE AI PRESENTS", W / 2, 70);
  ctx.letterSpacing = "0px";
  ctx.save();
  ctx.shadowColor = t.glow;
  ctx.shadowBlur = 25;
  ctx.fillStyle = "#fff";
  ctx.font = `italic bold 78px ${SERIF}`;
  ctx.fillText("Love Test", W / 2, 150);
  ctx.restore();

  // Avatar load (na pele naamer initials)
  const load = async (u, col) => {
    try {
      if (u.avatar) return await loadImage(u.avatar);
    } catch {}
    return initialsAvatar(u.name, col);
  };
  const [ia, ib] = await Promise.all([load(a, "#ff5c8a"), load(b, "#7f5cff")]);

  const R = 150;
  const AY = 395;
  const AX = 270;
  const BX = W - 270;

  // Duijon ke jora dotted line
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 4;
  ctx.setLineDash([4, 14]);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(AX + R + 25, AY);
  ctx.lineTo(BX - R - 25, AY);
  ctx.stroke();
  ctx.restore();

  drawAvatar(ctx, ia, AX, AY, R, t);
  drawAvatar(ctx, ib, BX, AY, R, t);

  // Majher boro heart + percent
  ctx.save();
  ctx.shadowColor = t.accent;
  ctx.shadowBlur = 60;
  const hg = ctx.createLinearGradient(W / 2 - 120, AY - 120, W / 2 + 120, AY + 120);
  hg.addColorStop(0, "#ff8fab");
  hg.addColorStop(1, percent >= 30 ? "#e0114f" : "#6b5bd6");
  ctx.fillStyle = hg;
  heartPath(ctx, W / 2, AY + 8, 230);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 5;
  heartPath(ctx, W / 2, AY + 8, 230);
  ctx.stroke();

  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 76px ${FONT}`;
  ctx.fillText(`${percent}%`, W / 2, AY - 4);

  // Naam
  ctx.textBaseline = "alphabetic";
  for (const [u, x] of [[a, AX], [b, BX]]) {
    const n = fitText(ctx, u.name, 330, 40);
    const tw = Math.min(ctx.measureText(n).width + 50, 360);
    drawPill(ctx, x - tw / 2, AY + R + 30, tw, 58, "rgba(0,0,0,0.30)");
    ctx.fillStyle = "#fff";
    ctx.fillText(n, x, AY + R + 72);
  }

  // Progress bar
  const bx = 250;
  const bw = W - 500;
  const by = 668;
  drawPill(ctx, bx, by, bw, 22, "rgba(255,255,255,0.18)");
  if (percent > 0) {
    const pg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    pg.addColorStop(0, "#ffd166");
    pg.addColorStop(1, t.accent);
    drawPill(ctx, bx, by, Math.max(22, (bw * percent) / 100), 22, pg);
  }

  // Comment
  ctx.fillStyle = "#fff";
  ctx.font = `italic 600 34px ${FONT}`;
  ctx.fillText(fitText(ctx, `“${comment}”`, W - 200, 34, "italic 600"), W / 2, 748);

  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = `500 18px ${FONT}`;
  ctx.fillText("made by Shueb", W / 2, 784);

  return canvas.encode("png");
}

module.exports = { makeLoveCard };
