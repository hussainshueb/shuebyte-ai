// Fun & Social: quote ai, movie, compliment, birthday
const data = require("../lib/data");
const ai = require("../lib/ai");
const { pick, getName, send, downloadAsStream, getJSON, targetOf, isCreator } = require("../lib/helpers");

const short = (s, n) => (s && s.length > n ? s.slice(0, n).trim() + "..." : s || "");

// Target na thakle je command dilo sei
async function targetOrSelf(api, event) {
  return (await targetOf(api, event)) || { id: event.senderID, name: await getName(api, event.senderID) };
}

async function imageStream(url) {
  try {
    return await downloadAsStream(url, "jpg");
  } catch {
    return undefined; // chhobi na pele shudhu text
  }
}

module.exports = [
  {
    name: "quote",
    aliases: ["funnyquote"],
    help: "[ai] - notun AI funny quote",
    async run(api, event) {
      try {
        return send(api, event.threadID, "📜 " + (await ai.once(
          "Ekta notun, choto, family-friendly funny 'life quote' bolo Banglish e, Shuebyte AI er Gen Z style e. Shudhu quote ta likho, 1-2 line."
        )));
      } catch {
        // AI na cholle purono list theke
        return send(api, event.threadID, `📜 Shuebyte er bani:\n"${pick(data.quotes)}"`);
      }
    },
  },

  {
    name: "movie",
    aliases: ["film"],
    help: "[genre/mood] - movie recommendation",
    async run(api, event, args) {
      const mood = args.join(" ").trim();
      try {
        const r = await ai.once(
          `Amake 3 ta bhalo movie recommend koro${mood ? ` ei genre/mood e: "${mood}"` : " (jekono genre, mix kore)"}. ` +
            "Format: protita line e '🎬 Naam (bochor) - 1 line e keno dekhbo' Banglish e. Shuru te Shuebyte AI er Gen Z style e 1 line, tarpor list. Adult/18+ movie na."
        );
        return send(api, event.threadID, r);
      } catch {
        // AI na cholle list theke
        const list = [...data.movies].sort(() => Math.random() - 0.5).slice(0, 3);
        return send(api, event.threadID, `🍿 Shuebyte er pick, trust me bro:\n${list.map((m) => "🎬 " + m).join("\n")}`);
      }
    },
  },

  {
    name: "compliment",
    aliases: ["prosongsha"],
    help: "@keu - compliment 💐",
    async run(api, event) {
      const t = await targetOrSelf(api, event);
      const line = isCreator(t.id, t.name) ? pick(data.creatorCompliments) : pick(data.compliments);
      return send(api, event.threadID, `💐 @${t.name}, ${line}`, { mentionList: [t] });
    },
  },

  {
    name: "bday",
    aliases: ["birthday", "hbd"],
    help: "@keu - birthday wish 🎂",
    async run(api, event) {
      const t = await targetOrSelf(api, event);
      let wish;
      try {
        wish = await ai.once(
          `Amar bondhu "${t.name}" er aaj birthday. Shuebyte AI er Gen Z style e Banglish e 2-3 line er moja, mishti birthday wish likho. ` +
            "Roast korle halka, kintu shesh e shubhechha thakbe. Shudhu wish ta likho, naam ta likhba na."
        );
      } catch {
        wish = pick(data.birthdayWishes);
      }
      return send(api, event.threadID, `🎂🎉 Happy Birthday @${t.name}! 🎉🎂\n${wish}`, { mentionList: [t] });
    },
  },

];
