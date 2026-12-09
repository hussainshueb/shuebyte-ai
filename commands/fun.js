const data = require("../lib/data");
const ai = require("../lib/ai");
const fs = require("fs");
const path = require("path");
const { pick, getName, send, downloadAsStream, getJSON, mentionedUsers, targetOf, isCreator } = require("../lib/helpers");
const language = require("../lib/language");
const store = require("../lib/store");

/** Command chalano manush kon bhashay kotha bole (user/group setting > shesh message). */
function senderLang(event) {
  return language.resolve({
    threadID: event.threadID,
    userID: event.senderID,
    text: "",
    userPref: store.user(event.senderID).lang,
    groupPref: event.isGroup === false ? null : store.thread(event.threadID).lang,
  }).lang;
}

const PROTECT_LINES = [
  "EI! Shueb ke {verb}? Or matha te shudhu bhalo jinish! Tui-i to asol gadha 😤 Ja, touch grass kor!",
  "CHUP! Amar creator ke {verb} chash? Bro bhabche she main character 💀",
  "Shueb amake baniyeche, ar tui take {verb} korbi? Tor shahosh to kom na, ulluk! 😤",
];
const protectReply = (verb) => pick(PROTECT_LINES).replace("{verb}", verb);

const pendingQuiz = new Map(); // threadID -> { answer, text, expires }

// Duijon er naam theke shob shomoy eki percent ashe (bar bar check korle bodlay na)
function lovePercent(a, b) {
  const key = [a, b].sort().join("|");
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 101;
}

function loveComment(p) {
  if (p >= 90) return "Kazi office er address pathabo? 💍";
  if (p >= 70) return "Bhalo chemistry ache 😏";
  if (p >= 50) return "Chesta korle hobe, chocolate kine de 🍫";
  if (p >= 30) return "Hmm... bondhu thakai bhalo 🙂";
  return "Bhai, onno kauke khoj 💀";
}

// ---- Love poster ----
const profilePic = (api, threadID, userID) => require("../lib/cards").profilePic(api, threadID, userID);

/** Poster banay pathay. Kono problem hole shudhu text pathay. */
async function sendLovePoster(api, event, a, b, p, textBody) {
  try {
    const { makeLoveCard } = require("../lib/lovecard");
    const [pa, pb] = await Promise.all([profilePic(api, event.threadID, a.id), profilePic(api, event.threadID, b.id)]);
    const comment = loveComment(p).replace(/[\p{Extended_Pictographic}\u{FE0F}]/gu, "").trim();
    const png = await makeLoveCard({ name: a.name, avatar: pa }, { name: b.name, avatar: pb }, p, comment);
    const dir = path.join(__dirname, "..", "tmp");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `love-${Date.now()}.png`);
    fs.writeFileSync(file, png);
    const stream = fs.createReadStream(file);
    stream.on("close", () => fs.rm(file, { force: true }, () => {}));
    return send(api, event.threadID, textBody, { mentionList: [a, b], attachment: stream });
  } catch (e) {
    console.error("[love poster]", e.message);
    return send(api, event.threadID, textBody, { mentionList: [a, b] });
  }
}

async function actionGif(api, event, kind, lines) {
  const target = await targetOf(api, event);
  if (!target) return send(api, event.threadID, `Kake? Mention koro ba tar message e reply diye /${kind} likho.`);
  if (kind === "slap" && isCreator(target.id, target.name)) return send(api, event.threadID, protectReply("thappor dibi"));
  const a = await getName(api, event.senderID);
  const text = pick(lines).replace("{a}", a).replace("{b}", `@${target.name}`);
  let attachment;
  try {
    const j = await getJSON(`https://nekos.best/api/v2/${kind}`);
    if (j?.results?.[0]?.url) attachment = await downloadAsStream(j.results[0].url, "gif");
  } catch {
    // GIF na pele shudhu text-i jabe
  }
  return send(api, event.threadID, text, { mentionList: [target], attachment });
}

