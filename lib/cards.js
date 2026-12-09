// Level-up, coin/wallet ar profile er banner (PNG) banay.
// Messenger e pathanor jonno sendCard() ar profile pic ana-r jonno profilePic() o ekhane.
const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const FONT = '"Segoe UI", "Arial", "DejaVu Sans", sans-serif';
const SERIF = '"Georgia", "Times New Roman", "DejaVu Serif", serif';
const TMP_DIR = path.join(__dirname, "..", "tmp");

const noEmoji = (s) => String(s || "").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim();
const fmt = (n) => Number(n || 0).toLocaleString("en-US");

// ---------- Chhobi ana ----------
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
async function fetchImage(url, tag = "") {
  if (!url) {
    console.log(`[pic] ${tag}: link nai`);
    return null;
  }
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: "follow", headers: { "User-Agent": UA, Accept: "image/*" } });
    const type = res.headers.get("content-type") || "";
    if (!res.ok || !type.startsWith("image/")) {
      console.log(`[pic] ${tag}: HTTP ${res.status} ${type} <- ${url.slice(0, 80)}`);
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    console.log(`[pic] ${tag}: OK ${buf.length} bytes`);
    return buf;
  } catch (e) {
    console.log(`[pic] ${tag}: error ${e.message}`);
    return null;
  }
}

const picCache = new Map(); // userID -> { at, buf } (shudhu pawa chhobi cache hoy)
/** Profile pic er Buffer. Group info theke boro chhobi, na pele getUserInfo. */
async function profilePic(api, threadID, userID) {
  const id = String(userID);
  const c = picCache.get(id);
  if (c && Date.now() - c.at < 10 * 60_000) return c.buf;
  let buf = null;
  try {
    const info = await api.getThreadInfo(threadID);
    const u = (info?.userInfo || []).find((x) => String(x.id) === id);
    if (!u) console.log(`[pic] ${id}: group info te ei user nai (${(info?.userInfo || []).length} jon)`);
    buf = await fetchImage(u?.thumbSrc, `${id} group`);
  } catch (e) {
    console.log(`[pic] ${id}: getThreadInfo error ${e?.message || e}`);
  }
  if (!buf) {
    try {
      const u = await api.getUserInfo(id, true);
      buf = await fetchImage(u?.profilePicUrl, `${id} userInfo`);
    } catch (e) {
      console.log(`[pic] ${id}: getUserInfo error ${e?.message || e}`);
    }
  }
  if (buf) picCache.set(id, { at: Date.now(), buf });
  return buf;
}

/** PNG Buffer ke Messenger e attachment hisebe pathay. */
async function sendCard(api, threadID, png, body, mentionList = [], replyTo) {
  const { send } = require("./helpers");
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const file = path.join(TMP_DIR, `card-${Date.now()}-${Math.random().toString(36).slice(2)}.png`);
  fs.writeFileSync(file, png);
  const stream = fs.createReadStream(file);
  stream.on("close", () => fs.rm(file, { force: true }, () => {}));
  return send(api, threadID, body, { mentionList, attachment: stream, replyTo });
}

// ---------- Drawing helpers ----------
function rng(seed) {
  let x = seed >>> 0 || 1;
  return () => ((x = (x * 1103515245 + 12345) >>> 0) / 2 ** 32);
}
const seedOf = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function bg(ctx, W, H, colors, seed, { stars = 60, orbs = 10, orbColor = "#ffffff" } = {}) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const rand = rng(seed);
  for (let i = 0; i < orbs; i++) {
    const x = rand() * W, y = rand() * H, r = 60 + rand() * 180;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, orbColor + "33");
    rg.addColorStop(1, orbColor + "00");
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < stars; i++) {
    ctx.globalAlpha = 0.15 + rand() * 0.6;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(rand() * W, rand() * H, rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function initials(name, color) {
  const c = createCanvas(400, 400);
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 400, 400);
  g.addColorStop(0, color);
  g.addColorStop(1, "#1b1035");
  x.fillStyle = g;
  x.fillRect(0, 0, 400, 400);
  x.fillStyle = "#fff";
  x.font = `bold 170px ${FONT}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  const ini = noEmoji(name).split(/\s+/).map((w) => w[0] || "").slice(0, 2).join("").toUpperCase();
  x.fillText(ini || "?", 200, 210);
  return c;
}

async function loadAvatar(buf, name, color) {
  try {
    if (buf) return await loadImage(buf);
  } catch {}
  return initials(name, color);
}

function avatar(ctx, img, cx, cy, r, ringColors, glow) {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 40;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
  const ring = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  ringColors.forEach((c, i) => ring.addColorStop(i / (ringColors.length - 1), c));
  ctx.fillStyle = ring;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const s = Math.max((2 * r) / img.width, (2 * r) / img.height);
  ctx.drawImage(img, cx - (img.width * s) / 2, cy - (img.height * s) / 2, img.width * s, img.height * s);
  ctx.restore();
}

function pill(ctx, x, y, w, h, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(h / 2, w / 2));
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function panel(ctx, x, y, w, h, r = 28, fill = "rgba(255,255,255,0.08)", stroke = "rgba(255,255,255,0.18)") {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function fit(ctx, text, maxW, size, weight = "bold", family = FONT) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (ctx.measureText(text).width > maxW && s > 20) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${family}`;
  }
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
  return t + "…";
}

