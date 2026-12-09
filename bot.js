const fs = require("fs");
const path = require("path");
const { login } = require("ws3-fca");
const config = require("./lib/config");
const ai = require("./lib/ai");
const data = require("./lib/data");
const { pick, getUser, getName, send, isCreator, targetOf } = require("./lib/helpers");
const gender = require("./lib/gender");
const language = require("./lib/language");
const media = require("./lib/media");
const aichat = require("./commands/aichat");
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---------- Commands load ----------
const store = require("./lib/store");
const guard = require("./lib/guard");
const { isOwner, canManage, clearAdminCache } = require("./lib/helpers");
const fun = require("./commands/fun");
const creator = require("./lib/creator");
const rank = require("./commands/rank");

const CATS = {
  images: "🎨 AI Image & Media", aichat: "💬 AI Conversation", modes: "🎭 AI Personalities", funny: "🤪 Funny Generators",
  fun: "🎉 Moja", rank: "🏆 Rank & Coin", tools: "🛠️ Kajer jinish",
  media: "🖼️ Chhobi & Gaan", group: "👥 Group", admin: "👮 Admin & Info",
};
// /help <eta> likhle kon category khulbe
const CAT_ALIAS = {
  image: "images", img: "images", photo: "images", chhobi: "images",
  mode: "modes", personality: "modes", personalities: "modes", persona: "modes",
  chat: "aichat", conversation: "aichat", ai: "aichat",
  generator: "funny", generators: "funny", moja: "fun", game: "fun",
};
const FILE_CAT = {
  fun: "fun", social: "fun", media: "media", admin: "admin", rank: "rank", group: "group", tools: "tools",
  images: "images", aichat: "aichat", funny: "funny",
};

// Family group e eigula cholbe na (roast, thappor, flirt, jua)
const FAMILY_BLOCKED = new Set(["roast", "slap", "pickup", "love", "pair", "bet", "slot", "truth", "dare", "tod", "propose", "divorce", "marriage"]);

const commands = new Map();
const helpByCat = {};
const aliasIndex = {}; // command -> aliases (/search er jonno)
for (const file of Object.keys(FILE_CAT)) {
  for (const cmd of require(`./commands/${file}`)) {
    cmd.cat ||= FILE_CAT[file];
    if (commands.has(cmd.name)) {
      console.warn(`[dup] /${cmd.name} dui jaygay ache (${file}.js), ei ta bad dilam`);
      continue;
    }
    commands.set(cmd.name, cmd);
    for (const a of cmd.aliases || []) if (!commands.has(a)) commands.set(a, cmd);
    aliasIndex[cmd.name] = cmd.aliases || [];
    const h = cmd.help || "";
    (helpByCat[cmd.cat] ||= []).push(`${config.prefix}${cmd.name}${/^[@<[]/.test(h) ? " " + h : h ? " - " + h : ""}`);
  }
}
// ---------- Help menu design (Premium Box) ----------
// A-Z, a-z, 0-9 ke bold font e bodlay (Messenger e bold dekhay)
const toBold = (s) => [...String(s)].map((ch) => {
  const c = ch.codePointAt(0);
  if (c >= 65 && c <= 90) return String.fromCodePoint(0x1d5d4 + c - 65);
  if (c >= 97 && c <= 122) return String.fromCodePoint(0x1d5ee + c - 97);
  if (c >= 48 && c <= 57) return String.fromCodePoint(0x1d7ec + c - 48);
  return ch;
}).join("");
// "/cmd <x> - kaj" -> ["/cmd ‹x›", "kaj"]
function splitHelp(line) {
  const i = line.indexOf(" - ");
  const usage = (i === -1 ? line : line.slice(0, i)).replace(/<([^>]+)>/g, "‹$1›");
  return [usage, i === -1 ? "" : line.slice(i + 3)];
}
const BOX_END = "╰──────────────⟡";
const catTitle = (c) => {
  const [emoji, ...name] = CATS[c].split(" ");
  return `${emoji} ${toBold(name.join(" ").toUpperCase())}`;
};
function helpBox(c) {
  const rows = helpByCat[c].map((line) => {
    const [usage, desc] = splitHelp(line);
    return desc ? `│ ◈ ${usage}\n│   ↳ ${desc}` : `│ ◈ ${usage}`;
  });
  return `╭─❍ ${catTitle(c)}\n${rows.join("\n")}\n${BOX_END}`;
}
const helpHeader = () => `⚡ ${toBold(config.botName.toUpperCase())} ⚡\n     ʏᴏᴜʀ ᴀɪ ʙᴇꜱᴛɪᴇ\n━━━━━━━━━━━━━━━━━━━`;
const helpFooter = () =>
  `━━━━━━━━━━━━━━━━━━━\n  ⚡ ${toBold(config.botName.toUpperCase())}\n  ᴄʀᴀꜰᴛᴇᴅ ᴡɪᴛʜ ❤️ ʙʏ ꜱʜᴜᴇʙ\n━━━━━━━━━━━━━━━━━━━`;