module.exports = [
  {
    name: "roast",
    help: "@keu - halka roast (AI)",
    async run(api, event) {
      const target = (await targetOf(api, event)) || { id: event.senderID, name: await getName(api, event.senderID) };
      if (isCreator(target.id, target.name)) return send(api, event.threadID, protectReply("roast korbi"));
      try {
        const r = await ai.once(
          `Amar bondhu "${target.name}" ke 2 line er ekta halka, moja roast koro. ` +
            "Chehara, dhormo, poribar, gali ba sexual kichu niye na. Shudhu roast ta likho, naam shuru te '@" + target.name + "' diye.",
        { lang: senderLang(event) }
        );
        const body = r.includes(`@${target.name}`) ? r : `@${target.name} ${r}`;
        return send(api, event.threadID, body + " 🔥", { mentionList: [target] });
      } catch (e) {
        return send(api, event.threadID, ai.friendlyError(e));
      }
    },
  },
  {
    name: "love",
    aliases: ["ship", "lovetest"],
    help: "@a @b - love test",
    async run(api, event) {
      const m = await mentionedUsers(api, event);
      console.log("[love] mentions:", JSON.stringify(event.mentions), "->", m.map((x) => x.name).join(", ") || "none");
      let a, b;
      if (m.length >= 2) [a, b] = m;
      else if (m.length === 1) [a, b] = [{ id: event.senderID, name: await getName(api, event.senderID) }, m[0]];
      else if (event.messageReply?.senderID && event.messageReply.senderID !== api.getCurrentUserID()) {
        const id = event.messageReply.senderID;
        [a, b] = [{ id: event.senderID, name: await getName(api, event.senderID) }, { id, name: await getName(api, id) }];
      } else return send(api, event.threadID, "Duijon ke mention koro: /love @Rahim @Karima\n(Ba ekjon ke mention koro, ba karo message e reply diye /love likho, tahole tor shathe check hobe)");
      const p = lovePercent(a.id, b.id);
      const bar = "❤️".repeat(Math.round(p / 20)) + "🤍".repeat(5 - Math.round(p / 20));
      const body = `💘 Love Test 💘\n@${a.name} + @${b.name}\n${bar} ${p}%\n${loveComment(p)}`;
      return sendLovePoster(api, event, a, b, p, body);
    },
  },
  {
    name: "pair",
    help: "group theke random juti",
    async run(api, event) {
      const ids = (event.participantIDs || []).filter((id) => id !== api.getCurrentUserID());
      if (ids.length < 2) return send(api, event.threadID, "Pair korar moto lok nai 😢");
      const a = pick(ids);
      const b = pick(ids.filter((x) => x !== a));
      const [na, nb] = [await getName(api, a), await getName(api, b)];
      const p = lovePercent(a, b);
      const body = `Aajker juti 💑\n@${na} ❤️ @${nb}\nMatch: ${p}%\n${loveComment(p)}`;
      return sendLovePoster(api, event, { id: a, name: na }, { id: b, name: nb }, p, body);
    },
  },
  {
    name: "slap",
    help: "@keu - thappor 👋",
    run: (api, event) => actionGif(api, event, "slap", data.slapLines),
  },
  {
    name: "hug",
    help: "@keu - jhappi 🤗",
    run: (api, event) => actionGif(api, event, "hug", data.hugLines),
  },
  {
    name: "truth",
    help: "[@keu] - truth proshno",
    async run(api, event) {
      const t = (await targetOf(api, event)) || { id: event.senderID, name: await getName(api, event.senderID) };
      return send(api, event.threadID, `🟢 TRUTH for @${t.name}:\n${pick(data.truths)}`, { mentionList: [t] });
    },
  },
  {
    name: "dare",
    help: "[@keu] - dare challenge",
    async run(api, event) {
      const t = (await targetOf(api, event)) || { id: event.senderID, name: await getName(api, event.senderID) };
      return send(api, event.threadID, `🔴 DARE for @${t.name}:\n${pick(data.dares)}`, { mentionList: [t] });
    },
  },
  {
    name: "tod",
    help: "truth or dare - random kauke dhorbe",
    async run(api, event) {
      const ids = (event.participantIDs || []).filter((id) => id !== api.getCurrentUserID());
      const victim = ids.length ? pick(ids) : event.senderID;
      const n = await getName(api, victim);
      const isTruth = Math.random() < 0.5;
      const q = isTruth ? pick(data.truths) : pick(data.dares);
      return send(api, event.threadID, `🍾 Botol ghurlo... thamlo @${n} er dike!\n${isTruth ? "🟢 TRUTH" : "🔴 DARE"}: ${q}`, {
        mentionList: [{ id: victim, name: n }],
      });
    },
  },
  {
    name: "dice",
    help: "lokkha choka 🎲",
    async run(api, event) {
      const n = 1 + Math.floor(Math.random() * 6);
      return send(api, event.threadID, `🎲 ${n} uthlo!${n === 6 ? " Chokka! 🔥" : n === 1 ? " Kopal kharap 😅" : ""}`);
    },
  },
  {
    name: "quiz",
    help: "quiz (/quiz ai <topic> = AI notun proshno). Thik uttor = 30 coin",
    async run(api, event, args) {
      let q = pick(data.quiz);
      if (args[0] === "ai") {
        try {
          const topic = args.slice(1).join(" ") || "Bangladesh, science, cricket, movie, general knowledge theke jekono";
          const j = await ai.onceJSON(
            `Ekta notun multiple choice quiz proshno banao, topic: ${topic}. Banglish e (Roman horofe). ` +
              'Format: {"q":"proshno","options":["a","b","c","d"],"answer":"a|b|c|d"}. Uttor ta obosshoi shothik hote hobe.'
          );
          if (j?.q && j.options?.length === 4 && /^[abcd]$/.test(j.answer)) q = j;
        } catch (e) {
          console.error("quiz ai:", e.message);
        }
      }
      const text = `🧠 QUIZ\n${q.q}\n\n` + q.options.map((o, i) => `${"abcd"[i]}) ${o}`).join("\n") + "\n\n30 second e a/b/c/d likhe uttor de!";
      pendingQuiz.set(event.threadID, { answer: q.answer, correct: q.options["abcd".indexOf(q.answer)], expires: Date.now() + 30_000 });
      return send(api, event.threadID, text);
    },
  },
];

