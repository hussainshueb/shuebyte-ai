// /download {url} — YouTube, TikTok, Facebook, Instagram, X er video namiye group e pathay.
// yt-dlp (bin/yt-dlp) + ffmpeg use kore. Messenger er limit 25MB, tai quality nijei komay.
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { send } = require("../lib/helpers");

const ROOT = path.join(__dirname, "..");
const YTDLP = path.join(ROOT, "bin", "yt-dlp");
const DL_DIR = path.join(ROOT, "tmp", "dl");
const MAX_MB = 24; // Messenger limit 25MB, ektu margin rakhlam
const MAX_ACTIVE = 2; // free server, ekshathe 2 tar beshi na
const TIMEOUT_MS = 3 * 60 * 1000;
let active = 0;

const PLATFORMS = [
  { name: "YouTube", emoji: "▶️", re: /(^|\.)(youtube\.com|youtu\.be)$/ },
  { name: "TikTok", emoji: "🎵", re: /(^|\.)tiktok\.com$/ },
  { name: "Facebook", emoji: "📘", re: /(^|\.)(facebook\.com|fb\.watch|fb\.com)$/ },
  { name: "Instagram", emoji: "📸", re: /(^|\.)instagram\.com$/ },
  { name: "X/Twitter", emoji: "🐦", re: /(^|\.)(twitter\.com|x\.com)$/ },
];

function detect(url) {
  let host;
  try { host = new URL(url).hostname.toLowerCase(); } catch { return null; }
  return PLATFORMS.find((p) => p.re.test(host)) || null;
}

function findUrl(text) {
  const m = String(text || "").match(/https?:\/\/[^\s<>"]+/i);
  return m ? m[0] : null;
}

function runYtdlp(args) {
  return new Promise((resolve) => {
    const p = spawn("python3", [YTDLP, ...args], { cwd: ROOT });
    let err = "";
    p.stderr.on("data", (d) => { err += d; if (err.length > 4000) err = err.slice(-4000); });
    const timer = setTimeout(() => p.kill("SIGKILL"), TIMEOUT_MS);
    p.on("close", (code) => { clearTimeout(timer); resolve({ code, err }); });
    p.on("error", (e) => { clearTimeout(timer); resolve({ code: -1, err: String(e) }); });
  });
}

function friendlyError(err) {
  const e = err.toLowerCase();
  if (e.includes("not a bot")) return "YouTube ekhon server theke download block kore rakhse 🤖 TikTok/FB/Insta er link dao.";
  if (e.includes("private") || e.includes("login") || e.includes("sign in") || e.includes("cookies"))
    return "Video ta private ba login chara dekha jay na 🔒";
  if (e.includes("not a bot")) return "YouTube amake bot bhebe block korse 🤖 ektu pore abar try koro.";
  if (e.includes("unsupported url")) return "Ei link theke video pawa jay na 🤔";
  if (e.includes("unavailable") || e.includes("removed") || e.includes("404")) return "Video ta ar nai / remove kora hoyeche 😕";
  return "Download korte parlam na 😅 link ta thik ache kina dekho, abar try koro.";
}

async function download(url, jobDir) {
  // Quality dhape dhape komay jate 24MB er niche thake
  let lastErr = "";
  for (const h of [720, 480, 360, 240]) {
    fs.rmSync(jobDir, { recursive: true, force: true });
    fs.mkdirSync(jobDir, { recursive: true });
    const fmt = `bv*[height<=${h}][ext=mp4]+ba[ext=m4a]/bv*[height<=${h}]+ba/b[height<=${h}]/b`;
    const { code, err } = await runYtdlp([
      "--no-playlist", "--no-warnings", "--no-progress", "--restrict-filenames",
      "-f", fmt, "--merge-output-format", "mp4",
      "--max-filesize", `${MAX_MB}M`,
      "-o", path.join(jobDir, "video.%(ext)s"),
      url,
    ]);
    const files = fs.existsSync(jobDir) ? fs.readdirSync(jobDir).filter((f) => !f.endsWith(".part")) : [];
    const ok = files.find((f) => /\.(mp4|webm|mkv|mov)$/i.test(f));
    if (ok) {
      const file = path.join(jobDir, ok);
      if (fs.statSync(file).size <= MAX_MB * 1024 * 1024) return { file };
      fs.rmSync(file, { force: true });
    }
    lastErr = err;
    // Size er karone fail hoyni (link e problem) → aro kom quality try kore lav nai
    if (code !== 0 && !/max-filesize|larger than max|File is larger/i.test(err) && !ok) {
      if (!/requested format|format is not available/i.test(err)) break;
    }
  }
  return { error: lastErr || "too big" };
}

module.exports = [
  {
    name: "download",
    cat: "media",
    aliases: ["dl", "video"],
    help: "{link} - YouTube/TikTok/FB/Insta video namiye dibo 📥",
    async run(api, event, args) {
      const url = findUrl(args.join(" ")) || findUrl(event.messageReply && event.messageReply.body);
      if (!url) {
        return send(api, event.threadID,
          "📥 Link dao bhai!\nExample: /download https://youtu.be/xxxx\n(Ba kono link wala message e reply kore /download likho)",
          { replyTo: event.messageID });
      }
      const p = detect(url);
      if (!p) {
        return send(api, event.threadID,
          "🤔 Ei link chini na. Ami YouTube, TikTok, Facebook, Instagram ar X er video namate pari.",
          { replyTo: event.messageID });
      }
      if (active >= MAX_ACTIVE) {
        return send(api, event.threadID, "⏳ Ekhon onno video namacchi, ektu pore abar dao.", { replyTo: event.messageID });
      }
      if (!fs.existsSync(YTDLP)) {
        return send(api, event.threadID, "⚠️ Downloader setup kora nai, Shueb ke bolo.", { replyTo: event.messageID });
      }

      active++;
      const jobDir = path.join(DL_DIR, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      fs.mkdirSync(jobDir, { recursive: true });
      try {
        await send(api, event.threadID, `${p.emoji} ${p.name} er video pailam! ⏳ Downloading...`, { replyTo: event.messageID });
        const r = await download(url, jobDir);
        if (r.error) {
          const msg = /too big|max-filesize|larger than max|File is larger/i.test(r.error)
            ? `😬 Video ta onek boro (${MAX_MB}MB er beshi), Messenger e pathano jabe na. Choto video dao.`
            : friendlyError(r.error);
          return send(api, event.threadID, msg, { replyTo: event.messageID });
        }
        const mb = (fs.statSync(r.file).size / 1024 / 1024).toFixed(1);
        const sent = await send(api, event.threadID, `✅ ${p.name} video ready (${mb}MB)`, {
          replyTo: event.messageID,
          attachment: fs.createReadStream(r.file),
        });
        if (!sent) await send(api, event.threadID, "😓 Video namalam kintu Messenger nite chacche na. Abar try koro.", { replyTo: event.messageID });
      } catch (e) {
        console.error("[download]", e && e.message);
        await send(api, event.threadID, "Kichu ekta gondogol hoise 😅 abar try koro.", { replyTo: event.messageID });
      } finally {
        active--;
        // Stream shesh hoye jaoar por file muche dey
        setTimeout(() => fs.rm(jobDir, { recursive: true, force: true }, () => {}), 60 * 1000);
      }
    },
  },
];