commands.set("help", {
  name: "help",
  aliases: ["cmd", "cmds", "menu"],
  run(api, event, args) {
    const p = config.prefix;
    let want = (args[0] || "").toLowerCase();
    want = CAT_ALIAS[want] || want;
    const cats = Object.keys(CATS).filter((c) => helpByCat[c]);
    const cat = cats.find((c) => c === want) || cats.find((c) => want && CATS[c].toLowerCase().includes(want));
    if (want && want !== "all" && cat) {
      return send(api, event.threadID, `${helpHeader()}\n\n${helpBox(cat)}\n\n💡 ᴛɪᴘ: ${p}help = shob category\n\n${helpFooter()}`);
    }
    if (want === "all") {
      // Onek boro, tai kayekta message e bhag kore pathai
      const parts = cats.map(helpBox);
      const chunks = [helpHeader()];
      for (const part of parts) {
        if ((chunks[chunks.length - 1] + part).length > 3500) chunks.push("");
        chunks[chunks.length - 1] += (chunks[chunks.length - 1] ? "\n\n" : "") + part;
      }
      chunks[chunks.length - 1] += `\n\n${helpFooter()}`;
      return chunks.reduce((pr, ch) => pr.then(() => send(api, event.threadID, ch)), Promise.resolve());
    }
    if (want) return send(api, event.threadID, `"${want}" naame kono category nai 🤔 ${p}search ${want} diye command khujo.`);
    const rows = cats.map((c) => `│ ◈ ${catTitle(c)} (${helpByCat[c].length})\n│   ↳ ${p}help ${c}`);
    return send(api, event.threadID,
      `${helpHeader()}\n\n╭─❍ 📂 ${toBold("CATEGORIES")}\n${rows.join("\n")}\n${BOX_END}\n\n` +
      `╭─❍ 💬 ${toBold("ADDA")}\n│ ◈ Mention kor, amar message e reply de\n│   ba ${p}ai ‹kotha›\n│ ◈ Inbox eo parbi (Shueb approve korle)\n${BOX_END}\n\n` +
      `💡 ᴛɪᴘ: ${p}help all = shob command\n🔎 ${p}search ‹shobdo› = command khujo\n   e.g. ${p}search meme\n\n${helpFooter()}`);
  },
});
commands.set("cmd", commands.get("help"));
commands.set("search", {
  name: "search",
  aliases: ["find", "khojo"],
  run(api, event, args) {
    const p = config.prefix;
    const q = args.join(" ").toLowerCase().replace(new RegExp(`^${escRe(p)}`), "").trim();
    if (!q) return send(api, event.threadID, `Ki khujbo? ${p}search meme`);
    const hits = [];
    for (const c of Object.keys(helpByCat)) {
      for (const line of helpByCat[c]) {
        const name = line.slice(p.length).split(/[\s·]/)[0].toLowerCase();
        const hay = `${line} ${(aliasIndex[name] || []).join(" ")}`.toLowerCase();
        if (hay.includes(q)) hits.push(`${line}\n   ↳ ${CATS[c] || c}`);
      }
    }
    if (!hits.length) return send(api, event.threadID, `"${q}" diye kichu pelam na 🤷 ${p}help dekho.`, { replyTo: event.messageID });
    return send(api, event.threadID, `🔎 "${q}" (${hits.length} ta):\n\n${hits.slice(0, 15).join("\n")}${hits.length > 15 ? `\n...aro ${hits.length - 15} ta` : ""}`, { replyTo: event.messageID });
  },
});
commands.set("find", commands.get("search"));
commands.set("khojo", commands.get("search"));
aliasIndex.help = ["cmd", "cmds", "menu"];
aliasIndex.search = ["find", "khojo"];
commands.set("menu", commands.get("help"));
commands.set("stop", {
  name: "stop",
  async run(api, event) {
    if (!(await canManage(api, event))) return send(api, event.threadID, "Amake ghum parano shudhu Shueb ar group admin der kaj 😏", { replyTo: event.messageID });
    store.thread(event.threadID).sleeping = true;
    store.save();
    return send(api, event.threadID, `😴 Thik ache, Shuebyte offline gelo. Ar karo kono kotha shunbo na.\nShueb ba group admin "${config.prefix}start" likhle uthbo😊.`);
  },
});
commands.set("sleep", commands.get("stop"));
// Shudhu Shueb: kauke level/coin set kora. /setlevel 100 [@keu], /setcoin 1000000000 [@keu]
async function ownerSet(api, event, args, kind) {
  if (!isOwner(event.senderID)) return send(api, event.threadID, "Eta shudhu Shueb parbe 😏");
  const n = Math.floor(Number(String(args.find((a) => /^[\d,_]+$/.test(a)) || "").replace(/[,_]/g, "")));
  if (!Number.isFinite(n) || n < 0) return send(api, event.threadID, `Emon kore: ${config.prefix}set${kind} 100 [@keu]`);
  const t = (await targetOf(api, event)) || { id: event.senderID, name: await getName(api, event.senderID) };
  const u = store.user(t.id);
  const prevLevel = u.level;
  if (kind === "level") {
    u.level = n;
    u.xp = 50 * n * n;
  } else u.coins = n;
  store.save();
  if (kind === "level") {
    const png = await rank.levelUpCard(api, event, t.id, t.name, prevLevel);
    return rank.sendWithCard(api, event, png, `👑 @${t.name} ekhon Level ${n}! (${u.xp.toLocaleString("en")} XP)`, [t]);
  }
  return send(api, event.threadID, kind === "level"
    ? `👑 @${t.name} ekhon Level ${n}! (${u.xp.toLocaleString("en")} XP)`
    : `💰 @${t.name} er kache ekhon ${n.toLocaleString("en")} coin 🤑`, { mentionList: [t] });
}
commands.set("setlevel", { name: "setlevel", run: (api, event, args) => ownerSet(api, event, args, "level") });
commands.set("setcoin", { name: "setcoin", run: (api, event, args) => ownerSet(api, event, args, "coin") });

