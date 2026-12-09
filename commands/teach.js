// Teach system: group er bondhura bot ke notun reply shekhate pare.
// /teach kire bot = ki re gadha, ki khobor?  →  keu "kire bot" likhle bot oi reply dibe.
const config = require("../lib/config");
const store = require("../lib/store");
const { send, pick, canManage } = require("../lib/helpers");

const MAX_TRIGGERS = 300;
const MAX_REPLIES = 10;
const norm = (s) => String(s || "").toLowerCase().replace(/[!?.,।]+$/g, "").replace(/\s+/g, " ").trim();

module.exports = [
  {
    name: "teach",
    aliases: ["shikha"],
    cat: "teach",
    help: "<kotha> = <reply> - Shuebyte ke notun reply shekha",
    async run(api, event, args) {
      const text = args.join(" ");
      const sep = text.includes("=") ? "=" : text.includes("|") ? "|" : null;
      if (!sep) {
        return send(api, event.threadID,
          `📚 Emon kore shekha:\n${config.prefix}teach kire bot = ki re gadha, ki khobor? 😏\n\n` +
          `Ekadhik reply dite " | " diye alada kor. List: ${config.prefix}teachlist, muchte: ${config.prefix}unteach <kotha>`);
      }
      const i = text.indexOf(sep);
      const trigger = norm(text.slice(0, i));
      const replies = text.slice(i + 1).split(sep === "=" ? "|" : "||").map((r) => r.trim()).filter(Boolean);
      if (!trigger || !replies.length) return send(api, event.threadID, "Kotha ar reply duitai lagbe, gadha 😤");
      if (trigger.startsWith(config.prefix)) return send(api, event.threadID, "Command diye teach kora jabe na 😤");
      if (trigger.length > 80 || replies.some((r) => r.length > 300)) return send(api, event.threadID, "Eto boro? Choto kore likh (kotha 80, reply 300 okkhor) ✂️");

      const t = store.thread(event.threadID);
      if (!t.teach[trigger] && Object.keys(t.teach).length >= MAX_TRIGGERS) {
        return send(api, event.threadID, "Amar memory full 📓 kichu purono teach muche felo.");
      }
      const entry = (t.teach[trigger] ||= { replies: [], by: event.senderID });
      for (const r of replies) if (!entry.replies.includes(r)) entry.replies.push(r);
      entry.replies = entry.replies.slice(-MAX_REPLIES);
      store.save();
      return send(api, event.threadID, `✅ Shikhe nilam! Keu "${trigger}" likhle ami bolbo:\n${entry.replies.map((r) => "• " + r).join("\n")}`);
    },
  },
  {
    name: "unteach",
    aliases: ["forget"],
    cat: "teach",
    help: "<kotha> - shekhano reply muche fel",
    async run(api, event, args) {
      const trigger = norm(args.join(" "));
      const t = store.thread(event.threadID);
      const entry = t.teach[trigger];
      if (!entry) return send(api, event.threadID, `"${trigger}" to ami shikhi-i nai 🤔`);
      if (String(entry.by) !== String(event.senderID) && !(await canManage(api, event))) {
        return send(api, event.threadID, "Je shikhiyeche she ba admin-i muchte parbe 😏");
      }
      delete t.teach[trigger];
      store.save();
      return send(api, event.threadID, `🧽 "${trigger}" bhule gelam.`);
    },
  },
  {
    name: "teachlist",
    aliases: ["teachs"],
    cat: "teach",
    help: "ki ki shekhano ache",
    async run(api, event) {
      const keys = Object.keys(store.thread(event.threadID).teach);
      if (!keys.length) return send(api, event.threadID, `Ekhono kichu shekhash nai. ${config.prefix}teach diye shuru kor 📚`);
      return send(api, event.threadID, `📓 Shuebyte er khata (${keys.length} ta):\n` + keys.slice(0, 60).map((k) => `• ${k}`).join("\n") + (keys.length > 60 ? "\n..." : ""));
    },
  },
];

/** Message ta kono shekhano kotha hole reply dey. Dile true. */
module.exports.checkTeach = async function (api, event) {
  const t = store.thread(event.threadID);
  if (!t.settings.teach) return false;
  const entry = t.teach[norm(event.body)];
  if (!entry?.replies?.length) return false;
  await send(api, event.threadID, pick(entry.replies), { replyTo: event.messageID });
  return true;
};
