// 🤪 Funny Generators: excuse, lie, pickup, prediction, fakechat, breaking/news, story, sorry, propose, divorce,
// marriage, complaint, job, salary, biodata, bio
const config = require("../lib/config");
const data = require("../lib/data");
const { chatContext, userText } = require("../lib/aictx");
const { gen, who, self, targetOrSelf, FICTION } = require("../lib/gen");
const ai = require("../lib/ai");
const limits = require("../lib/limits");
const { aiOpts } = require("../lib/aictx");
const { send, pick, getName, targetOf, mentionedUsers, isCreator, isOwner } = require("../lib/helpers");

const P = config.prefix;
const topicOf = (args) => userText(args.filter((a) => !a.startsWith("@")).join(" "), 200);
const about = (topic, fallback) => (topic ? `Topic: <<<${topic}>>>` : fallback);
const PROTECT = [
  "Shueb boss er biruddhe? Eta amar dara hobe na 😤 onno kauke try kor.",
  "Creator ke niye eta? Nope, loyalty level 100 😎",
];

/** Je command e target lagbei: mention/reply na thakle usage dekhay. */
async function needTarget(api, event, usage) {
  const t = await targetOf(api, event);
  if (!t) send(api, event.threadID, usage, { replyTo: event.messageID });
  return t;
}

/** Chat theke context, ba random. */
function chatOr(event, topic, randomText) {
  if (topic) return `Topic: <<<${topic}>>>`;
  const ctx = chatContext(event, 15);
  return ctx ? `Group er ei recent adda theke idea nao (shudhu naam ar topic, notun personal tottho na):\n<<<\n${ctx}\n>>>` : randomText;
}