commands.set("approve", {
  name: "approve",
  run: (api, event) => send(api, event.threadID, isOwner(event.senderID) ? "Ei group to already approved 😄" : "Eta shudhu Shueb parbe 😏"),
});
commands.set("unapprove", {
  name: "unapprove",
  async run(api, event) {
    if (!isOwner(event.senderID)) return send(api, event.threadID, "Eta shudhu Shueb parbe 😏");
    await send(api, event.threadID, `👋 Approval tule nilam. Ei group e ar kotha bolbo na, Shueb abar "${config.prefix}approve" dile fire ashbo.`);
    store.setApproved(event.threadID, false);
  },
});
(helpByCat.admin ||= []).push(`${config.prefix}approve · ${config.prefix}unapprove - notun group e bot chalu/bondho (shudhu Shueb)`);
commands.set("start", {
  name: "start",
  run: (api, event) => send(api, event.threadID, "Ami to jege-i achi 😄"),
});
(helpByCat.admin ||= []).push(`${config.prefix}stop - bot ke ei group e ghum parao, ${config.prefix}start - abar jagao (Shueb ar group admin)`);

// ---------- Gender ----------
const GENDER_TXT = { male: "chhele 👦", female: "meye 👧", unknown: "jani na 🤷" };
commands.set("gender", {
  name: "gender",
  async run(api, event, args) {
    const want = gender.normalize(args[0]);
    const u = store.user(event.senderID);
    if (!want) {
      const me = await getUser(api, event.senderID);
      return send(api, event.threadID,
        `🧬 Ami tomake bhabchi: ${GENDER_TXT[me.gender]}${u.gender ? " (tumi nije set korecho)" : ""}\n` +
        `Bhul hole thik koro: ${config.prefix}gender male / ${config.prefix}gender female (${config.prefix}gender reset = auto)`, { replyTo: event.messageID });
    }
    if (want === "reset") delete u.gender;
    else u.gender = want;
    store.save();
    return send(api, event.threadID, want === "reset"
      ? "🔄 Thik ache, ekhon theke naam/profile dekhe nije bujhe nibo."
      : `✅ Noted! Ekhon theke tomake ${GENDER_TXT[want]} hishebe dakbo, ar bhul hobe na 🤝`, { replyTo: event.messageID });
  },
});
commands.set("setgender", {
  name: "setgender",
  async run(api, event, args) {
    if (!isOwner(event.senderID)) return send(api, event.threadID, "Eta shudhu Shueb parbe 😏");
    const t = await targetOf(api, event);
    const want = gender.normalize(args.find((a) => gender.normalize(a)));
    if (!t || !want) return send(api, event.threadID, `Emon kore: ${config.prefix}setgender @keu female (male / female / reset)`);
    const u = store.user(t.id);
    if (want === "reset") delete u.gender;
    else u.gender = want;
    store.save();
    return send(api, event.threadID, want === "reset" ? `🔄 @${t.name} er gender auto te fire gelo.` : `✅ @${t.name} ekhon theke ${GENDER_TXT[want]}`, { mentionList: [t] });
  },
});
(helpByCat.admin ||= []).push(`${config.prefix}gender [male/female] - bot tomake chhele na meye bhabche dekho/thik koro`);
(helpByCat.admin ||= []).push(`${config.prefix}setgender @keu male/female - karo gender thik kore deya (shudhu Shueb)`);

