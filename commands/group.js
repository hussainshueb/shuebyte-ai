// Group management: settings on/off, tagall, custom welcome/leave, bot ban, warns, AFK, group info.
const config = require("../lib/config");
const store = require("../lib/store");
const { send, getName, targetOf, isCreator, isOwner, canManage, groupMembers } = require("../lib/helpers");

const LABEL = {
  autoreact: "Auto react (keyword e emoji)",
  antigali: "Anti gali (nongra gali dile warning)",
  antiflood: "Anti spam",
  levelup: "Level up announce",
  welcome: "Welcome/leave message",
  events: "Group change e bot er comment",
  adminonly: "Shudhu admin command chalabe",
  family: "Family mode (bot bhodro, gali/roast/flirt bondho)",
  autofun: "Auto fun (hashir moment e bot nije moja comment kore)",
  context: "AI group er recent kotha bujhe uttor dibe (context)",
};

const needAdmin = (api, event) => send(api, event.threadID, "Eta shudhu group admin ba Shueb parbe 😏", { replyTo: event.messageID });

module.exports = [
  {
    name: "settings",
    aliases: ["setting", "config"],
    cat: "group",
    help: "group er feature on/off dekh",
    async run(api, event) {
      const s = store.thread(event.threadID).settings;
      const lines = Object.keys(LABEL).map((k) => `${s[k] ? "🟢" : "🔴"} ${k} - ${LABEL[k]}`);
      return send(api, event.threadID, `⚙️ Ei group er settings:\n${lines.join("\n")}\n\nBodlate (admin): ${config.prefix}set antigali on`);
    },
  },
  {
    name: "set",
    cat: "group",
    help: "<feature> on/off - feature chalu/bondho (admin)",
    async run(api, event, args) {
      if (!(await canManage(api, event))) return needAdmin(api, event);
      const [key, val] = [(args[0] || "").toLowerCase(), (args[1] || "").toLowerCase()];
      if (!(key in LABEL) || !["on", "off"].includes(val)) {
        return send(api, event.threadID, `Emon kore: ${config.prefix}set antigali on\nFeature: ${Object.keys(LABEL).join(", ")}`);
      }
      const t = store.thread(event.threadID);
      t.settings[key] = val === "on";
      store.save();
      return send(api, event.threadID, `${val === "on" ? "🟢" : "🔴"} ${LABEL[key]}: ${val.toUpperCase()}`);
    },
  },
  {
    name: "tagall",
    aliases: ["all", "everyone"],
    cat: "group",
    help: "[message] - shobaike tag (admin)",
    async run(api, event, args) {
      if (!event.isGroup) return send(api, event.threadID, "Eta shudhu group e.");
      if (!(await canManage(api, event))) return needAdmin(api, event);
      const botID = String(api.getCurrentUserID());
      const members = (await groupMembers(api, event.threadID)).filter((m) => m.id !== botID);
      if (!members.length) return send(api, event.threadID, "Member list pelam na 😅");
      const head = `📢 ${args.join(" ") || "Shobai haajir! Roll call 😤"}\n`;
      for (let i = 0; i < members.length; i += 40) {
        const chunk = members.slice(i, i + 40);
        await send(api, event.threadID, (i ? "" : head) + chunk.map((m) => `@${m.name}`).join(" "), { mentionList: chunk });
      }
    },
  },
  {
    name: "setwelcome",
    cat: "group",
    help: "<lekha> - nijer welcome message, {name} = notun jon (admin). 'reset' = default",
    async run(api, event, args) {
      if (!(await canManage(api, event))) return needAdmin(api, event);
      const t = store.thread(event.threadID);
      const text = args.join(" ").trim();
      if (!text) return send(api, event.threadID, `Emon kore: ${config.prefix}setwelcome Welcome {name}! Biryani ana lagbe 🍛`);
      if (text === "reset") delete t.custom.welcome;
      else t.custom.welcome = text;
      store.save();
      return send(api, event.threadID, text === "reset" ? "Welcome message default e fire gelo." : "✅ Notun welcome message set holo!");
    },
  },
  {
    name: "setleave",
    cat: "group",
    help: "<lekha> - nijer bidaay message, {name} = je gelo (admin)",
    async run(api, event, args) {
      if (!(await canManage(api, event))) return needAdmin(api, event);
      const t = store.thread(event.threadID);
      const text = args.join(" ").trim();
      if (!text) return send(api, event.threadID, `Emon kore: ${config.prefix}setleave {name} palalo! 🏃`);
      if (text === "reset") delete t.custom.leave;
      else t.custom.leave = text;
      store.save();
      return send(api, event.threadID, text === "reset" ? "Leave message default e fire gelo." : "✅ Notun leave message set holo!");
    },
  },
  {
    name: "warn",
    cat: "group",
    help: "@keu [karon] - kauke warning dao (admin)",
    async run(api, event, args) {
      if (!(await canManage(api, event))) return needAdmin(api, event);
      const t = await targetOf(api, event);
      if (!t) return send(api, event.threadID, `Kake? ${config.prefix}warn @keu [karon]`, { replyTo: event.messageID });
      if (String(t.id) === String(api.getCurrentUserID())) return send(api, event.threadID, "Amake warning? Ami to shobcheye bhodro bot 😇");
      if (isOwner(t.id) || isCreator(t.id, t.name)) return send(api, event.threadID, "Shueb ke warning? Tor shahosh dekhe ami shocked 💀");
      const reason = args.join(" ").split(`@${t.name}`).join(" ").replace(/@\S+/g, "").replace(/\s+/g, " ").trim().slice(0, 150);
      const u = store.user(t.id);
      u.warns[event.threadID] = (u.warns[event.threadID] || 0) + 1;
      store.save();
      const n = u.warns[event.threadID];
      let body = `⚠️ @${t.name} ke warning dewa holo! (${Math.min(n, 3)}/3)${reason ? `\n📝 Karon: ${reason}` : ""}`;
      if (n >= 3) body += "\n🚨 3 bar hoye gelo! Admin ra dekho, eke ki korbe 👀";
      return send(api, event.threadID, body, { mentionList: [t] });
    },
  },
  {
    name: "warns",
    cat: "group",
    help: "[@keu] - koto warning (reset: /warns reset @keu, admin)",
    async run(api, event, args) {
      const t = (await targetOf(api, event)) || { id: event.senderID, name: await getName(api, event.senderID) };
      const u = store.user(t.id);
      if (args[0] === "reset") {
        if (!(await canManage(api, event))) return needAdmin(api, event);
        delete u.warns[event.threadID];
        store.save();
        return send(api, event.threadID, `🧽 ${t.name} er warning muche dilam.`);
      }
      return send(api, event.threadID, `⚠️ ${t.name}: ${u.warns[event.threadID] || 0} ta warning`);
    },
  },
  {
    name: "afk",
    cat: "group",
    help: "[karon] - AFK, keu mention dile bot janiye dibe",
    async run(api, event, args) {
      const u = store.user(event.senderID);
      u.afk = { at: Date.now(), reason: args.join(" ").slice(0, 100) };
      store.save();
      return send(api, event.threadID, `💤 Thik ache, ja. Keu dakle bolbo tui ${u.afk.reason ? `"${u.afk.reason}"` : "busy"}.`, { replyTo: event.messageID });
    },
  },
  {
    name: "groupinfo",
    aliases: ["gcinfo", "boxinfo"],
    cat: "group",
    help: "group er info",
    async run(api, event) {
      try {
        const i = await api.getThreadInfo(event.threadID);
        const t = store.thread(event.threadID);
        return send(api, event.threadID,
          `🏫 ${i.threadName || "Naam nai"}\n👥 Member: ${(i.participantIDs || []).length}\n👮 Admin: ${(i.adminIDs || []).length}\n` +
          `💬 Message: ${i.messageCount ?? "?"}\n${i.emoji ? `😀 Emoji: ${i.emoji}` : ""}`.trim());
      } catch {
        return send(api, event.threadID, "Info ante parlam na 😅");
      }
    },
  },
];