function bar(ctx, x, y, w, h, frac, c1, c2) {
  pill(ctx, x, y, w, h, "rgba(255,255,255,0.15)");
  const f = Math.max(0, Math.min(1, frac));
  if (f > 0) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.save();
    ctx.shadowColor = c2;
    ctx.shadowBlur = 18;
    pill(ctx, x, y, Math.max(h, w * f), h, g);
    ctx.restore();
  }
}

function coinIcon(ctx, cx, cy, r) {
  ctx.save();
  ctx.save();
  ctx.shadowColor = "#ffcc33";
  ctx.shadowBlur = 30;
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, "#fff3b0");
  g.addColorStop(0.5, "#ffc531");
  g.addColorStop(1, "#c77d00");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(140,80,0,0.6)";
  ctx.lineWidth = r * 0.08;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#8a5200";
  ctx.font = `900 ${Math.round(r * 1.05)}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("C", cx, cy + r * 0.05);
  ctx.restore();
}

function star(ctx, cx, cy, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function footer(ctx, W, H, text = "SHUEBYTE AI  •  made by Shueb") {
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = `600 16px ${FONT}`;
  ctx.letterSpacing = "3px";
  ctx.fillText(text, W / 2, H - 22);
  ctx.letterSpacing = "0px";
}

// ---------- 1) Level up ----------
/**
 * @param {{name, avatar, level, prevLevel, title, xp, xpCur, xpNext, bonus}} d
 */
async function makeLevelUpCard(d) {
  const W = 1200, H = 560;
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  bg(ctx, W, H, ["#0f0c29", "#302b63", "#24243e"], seedOf(d.name + d.level), { orbColor: "#8be9fd", orbs: 8 });

  // Konfetti
  const rand = rng(seedOf(d.name) + d.level);
  const COLORS = ["#ff6b9d", "#ffd166", "#06d6a0", "#8be9fd", "#c77dff"];
  for (let i = 0; i < 55; i++) {
    ctx.save();
    ctx.translate(rand() * W, rand() * H);
    ctx.rotate(rand() * Math.PI);
    ctx.globalAlpha = 0.35 + rand() * 0.5;
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.fillRect(-6, -2.5, 12, 5);
    ctx.restore();
  }

  const img = await loadAvatar(d.avatar, d.name, "#7f5cff");
  avatar(ctx, img, 230, 250, 150, ["#8be9fd", "#c77dff", "#ff6b9d"], "#8be9fd");

  // Level badge avatar er niche
  ctx.save();
  ctx.shadowColor = "#ffd166";
  ctx.shadowBlur = 20;
  pill(ctx, 160, 375, 140, 52, "#ffd166");
  ctx.restore();
  ctx.fillStyle = "#3a2300";
  ctx.font = `900 28px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`LV ${d.level}`, 230, 402);

  const X = 440;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.save();
  ctx.shadowColor = "#c77dff";
  ctx.shadowBlur = 30;
  const tg = ctx.createLinearGradient(X, 0, X + 560, 0);
  tg.addColorStop(0, "#ffffff");
  tg.addColorStop(0.6, "#8be9fd");
  tg.addColorStop(1, "#ff9ad5");
  ctx.fillStyle = tg;
  ctx.font = `italic 900 96px ${FONT}`;
  ctx.fillText("LEVEL UP!", X, 140);
  ctx.restore();
  star(ctx, X + 575, 70, 26, "#ffd166");
  star(ctx, X + 625, 115, 14, "#ff9ad5");

  ctx.fillStyle = "#fff";
  ctx.fillText(fit(ctx, noEmoji(d.name), 700, 44), X, 205);

  // Level change
  ctx.font = `bold 40px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  const from = `Lv ${d.prevLevel}`;
  ctx.fillText(from, X, 270);
  const fw = ctx.measureText(from).width;
  ctx.fillStyle = "#ffd166";
  ctx.fillText("  →  ", X + fw, 270);
  const aw = ctx.measureText("  →  ").width;
  ctx.fillStyle = "#fff";
  ctx.font = `900 48px ${FONT}`;
  ctx.fillText(`Lv ${d.level}`, X + fw + aw, 272);

  // Title
  const title = noEmoji(d.title);
  ctx.font = `600 26px ${FONT}`;
  const tw = ctx.measureText(title).width + 44;
  pill(ctx, X, 298, tw, 46, "rgba(199,125,255,0.25)", "rgba(199,125,255,0.8)");
  ctx.fillStyle = "#f1e4ff";
  ctx.fillText(title, X + 22, 330);

  // XP bar
  ctx.font = `600 22px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillText(`XP ${fmt(d.xp)} / ${fmt(d.xpNext)}`, X, 392);
  ctx.textAlign = "right";
  ctx.fillText(`Next: Lv ${d.level + 1}`, X + 680, 392);
  ctx.textAlign = "left";
  bar(ctx, X, 406, 680, 22, (d.xp - d.xpCur) / (d.xpNext - d.xpCur), "#06d6a0", "#8be9fd");

  // Bonus
  if (d.bonus) {
    pill(ctx, X, 446, 250, 44, "rgba(255,209,102,0.18)", "rgba(255,209,102,0.7)");
    coinIcon(ctx, X + 26, 468, 15);
    ctx.fillStyle = "#ffe29a";
    ctx.font = `bold 22px ${FONT}`;
    ctx.textBaseline = "middle";
    ctx.fillText(`+${fmt(d.bonus)} coin bonus`, X + 52, 469);
  }
  footer(ctx, W, H);
  return c.encode("png");
}