// ---------- Personal message (DM) control, shudhu Shueb ----------
async function idTarget(api, event, args) {
  const t = await targetOf(api, event);
  if (t) return t;
  const id = args.find((a) => /^\d{6,}$/.test(a));
  return id ? { id, name: await getName(api, id) } : null;
}
commands.set("dm", {
  name: "dm",
  async run(api, event, args) {
    if (!isOwner(event.senderID)) return send(api, event.threadID, "Eta shudhu Shueb parbe 😏");
    const d = store.dm();
    const v = (args[0] || "").toLowerCase();
    if (v === "on" || v === "off") {
      d.enabled = v === "on";
      store.save();
      return send(api, event.threadID, d.enabled ? "📩 DM chalu! Je approve pabe se inbox e kotha bolte parbe." : "📪 DM bondho. Shudhu Shueb inbox e kotha bolte parbe.");
    }
    const names = async (ids) => (await Promise.all(ids.slice(0, 30).map((id) => getName(api, id)))).join(", ") || "keu na";
    return send(api, event.threadID,
      `📩 DM: ${d.enabled && config.dmEnabled ? "🟢 chalu" : "🔴 bondho"} (shobar Shueb er approval lage)\n` +
      `⏳ Wait korche: ${Object.entries(d.pending).slice(0, 20).map(([id, p]) => `${p.name} (${id})`).join(", ") || "keu na"}\n` +
      `✅ Approved: ${await names(d.allow)}\n🚫 Block: ${await names(d.block)}\n\n` +
      `${config.prefix}dm on/off · ${config.prefix}allowdm @keu · ${config.prefix}blockdm @keu · ${config.prefix}resetdm @keu`);
  },
});
for (const [name, mode] of [["allowdm", "allow"], ["blockdm", "block"], ["resetdm", "reset"]]) {
  commands.set(name, {
    name,
    async run(api, event, args) {
      if (!isOwner(event.senderID)) return send(api, event.threadID, "Eta shudhu Shueb parbe 😏");
      const t = await idTarget(api, event, args);
      if (!t) return send(api, event.threadID, `Kake? ${config.prefix}${name} @keu (ba tar message e reply, ba Facebook ID)`);
      const d = store.dm();
      const id = String(t.id);
      d.allow = d.allow.filter((x) => x !== id);
      d.block = d.block.filter((x) => x !== id);
      delete d.pending[id];
      if (mode !== "reset") d[mode].push(id);
      store.save();
      // Approve hole manush take inbox e janiye dei
      if (mode === "allow") await send(api, id, voice.line("dmApproved", voice.langOf(id, id)));
      const msg = mode === "allow" ? "inbox e kotha bolte parbe ✅" : mode === "block" ? "ar inbox e reply pabe na 🚫" : "abar approval chaite hobe 🔄";
      const name = t.name && t.name !== "bondhu" ? t.name : id;
      return send(api, event.threadID, `${name} ${msg}`);
    },
  });
}
(helpByCat.admin ||= []).push(`${config.prefix}dm on/off · ${config.prefix}allowdm · ${config.prefix}blockdm @keu - inbox er approval (shudhu Shueb)`);

// ---------- Bhasha (/language) ----------
const LANG_SET_MSG = {
  auto: "🔄 Auto mode! Tumi je bhashay bolbe (বাংলা, English, Banglish), ami shei bhashay uttor dibo 😎",
  bangla: "✅ ঠিক আছে! এখন থেকে তোমার সাথে বাংলায় কথা বলব 😎",
  english: "✅ Done! I'll talk to you in English from now on 😎",
  banglish: "✅ Done bro! Ekhon theke tomar shathe Banglish e kotha bolbo 😎",
};
commands.set("language", {
  name: "language",
  async run(api, event, args) {
    const p = config.prefix;
    const isDM = event.isGroup === false;
    const L = language.LABEL;
    const u = store.user(event.senderID);
    const t = store.thread(event.threadID);
    const sub = (args[0] || "status").toLowerCase();
    const usage =
      `🌐 Emon kore:\n${p}language auto | bangla | english | banglish (shudhu tomar jonno)\n` +
      (isDM ? "" : `${p}language group auto | bangla | english | banglish (pura group, admin)\n`) +
      `${p}language status`;

    if (sub === "status" || sub === "check") {
      const last = language.lastOf(event.threadID, event.senderID);
      return send(api, event.threadID,
        `🌐 Language setting\n` +
        `👤 Tomar: ${L[u.lang || "auto"]}\n` +
        (isDM ? "" : `👥 Group default: ${L[t.lang || "auto"]}\n`) +
        `🔍 Tomar shesh message e dhorlam: ${last ? L[last] : "ekhono kichu na"}\n\n` +
        `Priority: tomar setting > group setting > auto detect\n\n${usage}`, { replyTo: event.messageID });
    }

    if (sub === "group") {
      if (isDM) return send(api, event.threadID, `Eta group er jonno 😄 Inbox e ${p}language bangla/english/banglish/auto use koro.`, { replyTo: event.messageID });
      if (!(await canManage(api, event))) return send(api, event.threadID, "🔒 Group er language shudhu admin ba Shueb bodlate parbe.", { replyTo: event.messageID });
      const want = language.normalize(args[1]);
      if (!want || want === "mixed") return send(api, event.threadID, usage, { replyTo: event.messageID });
      if (want === "auto") delete t.lang;
      else t.lang = want;
      store.save();
      return send(api, event.threadID,
        `👥 Group default language: ${L[want]}` + (want === "auto" ? "" : `\n(Jar nijer ${p}language set kora ache, se nijer ta-i pabe)`));
    }

    const want = language.normalize(sub);
    if (!want || want === "mixed") return send(api, event.threadID, usage, { replyTo: event.messageID });
    if (want === "auto") delete u.lang;
    else u.lang = want;
    store.save();
    return send(api, event.threadID, LANG_SET_MSG[want], { replyTo: event.messageID });
  },
});
commands.set("lang", commands.get("language"));
(helpByCat.admin ||= []).push(`${config.prefix}language auto/bangla/english/banglish/status - bot tomar shathe kon bhashay kotha bolbe`);
(helpByCat.admin ||= []).push(`${config.prefix}language group <bhasha> - pura group er default bhasha (admin)`);

