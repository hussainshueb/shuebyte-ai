const config = require("../lib/config");
const { send, getName, targetOf, isCreator, isOwner, isGroupAdmin } = require("../lib/helpers");

const startedAt = Date.now();
const RESTART_CODE = 2;


module.exports = [
  {
    name: "kick",
    help: "@keu - group theke ber kore (shudhu admin)",
    async run(api, event) {
      if (!event.isGroup) return send(api, event.threadID, "Eta shudhu group e kaj kore.");
      if (!isOwner(event.senderID) && !(await isGroupAdmin(api, event.threadID, event.senderID))) {
        return send(api, event.threadID, "Tui admin na bhai, kick korte parbi na 😏");
      }
      const target = await targetOf(api, event);
      if (!target) return send(api, event.threadID, "Kake kick korbo? Mention koro ba tar message e reply diye /kick likho.");
      if (target.id === api.getCurrentUserID()) return send(api, event.threadID, "Nijeke kick korbo? Eto boka na ami 😤");
      if (isOwner(target.id) || isCreator(target.id, target.name)) return send(api, event.threadID, "Shueb ke kick? Agey nijeke kick kor, beyadob! 😤");
      if (!(await isGroupAdmin(api, event.threadID, api.getCurrentUserID()))) {
        return send(api, event.threadID, "Amake age group admin banao, tarpor kick korte parbo.");
      }
      await send(api, event.threadID, `👢 Bidaay @${target.name}!`, { mentionList: [target] });
      try {
        const r = await api.gcmember("remove", target.id, event.threadID);
        if (r?.type === "error_gc") send(api, event.threadID, `Kick hoyni: ${r.error}`);
      } catch (e) {
        send(api, event.threadID, "Kick korte parlam na 😅");
        console.error("Kick error:", e?.message || e);
      }
    },
  },
  {
    name: "del",
    aliases: ["delete", "unsend"],
    help: "bot er message e reply diye likho, bot message ta muche dibe",
    async run(api, event) {
      const r = event.messageReply;
      if (!r) return send(api, event.threadID, "Kon message muchbo? Amar message er upor reply kore /del likh, gadha 😤");
      if (String(r.senderID) !== String(api.getCurrentUserID())) {
        return send(api, event.threadID, "Ami shudhu nijer lekha muchte pari, onner ta na 😤");
      }
      try {
        await api.unsendMessage(r.messageID);
      } catch (e) {
        console.error("Unsend error:", e?.message || e);
        send(api, event.threadID, "Muchte parlam na, error khelam 😅");
      }
    },
  },
  {
    name: "restart",
    help: "bot abar chalu kore (shudhu owner)",
    async run(api, event) {
      if (!isOwner(event.senderID)) return send(api, event.threadID, "Shudhu boss restart dite pare 😎");
      await send(api, event.threadID, "🔄 Restart hocche... 10 second por fire ashchi!");
      setTimeout(() => process.exit(RESTART_CODE), 1500);
    },
  },
  {
    name: "uptime",
    help: "bot koto khon chalu",
    async run(api, event) {
      const s = Math.floor((Date.now() - startedAt) / 1000);
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
      return send(api, event.threadID, `⏱️ ${h} ghonta ${m} minute dhore jege achi, ektu ghumate deo 😴`);
    },
  },
  {
    name: "creator",
    aliases: ["owner", "shueb"],
    help: "ke amake baniyeche",
    async run(api, event) {
      return require("../lib/creator").sendCard(api, event.threadID, event.messageID);
    },
  },
  {
    name: "id",
    help: "tor ar group er ID",
    async run(api, event) {
      const n = await getName(api, event.senderID);
      return send(api, event.threadID, `👤 ${n}: ${event.senderID}\n💬 Group ID: ${event.threadID}`);
    },
  },
];

module.exports.isOwner = isOwner;
