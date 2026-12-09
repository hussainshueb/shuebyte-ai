// Group er pahara: antigali, antiflood (spam), auto react, AFK.
const store = require("./store");
const voice = require("./voice");
const { send, getName, pick, mentionedUsers } = require("./helpers");

// Nongra gali (ma-bon tule, ashlil). Halka "gadha/bandor" type gula ekhane nai, egula adda r part.
const GALI = [
  "magi", "khanki", "khankir", "chudi", "chudir", "choda", "chodna", "bokachoda", "boka choda", "haramjada", "haramzada",
  "kuttar bacha", "kuttar baccha", "shuorer bacha", "shuorer baccha", "suorer bacha", "bainchod", "banchod", "madarchod",
  "motherchod", "fuck", "fucking", "motherfucker", "bitch", "bastard", "randi",
];
const GALI_RE = new RegExp(`(^|[^a-z])(${GALI.map((g) => g.replace(/ /g, "\\s+")).join("|")})(?=$|[^a-z])`, "i");

const WARN_LINES = [
  "⚠️ EI @{name}! Mukh samlaa! Ekhane oishob bhasha chole na 😤 (warning {n}/3)",
  "⚠️ @{name}, ami shune felechi! Arekbar bolle seriously L hobe 😤 (warning {n}/3)",
  "⚠️ Chhi chhi @{name}! Ma-baba ki eishob shikhiyeche? Bhodro bhasha bol 🙏 (warning {n}/3)",
];

/** Nongra gali dile warning dey. Dile true (tokhon AI/teach r reply dey na). */
async function checkGali(api, event) {
  const t = store.thread(event.threadID);
  if (!(t.settings.antigali || t.settings.family) || !GALI_RE.test(event.body)) return false;
  const u = store.user(event.senderID);
  u.warns[event.threadID] = (u.warns[event.threadID] || 0) + 1;
  store.save();
  const n = u.warns[event.threadID];
  const name = await getName(api, event.senderID);
  let body = pick(WARN_LINES).replace("{name}", name).replace("{n}", Math.min(n, 3));
  if (n >= 3) body += "\n🚨 3 bar hoye gelo! Admin ra dekho, eke ki korbe 👀";
  await send(api, event.threadID, body, { replyTo: event.messageID, mentionList: [{ id: event.senderID, name }] });
  return true;
}

// ---------- Antiflood ----------
const FLOOD_COUNT = 7; // 7 ta message
const FLOOD_WINDOW = 6000; // 6 second e
const recentMsgs = new Map(); // `${thread}:${user}` -> [time]
const muted = new Map(); // key -> mute shesh hobar time (bot oi shomoy take ignore kore)

/** Spam korle ekbar boka dey, tarpor 1 minute bot take ignore kore. Spam hole true. */
async function checkFlood(api, event) {
  const key = `${event.threadID}:${event.senderID}`;
  const now = Date.now();
  if ((muted.get(key) || 0) > now) return true;
  if (!store.thread(event.threadID).settings.antiflood) return false;
  const times = (recentMsgs.get(key) || []).filter((t) => now - t < FLOOD_WINDOW);
  times.push(now);
  recentMsgs.set(key, times);
  if (times.length < FLOOD_COUNT) return false;
  recentMsgs.delete(key);
  muted.set(key, now + 60_000);
  const name = await getName(api, event.senderID);
  await send(api, event.threadID, voice.line("flood", voice.langOf(event.threadID, event.senderID), { name: `@${name}` }), {
    mentionList: [{ id: event.senderID, name }],
  });
  return true;
}

// ---------- Auto react ----------
const REACTS = [
  [/\b(ha){2,}|\bhe{2,}|\blol\b|\blmao\b|😂|🤣/i, "😆"],
  [/\b(love|bhalobashi|valobashi|bhalobasa)\b|❤️/i, "❤"],
  [/\b(shueb)\b/i, "👑"],
  [/\b(sad|mon kharap|kanna|kandi)\b|😭|😢/i, "😢"],
  [/\b(wow|osthir|joss|darun|fatafati)\b/i, "😮"],
  [/\b(gm|good morning|shuprovat)\b/i, "☀"],
  [/\b(gn|good night|shubho ratri)\b/i, "🌙"],
  [/\b(congrats|congratulations|obhinondon)\b/i, "🎉"],
  [/\b(khidha|khabo|biryani|kacchi)\b/i, "🍗"],
];
const REACT_CHANCE = 0.5;

function autoReact(api, event) {
  if (!store.thread(event.threadID).settings.autoreact) return;
  const hit = REACTS.find(([re]) => re.test(event.body));
  if (!hit || Math.random() > REACT_CHANCE) return;
  try {
    const p = api.setMessageReactionMqtt
      ? api.setMessageReactionMqtt(hit[1], event.messageID, event.threadID)
      : api.setMessageReaction?.(hit[1], event.messageID);
    p?.catch?.(() => {});
  } catch {
    // react na hole kichu jay ashe na
  }
}

// ---------- AFK ----------
const ago = (ms) => {
  const m = Math.floor(ms / 60000);
  return m < 1 ? "kichukkhon" : m < 60 ? `${m} minute` : `${Math.floor(m / 60)} ghonta`;
};

/** AFK manush fire ele welcome back, ar AFK karo mention hole janiye dey. */
async function checkAfk(api, event) {
  const me = store.user(event.senderID);
  if (me.afk) {
    const since = ago(Date.now() - me.afk.at);
    delete me.afk;
    store.save();
    const name = await getName(api, event.senderID);
    await send(api, event.threadID, `👋 Welcome back @${name}! (${since} AFK chilish)`, { mentionList: [{ id: event.senderID, name }] });
  }
  const ments = Object.keys(event.mentions || {}).length ? await mentionedUsers(api, event) : [];
  for (const m of ments) {
    const afk = store.allUsers()[m.id]?.afk;
    if (afk) await send(api, event.threadID, `💤 ${m.name} ${ago(Date.now() - afk.at)} dhore AFK: ${afk.reason || "karon bole nai"}`, { replyTo: event.messageID });
  }
}

module.exports = { checkGali, checkFlood, autoReact, checkAfk };