// ---------- Personality mode (/mode) ----------
const MODE_INFO = {
  normal: "😎 normal - default chill Gen Z adda",
  savage: "🔥 savage - sharp, sarcastic, witty",
  flirty: "😏 flirty - extremely flirty ar overdramatic",
  genz: "💅 genz - full internet slang ar meme",
  teacher: "📚 teacher - khub strict kintu funny, savage teacher",
  innocent: "🥺 innocent - clueless ar adorable",
  romantic: "🌹 romantic - mishti, expressive",
  bengali: "🇧🇩 bengali - deshi adda, slang ar Banglish humour",
  omarg: "🎮 omarg - OmarG er moto gamer bhai: deshi anchalik, high energy, lets go bro",
};
commands.set("mode", {
  name: "mode",
  aliases: ["persona", "personality"],
  async run(api, event, args) {
    const p = config.prefix;
    const t = store.thread(event.threadID);
    let want = (args[0] || "status").toLowerCase();
    if (["default", "off", "reset", "chill"].includes(want)) want = "normal";
    const cur = MODE_INFO[t.mode] ? t.mode : "normal";
    const fam = t.settings.family;
    if (want === "status" || want === "check") {
      return send(api, event.threadID, `🎭 Ekhon mode: ${MODE_INFO[cur]}\n\nShob mode: ${p}mode list\nBodlate: ${p}mode <naam> · Default: ${p}mode reset`, { replyTo: event.messageID });
    }
    if (want === "list" || want === "all") {
      const list = Object.entries(MODE_INFO).map(([k, x]) => `• ${x}${fam && ai.FAMILY_BLOCKED_MODES.has(k) ? " (family e bondho)" : ""}${k === cur ? " ✅" : ""}`).join("\n");
      return send(api, event.threadID, `🎭 Personality modes:\n${list}\n\nBodlate: ${p}mode <naam> (admin ba Shueb)`, { replyTo: event.messageID });
    }
    if (!MODE_INFO[want]) return send(api, event.threadID, `"${want}" naame mode nai 🤔 ${p}mode list dekho.`, { replyTo: event.messageID });
    if (event.isGroup !== false && !(await canManage(api, event))) {
      return send(api, event.threadID, "🔒 Mode shudhu group admin ba Shueb bodlate parbe.", { replyTo: event.messageID });
    }
    if (fam && ai.FAMILY_BLOCKED_MODES.has(want)) {
      return send(api, event.threadID, "🙏 Eta family group, ei mode ekhane bondho 😊", { replyTo: event.messageID });
    }
    if (want === "normal") delete t.mode;
    else t.mode = want;
    store.save();
    if (ai.resetHistory) ai.resetHistory(event.threadID);
    return send(api, event.threadID, `🎭 Mode: ${MODE_INFO[want]}\nবাংলা, English ba Banglish, je bhashay bolo shei bhashay-i ei vibe e uttor dibo. Proshno korle kajer uttor o pabe 😎`);
  },
});
commands.set("persona", commands.get("mode"));
commands.set("personality", commands.get("mode"));
aliasIndex.mode = ["persona", "personality"];
(helpByCat.modes ||= []).push(
  `${config.prefix}mode list - shob personality dekho`,
  `${config.prefix}mode <naam> - group er personality bodlao (admin)`,
  `${config.prefix}mode status · ${config.prefix}mode reset - ekhon ki / default e fire`,
  ...Object.keys(MODE_INFO).filter((k) => k !== "normal").map((k) => `${config.prefix}mode ${k} - ${MODE_INFO[k].split(" - ")[1]}`)
);

commands.set("ai", {
  name: "ai",
  run(api, event, args) {
    language.observe(event.threadID, event.senderID, args.join(" "));
    return aiReply(api, event, args.join(" "));
  },
});

