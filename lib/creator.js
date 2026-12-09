// Shueb (creator) er info card: /creator command ar keu Shueb er kotha jiggesh korle.
const fs = require("fs");
const path = require("path");
const { send } = require("./helpers");

const CARD = [
  "👑 𝗠𝗬 𝗖𝗥𝗘𝗔𝗧𝗢𝗥",
  "━━━━━━━━━━━━━━━",
  "👨‍💻 𝗛𝗨𝗦𝗦𝗔𝗜𝗡 𝗠𝗨𝗛𝗔𝗠𝗠𝗔𝗗 𝗦𝗛𝗨𝗘𝗕",
  "◈ Founder of Shuebyte AI",
  "◈ CS Student, UCB 🇬🇧 | From 🇧🇩",
  "━━━━━━━━━━━━━━━",
  "🌐 https://shuebuzz.netlify.app",
  "📘 https://fb.com/hussainmuhammad.shueb.1",
  "━━━━━━━━━━━━━━━",
  "⚡ ᴄʀᴇᴀᴛᴇᴅ ʙʏ ꜱʜᴜᴇʙ",
].join("\n");

const IMG = path.join(__dirname, "..", "assets", "creator.png");

const NAME = "(?:shueb|shoeb|shuaib|shuyeb|শুয়েব|শোয়েব|শুয়াইব|শুয়েব)";
const ASK = [
  // "shueb ke?", "shueb bhai ta ke", "শুয়েব কে"
  new RegExp(`${NAME}(?:\\s*(?:bhai|vai|bro|ta|tah|টা|ভাই))*\\s*(?:ke|k|কে)\\s*[?!.]*\\s*$`, "i"),
  // "who is shueb", "ke ei shueb", "shueb ke chino", "shueb sompork e bolo", "tell me about shueb"
  new RegExp(`(?:who\\s*(?:is|'s)|ke\\s*ei|kon)\\s+${NAME}`, "i"),
  new RegExp(`${NAME}.{0,15}(?:sompork|somporke|shomporke|সম্পর্কে|ke chino|ke chenen|ke cheno|কে চেনো|ke chinis)`, "i"),
  new RegExp(`(?:about|info|details)\\s+(?:of\\s+)?${NAME}`, "i"),
  // "who made you", "tomake ke banaise", "tor creator ke", "bot er malik ke"
  /who\s+(?:made|created|built|owns|developed)\s+(?:you|u|this bot|the bot)/i,
  /(?:tomake|tomay|toke|tore|tmk|apnake|bot\s*(?:ke|re)?)\s*ke\s*(?:banaise|banaiche|banaiyeche|baniyeche|banaice|banalo|create korse|toiri korse)/i,
  /(?:tomar|tor|tmr|apnar|bot\s*er)\s*(?:creator|owner|malik|maker|developer|boss)\s*(?:ke|k|কে)\b/i,
  /(?:তোমাকে|তোকে|তোরে|আপনাকে)\s*কে\s*(?:বানিয়েছে|বানাইছে|বানাইসে|বানালো)/,
  /(?:তোমার|তোর|আপনার)\s*(?:মালিক|ক্রিয়েটর)\s*কে/,
];

const isAsking = (text) => {
  const t = String(text || "").trim();
  return t.length > 0 && t.length <= 120 && ASK.some((r) => r.test(t));
};

// Ek group e bar bar spam na hoy: 2 minute e ekbar
const last = new Map();
function cooldownOk(threadID) {
  const now = Date.now();
  if (now - (last.get(String(threadID)) || 0) < 2 * 60_000) return false;
  last.set(String(threadID), now);
  return true;
}

async function sendCard(api, threadID, replyTo) {
  let attachment;
  try {
    if (fs.existsSync(IMG)) attachment = fs.createReadStream(IMG);
  } catch {
    // chhobi na pele shudhu text
  }
  return send(api, threadID, CARD, { replyTo, attachment });
}

module.exports = { CARD, isAsking, cooldownOk, sendCard };