// ---------- 2) Coin / wallet / daily ----------
/**
 * @param {{name, avatar, coins, gained?, streak?, rankPos?, mode: "wallet"|"daily"}} d
 */
async function makeCoinCard(d) {
  const W = 1200, H = 520;
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  bg(ctx, W, H, ["#1a1200", "#3d2a00", "#6b4500"], seedOf(d.name + d.coins), { orbColor: "#ffcc33", orbs: 9 });

  // Pichone bhasha coin
  const rand = rng(seedOf(d.name));
  for (let i = 0; i < 14; i++) {
    ctx.globalAlpha = 0.12 + rand() * 0.15;
    coinIcon(ctx, rand() * W, rand() * H, 10 + rand() * 24);
  }
  ctx.globalAlpha = 1;

  const img = await loadAvatar(d.avatar, d.name, "#ffb703");
  avatar(ctx, img, 200, 230, 120, ["#fff3b0", "#ffc531", "#c77d00"], "#ffcc33");
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#fff";
  ctx.fillText(fit(ctx, noEmoji(d.name), 320, 32), 200, 410);
  if (d.rankPos) {
    ctx.font = `600 20px ${FONT}`;
    ctx.fillStyle = "#ffe29a";
    ctx.fillText(`Group e #${d.rankPos} boro lok`, 200, 445);
  }

  const X = 400;
  panel(ctx, X, 50, 750, 400, 32, "rgba(0,0,0,0.25)", "rgba(255,204,51,0.45)");
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffe29a";
  ctx.font = `700 24px ${FONT}`;
  ctx.letterSpacing = "6px";
  ctx.fillText(d.mode === "daily" ? "DAILY REWARD" : "WALLET", X + 50, 110);
  ctx.letterSpacing = "0px";

  if (d.mode === "daily") {
    ctx.save();
    ctx.shadowColor = "#ffcc33";
    ctx.shadowBlur = 30;
    ctx.fillStyle = "#fff";
    ctx.font = `900 110px ${FONT}`;
    ctx.fillText(`+${fmt(d.gained)}`, X + 50, 230);
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.font = `600 28px ${FONT}`;
    ctx.fillText(`Ekhon wallet e: ${fmt(d.coins)} coin`, X + 52, 285);
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText("Balance", X + 52, 160);
    ctx.save();
    ctx.shadowColor = "#ffcc33";
    ctx.shadowBlur = 30;
    ctx.fillStyle = "#fff";
    ctx.fillText(fit(ctx, fmt(d.coins), 520, 110, "900"), X + 50, 270);
    ctx.restore();
  }
  coinIcon(ctx, X + 640, 200, 70);

  // Streak
  if (d.streak) {
    const days = Math.min(d.streak, 7);
    ctx.fillStyle = "#ffe29a";
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText(`Streak: ${d.streak} din`, X + 52, 345);
    for (let i = 0; i < 7; i++) {
      const on = i < days;
      pill(ctx, X + 52 + i * 92, 365, 80, 30, on ? "#ffc531" : "rgba(255,255,255,0.12)");
      ctx.fillStyle = on ? "#3a2300" : "rgba(255,255,255,0.5)";
      ctx.font = `700 16px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`Day ${i + 1}`, X + 92 + i * 92, 381);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    }
  } else if (d.mode === "wallet") {
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = `italic 600 24px ${FONT}`;
    ctx.fillText(d.coins ? "/daily diye protidin free coin ne" : "Fokir! /daily diye shuru kor", X + 52, 380);
  }
  footer(ctx, W, H);
  return c.encode("png");
}

// ---------- 3) Profile ----------
/**
 * @param {{name, avatar, level, title, xp, xpCur, xpNext, coins, streak, xpRank, coinRank, members, warns}} d
 */
async function makeProfileCard(d) {
  const W = 1200, H = 720;
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  bg(ctx, W, H, ["#0b1026", "#16213e", "#0f3460"], seedOf(d.name), { orbColor: "#4cc9f0", orbs: 6, stars: 40 });

  // Upore banner
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(30, 30, W - 60, 210, 30);
  ctx.clip();
  const bgG = ctx.createLinearGradient(0, 0, W, 240);
  bgG.addColorStop(0, "#f72585");
  bgG.addColorStop(0.5, "#7209b7");
  bgG.addColorStop(1, "#4cc9f0");
  ctx.fillStyle = bgG;
  ctx.fillRect(30, 30, W - 60, 210);
  const rand = rng(seedOf(d.name) + 3);
  for (let i = 0; i < 9; i++) {
    ctx.globalAlpha = 0.08 + rand() * 0.12;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(rand() * W, 30 + rand() * 210, 30 + rand() * 110, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = `italic bold 44px ${SERIF}`;
  ctx.fillText("Report Card", W - 70, 100);
  ctx.font = `600 18px ${FONT}`;
  ctx.letterSpacing = "4px";
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText("SHUEBYTE AI ER CLASS", W - 70, 135);
  ctx.letterSpacing = "0px";

  const img = await loadAvatar(d.avatar, d.name, "#7209b7");
  avatar(ctx, img, 190, 240, 120, ["#f72585", "#ffd166", "#4cc9f0"], "#f72585");

  // Naam + title
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  ctx.fillText(fit(ctx, noEmoji(d.name), 580, 48), 345, 300);
  const title = noEmoji(d.title);
  ctx.font = `600 24px ${FONT}`;
  const tw = ctx.measureText(title).width + 40;
  pill(ctx, 345, 318, tw, 42, "rgba(76,201,240,0.18)", "rgba(76,201,240,0.7)");
  ctx.fillStyle = "#caf0f8";
  ctx.fillText(title, 365, 347);

  // Level circle (dan dike)
  const LX = W - 150, LY = 300;
  ctx.beginPath();
  ctx.arc(LX, LY, 70, 0, Math.PI * 2);
  ctx.fillStyle = "#0b1026";
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.stroke();
  const frac = (d.xp - d.xpCur) / (d.xpNext - d.xpCur || 1);
  ctx.beginPath();
  ctx.arc(LX, LY, 70, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, Math.min(1, frac)));
  ctx.strokeStyle = "#ffd166";
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText("LEVEL", LX, LY - 18);
  ctx.fillStyle = "#fff";
  ctx.font = `900 48px ${FONT}`;
  ctx.fillText(String(d.level), LX, LY + 30);

  // XP bar
  ctx.textAlign = "left";
  ctx.font = `600 22px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillText(`XP  ${fmt(d.xp)} / ${fmt(d.xpNext)}`, 70, 420);
  ctx.textAlign = "right";
  ctx.fillText(`${Math.round(frac * 100)}% to Lv ${d.level + 1}`, W - 70, 420);
  bar(ctx, 70, 435, W - 140, 24, frac, "#f72585", "#4cc9f0");

  // Stat boxes
  const stats = [
    ["COIN", fmt(d.coins), "#ffd166"],
    ["XP RANK", d.xpRank ? `#${d.xpRank}` : "-", "#4cc9f0"],
    ["COIN RANK", d.coinRank ? `#${d.coinRank}` : "-", "#f72585"],
    ["STREAK", `${d.streak || 0} din`, "#06d6a0"],
  ];
  const bw = (W - 140 - 3 * 24) / 4;
  stats.forEach(([label, val, col], i) => {
    const x = 70 + i * (bw + 24);
    panel(ctx, x, 495, bw, 150, 24);
    ctx.fillStyle = col;
    ctx.fillRect(x + 24, 515, 40, 5);
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = `700 18px ${FONT}`;
    ctx.letterSpacing = "3px";
    ctx.fillText(label, x + 24, 552);
    ctx.letterSpacing = "0px";
    ctx.fillStyle = "#fff";
    ctx.fillText(fit(ctx, val, bw - 48, 46, "900"), x + 24, 615);
    if (label === "COIN") coinIcon(ctx, x + bw - 40, 545, 18);
  });
  if (d.members) {
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.font = `500 16px ${FONT}`;
    ctx.fillText(`Rank ${d.members} jon er moddhe`, 70, H - 22);
  }
  footer(ctx, W, H);
  return c.encode("png");
}

module.exports = { makeLevelUpCard, makeCoinCard, makeProfileCard, profilePic, sendCard };