// ---------- AI adda ----------
/** Ei manusher jonno reply kon bhashay hobe (user setting > group setting > message dekhe auto). */
function replyLang(event, text) {
  return language.resolve({
    threadID: event.threadID,
    userID: event.senderID,
    text,
    userPref: store.user(event.senderID).lang,
    groupPref: event.isGroup === false ? null : store.thread(event.threadID).lang,
  }).lang;
}

async function aiReply(api, event, text) {
  text = (text || "").trim();
  if (!text) return send(api, event.threadID, "Ki bolbi bol 👀", { replyTo: event.messageID });
  try { api.sendTypingIndicator?.(true, event.threadID)?.catch?.(() => {}); } catch {}
  const user = await getUser(api, event.senderID);
  const tag = isCreator(event.senderID, user.name)
    ? "SHUEB"
    : user.gender === "female" ? "meye" : user.gender === "male" ? "chhele" : "gender ojana";
  const who = `${user.name} (${tag})`;
  const t = store.thread(event.threadID);
  const lang = replyLang(event, text);
  console.log(`[ai] ${who} [${lang}${t.mode ? "/" + t.mode : ""}]: ${text.slice(0, 60)}`);
  try {
    const reply = await ai.chat(event.threadID, who, text, {
      family: t.settings.family,
      dm: event.isGroup === false,
      owner: isOwner(event.senderID),
      lang,
      mode: t.mode || "normal",
      useContext: t.settings.context !== false,
    });
    return send(api, event.threadID, reply, { replyTo: event.messageID });
  } catch (e) {
    console.error("AI error:", e.message);
    return send(api, event.threadID, ai.friendlyError(e, lang), { replyTo: event.messageID });
  }
}

// Bot ke dakche kina: mention, bot er message e reply, ba naam diye shuru
function isTalkingToBot(event, botID) {
  if (event.mentions && Object.keys(event.mentions).includes(botID)) return true;
  if (event.type === "message_reply" && event.messageReply?.senderID === botID) return true;
  const first = config.botName.split(" ")[0].toLowerCase();
  const b = event.body.trim().toLowerCase();
  return b.startsWith(first + " ") || b.startsWith(first + ",") || b === first || b.startsWith("bot ") || b.startsWith("বট ") || b === "বট";
}

function stripMentions(event) {
  let t = event.body;
  for (const tag of Object.values(event.mentions || {})) t = t.replace(tag, "");
  return t.trim();
}

// ---------- Spam control ----------
const lastUse = new Map();
function onCooldown(userID) {
  const now = Date.now();
  if (now - (lastUse.get(userID) || 0) < config.cooldownMs) return true;
  lastUse.set(userID, now);
  return false;
}

// ---------- Personal message (DM) ----------
const dmTimes = new Map(); // userID -> [reply er time] (minute e limit)

/**
 * Ei manush inbox e bot er shathe kotha bolte parbe kina.
 * Shueb chara shobar (friend holeo) Shueb er approval lage, tate token bache.
 */
async function dmAllowed(api, event) {
  const id = String(event.senderID);
  if (isOwner(id)) return true;
  const d = store.dm();
  if (!config.dmEnabled || !d.enabled || d.block.includes(id)) return false;
  if (d.allow.includes(id)) return true;

  const now = Date.now();
  const p = d.pending[id];
  // Ekbar request gele 24 ghonta por por ekbar-i mone koriye dei, baki shomoy chup (spam/token bachate)
  if (p && now - p.at < 24 * 3600_000) return false;
  const user = await getUser(api, id);
  d.pending[id] = { name: user.name, at: now };
  store.save();
  await send(api, event.threadID,
    voice.line("dmPending", language.detect(event.body) || "banglish", { name: user.name, bot: config.botName }));
  const note =
    `📩 Notun DM request: ${user.name}\nID: ${id}${user.isFriend ? " (bot er friend)" : ""}\nTar msg: "${String(event.body || "").slice(0, 120)}"\n\n` +
    `✅ Approve: ${config.prefix}allowdm ${id}\n🚫 Reject: ${config.prefix}blockdm ${id}`;
  for (const owner of config.ownerIds) await send(api, owner, note);
  console.log(`[dm request] ${user.name} (${id})`);
  return false;
}

/** DM e minute e beshi reply na (Facebook account lock hote pare). Limit cross korle true. */
async function dmRateLimited(api, event) {
  if (isOwner(event.senderID)) return false;
  const id = String(event.senderID);
  const now = Date.now();
  const times = (dmTimes.get(id) || []).filter((t) => now - t < 60_000);
  if (times.length >= config.dmPerMinute) {
    if (times.length === config.dmPerMinute) {
      times.push(now);
      dmTimes.set(id, times);
      await send(api, event.threadID, voice.line("dmSlow", voice.langOf(event.threadID, event.senderID)));
    }
    return true;
  }
  times.push(now);
  dmTimes.set(id, times);
  return false;
}

