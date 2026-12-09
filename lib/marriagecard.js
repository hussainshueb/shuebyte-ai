// /marriage er biyer card (invitation) banay: 2 jon er profile pic + naam + date/venue/menu -> PNG Buffer
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const W = 1080;
const H = 1350;
const SERIF = '"DejaVu Serif", Georgia, "Times New Roman", serif';
const SANS = '"DejaVu Sans", "Segoe UI", Arial, sans-serif';
const GOLD = "#b8862b";
const GOLD_LIGHT = "#e7c46b";
const MAROON = "#7a1631";
const INK = "#4a2a1c";

const noEmoji = (s) => String(s || "").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim();
// Server er font e Bangla horof nai
const latin = (s) => noEmoji(s).replace(/[ঀ-৿]+/g, "").replace(/\s+/g, " ").trim();

function goldGradient(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, "#8a5a12");
  g.addColorStop(0.35, GOLD_LIGHT);
  g.addColorStop(0.65, GOLD);
  g.addColorStop(1, "#8a5a12");
  return g;
}

function background(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#fffaf1");
  g.addColorStop(1, "#f5e6cc");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Naram alo
  const r = ctx.createRadialGradient(W / 2, 470, 60, W / 2, 470, 700);
  r.addColorStop(0, "rgba(255,255,255,0.9)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, W, H);
  // Halka mandala pattern
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    ctx.save();
    ctx.translate(W / 2, 470);
    ctx.rotate((i * Math.PI) / 12);
    ctx.beginPath();
    ctx.ellipse(0, -330, 60, 150, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function petal(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.35, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.35, 0, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function flower(ctx, x, y, size) {
  for (let i = 0; i < 8; i++) petal(ctx, x, y, size, (i * Math.PI) / 4, i % 2 ? "#d9a441" : "#c0392b");
  ctx.beginPath();
  ctx.arc(x, y, size * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = GOLD_LIGHT;
  ctx.fill();
}

function corner(ctx, x, y, sx, sy) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = goldGradient(ctx, 0, 0, 160, 160);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(0, 0, 150, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, 120);
  ctx.quadraticCurveTo(18, 18, 120, 18);
  ctx.stroke();
  for (let i = 0; i < 5; i++) petal(ctx, 30 + i * 24, 30 + (4 - i) * 0, 26, Math.PI / 4 + i * 0.25, i % 2 ? "rgba(192,57,43,0.75)" : "rgba(217,164,65,0.85)");
  flower(ctx, 30, 30, 26);
  ctx.restore();
}

function frame(ctx) {
  ctx.strokeStyle = goldGradient(ctx, 0, 0, W, H);
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, W - 108, H - 108);
  corner(ctx, 54, 54, 1, 1);
  corner(ctx, W - 54, 54, -1, 1);
  corner(ctx, 54, H - 54, 1, -1);
  corner(ctx, W - 54, H - 54, -1, -1);
}

function divider(ctx, y, w = 360) {
  const x0 = W / 2 - w / 2;
  ctx.strokeStyle = goldGradient(ctx, x0, y, x0 + w, y);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(W / 2 - 22, y);
  ctx.moveTo(W / 2 + 22, y);
  ctx.lineTo(x0 + w, y);
  ctx.stroke();
  ctx.save();
  ctx.translate(W / 2, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = GOLD;
  ctx.fillRect(-8, -8, 16, 16);
  ctx.restore();
}

function initials(name) {
  const c = createCanvas(400, 400);
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 400, 400);
  g.addColorStop(0, "#c0392b");
  g.addColorStop(1, MAROON);
  x.fillStyle = g;
  x.fillRect(0, 0, 400, 400);
  x.fillStyle = "#fff";
  x.font = `bold 170px ${SERIF}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  const ini = (latin(name) || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  x.fillText(ini || "?", 200, 210);
  return c;
}

function avatar(ctx, img, cx, cy, r) {
  ctx.save();
  ctx.shadowColor = "rgba(122,22,49,0.35)";
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 16, 0, Math.PI * 2);
  ctx.fillStyle = goldGradient(ctx, cx - r, cy - r, cx + r, cy + r);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = "#fffaf1";
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const s = Math.max((2 * r) / img.width, (2 * r) / img.height);
  ctx.drawImage(img, cx - (img.width * s) / 2, cy - (img.height * s) / 2, img.width * s, img.height * s);
  ctx.restore();
}

function rings(ctx, cx, cy) {
  ctx.lineWidth = 9;
  ctx.strokeStyle = goldGradient(ctx, cx - 50, cy - 30, cx + 50, cy + 30);
  ctx.beginPath();
  ctx.arc(cx - 17, cy, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 17, cy, 30, 0, Math.PI * 2);
  ctx.stroke();
  // Diamond
  ctx.fillStyle = "#e8f4ff";
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 17, cy - 52);
  ctx.lineTo(cx - 5, cy - 40);
  ctx.lineTo(cx - 17, cy - 28);
  ctx.lineTo(cx - 29, cy - 40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function fit(ctx, text, maxW, size, style) {
  let s = size;
  do {
    ctx.font = `${style} ${s}px ${SERIF}`;
    s -= 2;
  } while (ctx.measureText(text).width > maxW && s > 20);
  let t = text;
  while (ctx.measureText(t).width > maxW && t.length > 3) t = t.slice(0, -2);
  return t === text ? t : t.trim() + "…";
}

function center(ctx, text, y, font, color, spacing = 0) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(text, W / 2, y);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

/** Naam ta avatar er niche: 1 line e na dhorle 2 line e bhag kore. */
function nameBlock(ctx, name, cx) {
  const maxW = 310;
  ctx.textAlign = "center";
  ctx.fillStyle = MAROON;
  ctx.font = `bold 46px ${SERIF}`;
  if (ctx.measureText(name).width <= maxW) return ctx.fillText(name, cx, 700);
  const words = name.split(" ");
  let best = [name, ""];
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(" "), l2 = words.slice(i).join(" ");
    if (Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) < Math.max(ctx.measureText(best[0]).width, ctx.measureText(best[1] || "").width)) best = [l1, l2];
  }
  ctx.fillText(fit(ctx, best[0], maxW, 40, "bold"), cx, 690);
  if (best[1]) ctx.fillText(fit(ctx, best[1], maxW, 40, "bold"), cx, 736);
}

/**
 * a, b: { name, avatar (Buffer|null) }
 * info: { date, time, venue, menu, note }
 */
async function makeMarriageCard(a, b, info) {
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  ctx.textBaseline = "alphabetic";
  background(ctx);
  frame(ctx);

  center(ctx, "WEDDING INVITATION", 168, `bold 30px ${SANS}`, GOLD, 8);
  divider(ctx, 196);
  center(ctx, "Together with their families", 250, `italic 32px ${SERIF}`, INK);

  // Duijon er chhobi
  const load = async (u) => {
    try {
      if (u.avatar) return await loadImage(u.avatar);
    } catch {}
    return initials(u.name);
  };
  const [ia, ib] = await Promise.all([load(a), load(b)]);
  avatar(ctx, ia, 290, 470, 150);
  avatar(ctx, ib, W - 290, 470, 150);
  rings(ctx, W / 2, 480);

  // Naam
  const na = latin(a.name) || "Bor";
  const nb = latin(b.name) || "Kone";
  nameBlock(ctx, na, 290);
  nameBlock(ctx, nb, W - 290);
  center(ctx, "&", 700, `italic 72px ${SERIF}`, GOLD);

  center(ctx, "request the honour of your presence", 800, `italic 32px ${SERIF}`, INK);
  center(ctx, "at the celebration of their marriage", 842, `italic 32px ${SERIF}`, INK);
  divider(ctx, 880, 520);

  // Date / time
  ctx.fillStyle = MAROON;
  ctx.textAlign = "center";
  ctx.fillText(fit(ctx, latin(info.date).toUpperCase() || "SOON", 820, 46, "bold"), W / 2, 950);
  center(ctx, latin(info.time) || "Sondha 7 ta", 1000, `30px ${SANS}`, INK, 2);

  // Venue, menu
  ctx.fillStyle = INK;
  ctx.fillText(fit(ctx, `Venue: ${latin(info.venue) || "Group chat er majhkhane"}`, 860, 32, "bold"), W / 2, 1068);
  ctx.fillStyle = GOLD;
  ctx.fillText(fit(ctx, `Menu: ${latin(info.menu) || "Kacchi, borhani, firni"}`, 860, 30, "italic"), W / 2, 1116);
  if (latin(info.note)) {
    ctx.fillStyle = INK;
    ctx.fillText(fit(ctx, latin(info.note), 860, 28, "italic"), W / 2, 1162);
  }

  divider(ctx, 1210, 300);
  center(ctx, "100% FICTIONAL · JUST FOR FUN · SHUEBYTE AI", 1258, `19px ${SANS}`, "rgba(74,42,28,0.7)", 1);

  return c.toBuffer("image/png");
}

module.exports = { makeMarriageCard };