/** Normal message e quiz er uttor check kore. Uttor hole true. */
module.exports.checkQuizAnswer = async function (api, event) {
  const q = pendingQuiz.get(event.threadID);
  if (!q) return false;
  const ans = event.body.trim().toLowerCase();
  if (!/^[abcd]$/.test(ans)) return false;
  if (Date.now() > q.expires) {
    pendingQuiz.delete(event.threadID);
    await send(api, event.threadID, `⏰ Time shesh! Thik uttor chilo: ${q.answer}) ${q.correct}`);
    return true;
  }
  const n = await getName(api, event.senderID);
  if (ans === q.answer) {
    pendingQuiz.delete(event.threadID);
    require("./rank").addReward(event.senderID, 30, 20);
    await send(api, event.threadID, `✅ Thik uttor @${n}! Tui to genius 🧠 +30 coin, +20 XP`, { mentionList: [{ id: event.senderID, name: n }] });
  } else {
    q.tried ||= new Set();
    if (q.tried.has(event.senderID)) return true; // ekjon ekbar-i bhul korte parbe, spam na
    q.tried.add(event.senderID);
    await send(api, event.threadID, `❌ Bhul @${n}! Tor chance shesh, baki ra try kor 😜`, { mentionList: [{ id: event.senderID, name: n }] });
  }
  return true;
};