// ---------- Event handling ----------
async function handleMessage(api, event, botID) {
  if (event.senderID === botID) return;
  media.noteImage(event); // pore /caption, /enhance etc. er jonno shesh chhobi mone rakhe (3 minute)
  if (!event.body) return;
  const body = event.body.trim();

  const isDM = event.isGroup === false;
  if (isDM) {
    // Inbox: friend (ba Shueb er allow kora) hole kotha bolbe
    if (!(await dmAllowed(api, event))) return;
  } else if (!store.isApproved(event.threadID) && !config.allowedThreads.includes(String(event.threadID))) {
    // Approve na kora group e bot chup: shudhu Shueb er /approve shune
    if (!isOwner(event.senderID) || !new RegExp(`^${escRe(config.prefix)}approve\\b`, "i").test(body)) return;
    store.setApproved(event.threadID, true);
    console.log(`[approve] ${event.threadID}`);
    return send(api, event.threadID, voice.line("groupApproved", voice.groupLang(event.threadID), { bot: config.botName, prefix: config.prefix }));
  }

  const t = store.thread(event.threadID);
  if ((t.banned || []).includes(String(event.senderID))) return;

  // /stop kora thakle bot ghumay: shudhu Shueb/group admin er /start shune, baki shob ignore (AI token o khoroch hoy na)
  if (t.sleeping) {
    const m = body.match(new RegExp(`^${escRe(config.prefix)}(start|wake|uth)\\b`, "i"));
    if (!m || !(await canManage(api, event))) return;
    t.sleeping = false;
    store.save();
    return send(api, event.threadID, "☀️ Shuebyte is back online! Ki scene shobar? 😎");
  }

  // Spam korle bot 1 minute ignore kore
  if (await guard.checkFlood(api, event)) return;

  if (body.startsWith(config.prefix)) {
    const args = body.slice(config.prefix.length).trim().split(/\s+/);
    const name = (args.shift() || "").toLowerCase();
    const cmd = commands.get(name);
    if (!cmd) return;
    // Shueb er command kokhono atkabe na (age 3 second er cooldown e /stop hariye jacchilo)
    if (!isOwner(event.senderID) && onCooldown(event.senderID)) return;
    if (isDM && (await dmRateLimited(api, event))) return;
    if (t.settings.adminonly && !["help", "cmd", "menu"].includes(name) && !(await canManage(api, event))) {
      return send(api, event.threadID, "🔒 Ekhon shudhu admin ra command chalate parbe.", { replyTo: event.messageID });
    }
    if (t.settings.family && FAMILY_BLOCKED.has(cmd.name)) {
      return send(api, event.threadID, "🙏 Eta family group, ei command ta ekhane bondho. Bondhuder group e chalao 😊", { replyTo: event.messageID });
    }
    console.log(`[cmd] ${name} by ${event.senderID} in ${event.threadID}`);
    return cmd.run(api, event, args);
  }

  // Normal message: XP, react, AFK, context
  const user = await getUser(api, event.senderID);
  ai.noteMessage(event.threadID, user.name, body);
  language.observe(event.threadID, event.senderID, body);
  guard.autoReact(api, event);
  rank.giveXP(api, event).catch(() => {});
  await guard.checkAfk(api, event);

  if (/^prefix$/i.test(body)) return send(api, event.threadID, `🤖 Amar prefix: ${config.prefix}\nCommand dekhte: ${config.prefix}help`);
  if (await fun.checkQuizAnswer(api, event)) return;

  // Keu Shueb er kotha jiggesh korle (shueb ke? / who made you?) creator card + chhobi
  if (creator.isAsking(body) && creator.cooldownOk(event.threadID)) return creator.sendCard(api, event.threadID, event.messageID);

  // Inbox e mention lage na, shob message-i bot er jonno
  if (isDM || isTalkingToBot(event, botID)) {
    if (!isOwner(event.senderID) && onCooldown(event.senderID)) return;
    if (isDM && (await dmRateLimited(api, event))) return;
    return aiReply(api, event, isDM ? body : stripMentions(event));
  }

  if (await guard.checkGali(api, event)) return;
  aichat.maybeAutoFun(api, event).catch(() => {});
}

const voice = require("./lib/voice");
const fill = (text, name) => text.replace(/\{name\}/g, `@${name}`);
// Event, welcome, leave er line gula ekhon lib/voice.js e (বাংলা, English, Banglish, onek variation)
const EVENT_LINES = voice.LINES;

