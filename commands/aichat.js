// 💬 AI Conversation: shakespeare, genz, rap, scene + group e hashir moment e nije theke moja comment (autofun)
const config = require("../lib/config");
const ai = require("../lib/ai");
const store = require("../lib/store");
const language = require("../lib/language");
const { aiOpts, chatContext, userText } = require("../lib/aictx");
const { gen, who, targetOrSelf } = require("../lib/gen");
const { send, isCreator } = require("../lib/helpers");

const P = config.prefix;
const textOf = (args, event) => args.join(" ").trim() || (event.messageReply?.body || "").trim();

// ---------- Auto fun: hashir moment dhore majhe majhe nije ekta comment ----------
const LAUGH = /(😂|🤣|😆|💀|😹|😭😂|\b(a?ha){2,}h?\b|\bhe(he)+\b|\blo+l\b|\blmao+\b|\brofl\b|হা{1,2}হা|হিহি)/i;
const SERIOUS = /(mara gese|mara geche|mara gelo|maara|died|death|passed away|hospital|haspatal|accident|cancer|janaza|janaja|funeral|inna ?lillahi|suicide|depress|osustho|asustho|kanna kortesi|mon kharap|অসুস্থ|মারা|হাসপাতাল|জানাজা|ইন্নালিল্লাহ|দুর্ঘটনা|কষ্ট|মন খারাপ)/i;
const COOLDOWN = (Number(process.env.AUTOFUN_COOLDOWN_MIN) || 30) * 60_000;
const laughs = new Map(); // threadID -> [{at, by}]
const lastFun = new Map();
const lastSerious = new Map();

/** Group e 3 minute e 2+ jon mile 3+ bar hashle (serious kotha na cholle) majhe majhe ekta moja comment. */
async function maybeAutoFun(api, event) {
  if (event.isGroup === false) return;
  const t = store.thread(event.threadID);
  if (!t.settings.autofun || t.settings.context === false) return;
  const id = String(event.threadID);
  const now = Date.now();
  const body = event.body || "";
  if (SERIOUS.test(body)) {
    lastSerious.set(id, now);
    laughs.delete(id);
    return;
  }
  if (!LAUGH.test(body)) return;
  const list = (laughs.get(id) || []).filter((x) => now - x.at < 3 * 60_000);
  list.push({ at: now, by: String(event.senderID) });
  laughs.set(id, list);
  if (list.length < 3 || new Set(list.map((x) => x.by)).size < 2) return;
  if (now - (lastFun.get(id) || 0) < COOLDOWN) return;
  if (now - (lastSerious.get(id) || 0) < 20 * 60_000) return;
  laughs.delete(id);
  if (Math.random() > 0.6) return; // shob shomoy na, majhe majhe
  lastFun.set(id, now);
  const ctx = ai.recentText(id, 12);
  if (!ctx) return;
  const opts = aiOpts(event, body);
  opts.lang = t.lang || language.threadMajority(id) || opts.lang;
  try {
    const r = await ai.creative(
      `Group e ekhon hashir moment cholche. Shesh kotha gula:\n<<<\n${ctx}\n>>>\n` +
      "Ei moment ta dhore ekta choto (1-2 line) witty comment dao, jeno tumi-o bondhu hishebe adda te join korle. Kauke apoman na, kono bhumika na.",
      opts
    );
    await send(api, id, r);
    console.log(`[autofun] ${id}`);
  } catch (e) {
    console.error("[autofun]", e.message);
  }
}

module.exports = [
  {
    name: "scene",
    aliases: ["moviescene", "filmy"],
    cat: "aichat",
    help: "[topic] - group er adda ke dramatic movie scene banay",
    run(api, event, args) {
      const topic = args.join(" ").trim();
      const ctx = topic ? "" : chatContext(event, 15);
      if (!topic && !ctx) return send(api, event.threadID, `Ekhono adda hoy nai je scene banabo 🎬 ${P}scene <topic> diye try koro.`);
      const about = ctx ? `Group er ei adda:\n<<<\n${ctx}\n>>>` : `Topic: <<<${userText(topic, 200)}>>>`;
      return gen(api, event, {
        task: `${about}\nEta ke ekta over-dramatic movie scene e rupantor koro: screenplay format (SCENE heading, background music cue, character naam: dialogue), 8-12 line, slow-motion, thunder, dramatic pause. Group member der shudhu naam use koro, kono notun personal tottho na.`,
        header: "🎬 ",
        fictional: true,
        langText: topic,
      });
    },
  },
];

module.exports.maybeAutoFun = maybeAutoFun;