module.exports = [
  {
    name: "excuse",
    cat: "funny",
    help: "[situation] - hashyokor oshombhob ojuhat",
    run: (api, event, args) =>
      gen(api, event, {
        task: `${about(topicOf(args), "Situation: random (class miss, late, homework, treat na deya)")}\n3 ta ridiculous, over-the-top kintu moja excuse dao. Numbered list, protita 1-2 line.`,
        header: "🙄 ",
        langText: args.join(" "),
      }),
  },
  {
    name: "lie",
    aliases: ["boast"],
    cat: "funny",
    help: "[topic] - moja fictional mittha/brag",
    run: (api, event, args) =>
      gen(api, event, {
        task: `${about(topicOf(args), "Topic: random")}\n3 ta shpashto fictional, oshombhob, hashyokor 'mittha kotha'/brag dao (jemon 'ami kal Messi ke dribble korechi'). Jeno shobai bujhe eta moja.`,
        header: "🤥 ",
        fictional: true,
        langText: args.join(" "),
      }),
  },
  {
    name: "pickup",
    aliases: ["pickupline", "line"],
    cat: "funny",
    help: "[@keu] - cheesy pickup line 😏 (AI, na cholle list theke)",
    async run(api, event, args) {
      const t = await targetOf(api, event);
      const a = await getName(api, event.senderID);
      const head = t ? `😏 ${a} → @${t.name}:\n` : "😏 ";
      return gen(api, event, {
        task: `${t ? `${await who(api, t)} er jonno` : "Jekono karo jonno"} 1 ta notun, cheesy kintu wholesome pickup line dao. Sexual ba shorir niye na. Shudhu line ta.`,
        header: head,
        mentionList: t ? [t] : [],
        langText: args.join(" "),
        fallback: () => `"${pick(data.pickupLines)}"`, // AI na cholle purono list theke
      });
    },
  },
  {
    name: "prediction",
    aliases: ["predict"],
    cat: "funny",
    help: "[@keu] - fictional bhobishyot bani",
    async run(api, event, args) {
      const t = await targetOrSelf(api, event);
      return gen(api, event, {
        task: `${await who(api, t)} er 5 bochor porer moja, fictional bhobishyot (3-4 line, specific ar absurd). Kono kharap ghotona, oshukh, mrittu na. ${topicOf(args) ? `Topic: <<<${topicOf(args)}>>>` : ""}`,
        header: `🔮 @${t.name} er future:\n`,
        fictional: true,
        mentionList: [t],
      });
    },
  },
  {
    name: "fakechat",
    aliases: ["fchat"],
    cat: "funny",
    help: "[@a @b] [topic] - fictional chat conversation",
    async run(api, event, args) {
      const m = await mentionedUsers(api, event);
      const people = m.length >= 2 ? m.slice(0, 2) : m.length === 1 ? [await self(api, event), m[0]] : [];
      const names = people.length ? `${await who(api, people[0])} ar ${await who(api, people[1])}` : "duijon kalponik bondhu";
      return gen(api, event, {
        task: `${names} er moddhe ekta moja, FICTIONAL Messenger chat banao (8-10 line, "Naam: message" format). ${about(topicOf(args), "Topic: random deshi situation")}. Kauke kharap dekhano ba shotti obhijog na.`,
        header: `💬 FAKE CHAT${people.length ? `: @${people[0].name} × @${people[1].name}` : ""}\n\n`,
        fictional: true,
        mentionList: people,
      });
    },
  },
  {
    name: "breaking",
    aliases: ["news", "fakenews"],
    cat: "funny",
    help: "[topic] - group er adda niye fake breaking news 📰",
    run: (api, event, args) =>
      gen(api, event, {
        task: `${chatOr(event, topicOf(args), "Topic: random group member der moja kando")}\nEta niye TV news style e ekta fake BREAKING NEWS report likho (headline + 3-5 line report + 'reporter' er naam). Pura ta shpashto moja ar fictional, kono shotti oporadh ba serious obhijog na.`,
        header: "🚨 BREAKING NEWS\n",
        fictional: true,
        langText: args.join(" "),
      }),
  },
  {
    name: "story",
    aliases: ["golpo"],
    cat: "funny",
    help: "[topic | random] - moja golpo (topic na dile group er adda theke)",
    run: (api, event, args) => {
      const topic = topicOf(args);
      const rnd = /^random$/i.test(topic);
      return gen(api, event, {
        task: `${rnd ? "Topic: random" : chatOr(event, topic, "Topic: random")}\nEkta choto (8-10 line), moja golpo likho, shuru-majh-shesh soho, shesh e twist. Group member der naam thakle shudhu naam use koro.`,
        header: "📖 ",
        fictional: !rnd,
        langText: args.join(" "),
      });
    },
  },
  {
    name: "sorry",
    aliases: ["apology"],
    cat: "funny",
    help: "[@keu] [karon] - overdramatic maafi",
    async run(api, event, args) {
      const t = await targetOf(api, event);
      return gen(api, event, {
        task: `${t ? `${await who(api, t)} er kache` : "Group er kache"} ekta overdramatic, filmy maafi-nama likho (4-6 line). ${about(topicOf(args), "Karon: chhoto kichu (seen kore reply na deya)")}.`,
        header: t ? `🙏 @${t.name}, ` : "🙏 ",
        mentionList: t ? [t] : [],
        langText: args.join(" "),
      });
    },
  },
  {
    name: "propose",
    aliases: ["proposal"],
    cat: "funny",
    help: "@keu - fictional filmy biyer proposal 💍",
    async run(api, event) {
      const t = await needTarget(api, event, `Kake? ${P}propose @keu (ba tar message e reply)`);
      if (!t) return;
      const me = await self(api, event);
      return gen(api, event, {
        task: `${await who(api, me)} theke ${await who(api, t)} ke ekta over-the-top, filmy, moja biyer proposal (fictional). 4-6 line, wholesome, kono sexual kotha na.`,
        header: `💍 @${t.name}\n`,
        fictional: true,
        mentionList: [t],
      });
    },
  },
  {
    name: "divorce",
    cat: "funny",
    help: "@keu - moja divorce notice (fictional)",
    async run(api, event) {
      const t = await needTarget(api, event, `Kake? ${P}divorce @keu`);
      if (!t) return;
      if (isCreator(t.id, t.name)) return send(api, event.threadID, pick(PROTECT), { replyTo: event.messageID });
      const me = await self(api, event);
      return gen(api, event, {
        task: `${await who(api, me)} theke ${await who(api, t)} ke ekta moja, fake 'divorce notice' (bondhuttyo/group er): karon gula hashyokor (shesh chips khawa, meme na deya). Official notice format e, 5-7 line.`,
        header: `📜 @${t.name}\n`,
        fictional: true,
        mentionList: [t],
      });
    },
  },
  {
    name: "marriage",
    aliases: ["biye", "wedding"],
    cat: "funny",
    help: "@a @b - shundor biyer invitation card 💍 (fictional)",
    async run(api, event) {
      const m = await mentionedUsers(api, event);
      let a, b;
      if (m.length >= 2) [a, b] = m;
      else if (m.length === 1) [a, b] = [await self(api, event), m[0]];
      else {
        const t = await targetOf(api, event);
        if (!t) return send(api, event.threadID, `Kader biye? ${P}marriage @bor @kone\n(Ekjon ke mention korle tor shathe biye hobe 😏)`, { replyTo: event.messageID });
        [a, b] = [await self(api, event), t];
      }
      if (String(a.id) === String(b.id)) return send(api, event.threadID, "Nijer shathe nijer biye? 💀 Duijon alada manush mention kor.", { replyTo: event.messageID });
      const wait = limits.take(`gen:${event.senderID}`, 6, 60_000);
      if (wait && !isOwner(event.senderID)) return send(api, event.threadID, `😮‍💨 Bro slow down! ${wait} second por abar.`, { replyTo: event.messageID });
      const opts = aiOpts(event);
      let info = {};
      try {
        info = (await ai.creativeJSON(
          `"${a.name}" ar "${b.name}" er ekta moja, fictional biyer invitation card er tottho banao. Shob Roman horofe (English/Banglish), kono emoji na.\n` +
          '"date": ekta shundor date (jemon "Friday, 14 February 2027"), "time": choto (jemon "Sondha 7 ta"), ' +
          '"venue": moja kintu bastob-shonar moto jayga (max 6 shobdo), "menu": 3-4 ta deshi khabar, "note": 1 ta hashir line (dress code ba gift rule), max 8 shobdo.\n' +
          'Format: {"date":"...","time":"...","venue":"...","menu":"...","note":"..."}',
          opts
        )) || {};
      } catch {
        info = {
          date: pick(["Friday, 14 February 2027", "Saturday, 1 May 2027", "Friday, 10 December 2027"]),
          time: pick(["Sondha 7 ta", "Dupur 1 ta", "Raat 8 ta"]),
          venue: pick(["Group chat er majhkhane", "Tong er cha er dokan", "Basundhara Convention Hall"]),
          menu: pick(["Kacchi, borhani, jali kabab, firni", "Morog polao, roast, doi, mishti", "Tehari, kabab, borhani, jorda"]),
          note: pick(["Gift: shudhu cash, cheque na", "Dress code: lungi + sneakers", "Late ashle kacchi pabi na"]),
        };
      }
      const body = `💍 Shubho Bibaho! 💍\n@${a.name} ❤️ @${b.name}\nShobar dawat roilo 🎉${FICTION}`;
      try {
        const cards = require("../lib/cards");
        const [pa, pb] = await Promise.all([cards.profilePic(api, event.threadID, a.id), cards.profilePic(api, event.threadID, b.id)]);
        const png = await require("../lib/marriagecard").makeMarriageCard({ name: a.name, avatar: pa }, { name: b.name, avatar: pb }, info || {});
        return cards.sendCard(api, event.threadID, png, body, [a, b], event.messageID);
      } catch (e) {
        console.error("[marriage]", e.message);
        return send(api, event.threadID, `${body}\n\n📅 ${info.date || ""} · ${info.time || ""}\n📍 ${info.venue || ""}\n🍛 ${info.menu || ""}`, { replyTo: event.messageID, mentionList: [a, b] });
      }
    },
  },
  {
    name: "complaint",
    aliases: ["nalish"],
    cat: "funny",
    help: "@keu - fictional nalish-patro",
    async run(api, event, args) {
      const t = await needTarget(api, event, `Kar biruddhe? ${P}complaint @keu [karon]`);
      if (!t) return;
      if (isCreator(t.id, t.name)) return send(api, event.threadID, pick(PROTECT), { replyTo: event.messageID });
      return gen(api, event, {
        task: `${await who(api, t)} er biruddhe ekta moja, official-style fictional complaint letter (Bisoy, 3-5 point obhijog, nibedon). Obhijog gula tuchchho ar hashyokor (jemon shob message e 'hmm'). ${topicOf(args) ? `Hint: <<<${topicOf(args)}>>>` : ""}`,
        header: `📝 @${t.name}\n`,
        fictional: true,
        mentionList: [t],
      });
    },
  },
  {
    name: "job",
    cat: "funny",
    help: "[@keu] - oshombhob fictional chakri",
    async run(api, event) {
      const t = await targetOrSelf(api, event);
      return gen(api, event, {
        task: `${await who(api, t)} ke ekta ridiculous fictional chakri assign koro: job title, company, daily kaj, benefit (3-5 line).`,
        header: `💼 @${t.name}\n`,
        fictional: true,
        mentionList: [t],
      });
    },
  },
  {
    name: "salary",
    cat: "funny",
    help: "[@keu] - fictional salary slip",
    async run(api, event) {
      const t = await targetOrSelf(api, event);
      return gen(api, event, {
        task: `${await who(api, t)} er moja fictional salary slip: basic, bonus, deduction (jemon 'group e late reply: -2 samosa'), net pay oshombhob ekoke (cha, kacchi, data pack). 5-7 line.`,
        header: `💸 @${t.name}\n`,
        fictional: true,
        mentionList: [t],
      });
    },
  },
  {
    name: "biodata",
    aliases: ["resume", "cv"],
    cat: "funny",
    help: "[@keu] - hashyokor fictional CV",
    async run(api, event) {
      const t = await targetOrSelf(api, event);
      return gen(api, event, {
        task: `${await who(api, t)} er moja fictional CV: Objective, Skills (3), Experience (2), Achievement, Reference. Protita 1 line, absurd kintu bondhu-shulov.`,
        header: `📄 @${t.name}\n`,
        fictional: true,
        mentionList: [t],
      });
    },
  },
  {
    name: "bio",
    cat: "funny",
    help: "[vibe] - 3 ta moja social media bio",
    run: (api, event, args) =>
      gen(api, event, {
        task: `${about(topicOf(args), "Vibe: random")}\n3 ta moja, choto (max 15 shobdo) Instagram/Facebook bio dao, alada style e. Numbered.`,
        header: "✨ ",
        langText: args.join(" "),
      }),
  },
];