async function handleEvent(api, event, botID) {
  if (!store.isApproved(event.threadID) && !config.allowedThreads.includes(String(event.threadID))) {
    const added = (event.logMessageData?.addedParticipants || []).some((p) => String(p.userFbId) === botID);
    if (added) console.log(`[notun group] ${event.threadID} e add holam. Approve korte oikhane Shueb "${config.prefix}approve" likhbe.`);
    return;
  }
  const t = store.thread(event.threadID);
  if (t.sleeping) return;
  const type = event.logMessageType;
  const d = event.logMessageData || {};

  if (type === "log:subscribe") {
    for (const p of d.addedParticipants || []) {
      const id = String(p.userFbId);
      if (id === botID) {
        await send(api, event.threadID, voice.line("botJoin", voice.groupLang(event.threadID), { bot: config.botName, prefix: config.prefix }));
        continue;
      }
      if (!t.settings.welcome) continue;
      const name = p.fullName || (await getName(api, id));
      await send(api, event.threadID, fill(t.custom.welcome || voice.line("welcome", voice.groupLang(event.threadID)), name), { mentionList: [{ id, name }] });
    }
    return;
  }
  if (type === "log:unsubscribe") {
    const id = String(d.leftParticipantFbId || "");
    if (!id || id === botID || !t.settings.welcome) return;
    const name = await getName(api, id);
    return send(api, event.threadID, fill(t.custom.leave || voice.line("goodbye", voice.groupLang(event.threadID)), name).replace(`@${name}`, name));
  }

  if (!t.settings.events || String(event.author) === botID) return;
  const say = (key, x = "", who = "") => send(api, event.threadID, voice.line(key, voice.groupLang(event.threadID)).replace("{x}", x).replace("{who}", who));

  if (type === "log:thread-name" && d.name) return say("name", d.name);
  if (type === "log:user-nickname") {
    const who = await getName(api, d.participant_id);
    return d.nickname ? say("nick", d.nickname, who) : say("nickClear", "", who);
  }
  if (type === "log:thread-admins") {
    clearAdminCache(event.threadID);
    if (String(d.TARGET_ID) === botID) {
      return send(api, event.threadID, voice.line(d.ADMIN_EVENT === "add_admin" ? "botAdmin" : "botUnadmin", voice.groupLang(event.threadID)));
    }
    const who = await getName(api, d.TARGET_ID);
    return say(d.ADMIN_EVENT === "add_admin" ? "adminAdd" : "adminRemove", "", who);
  }
  if (type === "log:thread-icon") return say("icon", d.thread_quick_reaction_emoji || d.thread_icon || "");
  if (type === "log:thread-color") return say("color");
  if (type === "log:thread-call" && (d.event === "group_call_started" || /started/i.test(event.logMessageBody || ""))) return say("call");
}

// ---------- Login ----------
const appStateFile = path.resolve(__dirname, config.appStatePath);
let appState;
try {
  appState = JSON.parse(fs.readFileSync(appStateFile, "utf8"));
} catch {
  console.error(`❌ ${config.appStatePath} pawa jacche na ba thik format e nai. README dekho.`);
  process.exit(0); // 0 dile launcher bar bar restart korbe na
}
if (!config.geminiKey) console.warn("⚠️ GEMINI_API_KEY nai: AI adda kaj korbe na, baki commands cholbe.");
if (!config.ownerIds.length) console.warn("⚠️ OWNER_IDS nai: /restart kew chalate parbe na. Bot chalu hole /id diye nijer ID nao.");

console.log("Facebook e login hocche...");
login({ appState }, { online: true, updatePresence: false, selfListen: false, listenEvents: true, autoMarkDelivery: false }, (err, api) => {
  if (err) {
    console.error("❌ Login hoy nai. appstate.json purono hoye gechhe hote pare, notun kore export koro.\n", err?.error || err?.message || err);
    process.exit(0);
  }
  const botID = String(api.getCurrentUserID());
  console.log(`✅ ${config.botName} chalu! Bot account ID: ${botID}`);
  if (config.allowedThreads.length) console.log(`Shudhu ei group gulay kaj korbe: ${config.allowedThreads.join(", ")}`);

  api.listenMqtt(async (err, event) => {
    if (err) return console.error("Listen error:", err?.error || err?.message || err);
    if (!event) return;
    // Debug: kon message ashche window e dekhay
    if (event.type === "message" || event.type === "message_reply") console.log(`[msg] ${event.threadID} ${event.senderID}: ${(event.body || "[chhobi/sticker]").slice(0, 40)}`);
    else if (event.type === "event") console.log(`[event] ${event.threadID} ${event.logMessageType}`);
    if (config.allowedThreads.length && !config.allowedThreads.includes(String(event.threadID))) return;
    try {
      if (event.type === "message" || event.type === "message_reply") await handleMessage(api, event, botID);
      else if (event.type === "event") await handleEvent(api, event, botID);
    } catch (e) {
      console.error("Handler error:", e);
    }
  });
});

const stopBot = () => { store.flush(); process.exit(0); };
process.on("SIGINT", stopBot);
process.on("SIGTERM", stopBot);
process.on("unhandledRejection", (e) => console.error("Unhandled:", e?.message || e));
