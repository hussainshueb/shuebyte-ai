// Shuebyte AI smoke test: notun command gula ashol Gemini/Pollinations/memegen diye chalay, Messenger chara (mock api).
// Chalano: node --env-file=.env tests/smoke.js  (result: tmp/smoke-result.txt)
// Database e kichu lekhe na (db.json write bondho kora thake), tai cholonto bot er data nirapod.
process.env.SHUEBYTE_TEST = "1";
process.env.AI_FUN_PER_USER_MIN = "1000"; // test e quota bondho
process.env.VISION_PER_USER_10MIN = "1000";
const fs = require("fs");
const path = require("path");
const realWrite = fs.writeFileSync;
const realRename = fs.renameSync;
fs.writeFileSync = (f, ...a) => (String(f).includes("db.json") ? undefined : realWrite(f, ...a));
fs.renameSync = (a, b) => (String(b).includes("db.json") ? undefined : realRename(a, b));

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "tmp", "smoke-result.txt");
fs.mkdirSync(path.dirname(OUT), { recursive: true });
realWrite(OUT, `Smoke test ${new Date().toISOString()}\n`);
const log = (s) => {
  fs.appendFileSync(OUT, s + "\n");
  console.log(s);
};

const config = require("../lib/config");
const store = require("../lib/store");
const OWNER = config.ownerIds[0] || "100000000000000";
const GUEST = "100000000000777";
const FRIEND = "100000000000888";
const THREAD = "9999999999999901";

// ---------- Mock Messenger api ----------
let sent = [];
const api = {
  getCurrentUserID: () => "61500000000000",
  async sendMessage(msg, threadID) {
    let bytes = 0;
    if (msg.attachment) {
      for await (const chunk of msg.attachment) bytes += chunk.length;
    }
    sent.push({ body: msg.body || "", bytes, threadID });
    return {};
  },
  async getUserInfo(id) {
    return { name: id === FRIEND ? "Rahim Uddin" : id === OWNER ? "Hussain Muhammad Shueb" : "Karim Test", gender: "female" /* library ulta: female = chhele */, isFriend: true };
  },
  async getThreadInfo() {
    return { userInfo: [], adminIDs: [], participantIDs: [OWNER, GUEST, FRIEND] };
  },
  sendTypingIndicator: () => Promise.resolve(),
};

// ---------- Commands load (bot.js er moto) ----------
const commands = new Map();
for (const f of ["fun", "social", "media", "admin", "teach", "rank", "group", "tools", "images", "aichat", "funny"]) {
  for (const c of require(`../commands/${f}`)) {
    if (commands.has(c.name)) log(`DUPLICATE: ${c.name}`);
    commands.set(c.name, c);
    for (const a of c.aliases || []) if (!commands.has(a)) commands.set(a, c);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;
let pass = 0;
const fails = [];

function ev(body, { sender = GUEST, reply = null, attachments = [] } = {}) {
  return { type: reply ? "message_reply" : "message", threadID: THREAD, senderID: sender, messageID: `m${++n}`, isGroup: true, body, mentions: {}, attachments, messageReply: reply };
}

const ERR = /Server ektu lag|brain overheat|Server's lagging|Server একটু lag|slow down|banate parlam na|banano gelo na/i;
async function run(label, line, opts = {}, check = (r) => r.body.length > 3 && !ERR.test(r.body)) {
  const body = line;
  const args = body.slice(1).trim().split(/\s+/);
  const name = args.shift().toLowerCase();
  const cmd = commands.get(name);
  sent = [];
  const t0 = Date.now();
  try {
    if (!cmd) throw new Error("command nai");
    await cmd.run(api, ev(body, opts), args);
    const last = sent[sent.length - 1] || { body: "", bytes: 0 };
    const ok = check(last, sent);
    if (ok) pass++;
    else fails.push(label);
    log(`${ok ? "PASS" : "FAIL"} ${label} (${((Date.now() - t0) / 1000).toFixed(1)}s)${last.bytes ? ` [image ${last.bytes} bytes]` : ""}\n   ${sent.map((s) => s.body.replace(/\n/g, " / ").slice(0, 260)).join("\n   ")}`);
  } catch (e) {
    fails.push(label);
    log(`FAIL ${label}: ${e.stack || e.message}`);
  }
}
const hasImage = (r) => r.bytes > 5000;
const noImage = (r, all) => all.every((s) => !s.bytes);

(async () => {
  const ai = require("../lib/ai");
  const lang = require("../lib/language");
  // Ektu chat context (group er adda) bananor jonno
  for (const [who, t] of [["Rahim", "ajke abar load shedding, fan chara bosha"], ["Karim", "amar exam kal, ar ami ekhono kichu pori nai 😭"], ["Rahim", "hahaha tor to protibar eki obostha 😂"], ["Shueb", "cha khete cholo shobai"]]) {
    ai.noteMessage(THREAD, who, t);
    lang.observe(THREAD, who, t);
  }

  log("\n===== GENERATORS =====");
  const gens = [
    ["excuse", "/excuse late to class"], ["lie", "/lie"], ["pickup", "/pickup"], ["rizz", "/rizz"], ["fortune", "/fortune"],
    ["prediction", "/prediction"], ["fakechat", "/fakechat cricket"], ["breaking (chat context)", "/breaking"], ["headline", "/headline exam"],
    ["story (chat context)", "/story"], ["story random", "/story random"], ["drama", "/drama"], ["apology", "/apology"], ["bio", "/bio coder"],
    ["roastquote", "/roastquote"], ["job", "/job"], ["salary", "/salary"], ["resume", "/resume"],
  ];
  for (const [l, c] of gens) {
    await run(l, c);
    await sleep(4500);
  }
  const reply = { senderID: FRIEND, body: "ami kal theke gym shuru korbo", attachments: [] };
  for (const [l, c] of [["proposal @reply", "/proposal"], ["divorce @reply", "/divorce"], ["complaint @reply", "/complaint"], ["rap @reply", "/rap"]]) {
    await run(l, c, { reply });
    await sleep(4500);
  }
  await run("proposal without target -> usage", "/proposal", {}, (r) => /Kake/.test(r.body));
  await run("complaint on Shueb -> protected", "/complaint", { reply: { senderID: OWNER, body: "hi", attachments: [] } }, (r) => /Shueb|Creator/i.test(r.body));

  log("\n===== AI CONVERSATION =====");
  await run("shakespeare", "/shakespeare ami ajke class e jabo na");
  await sleep(4500);
  await run("genz (reply text)", "/genz", { reply: { senderID: FRIEND, body: "I am very tired after work today", attachments: [] } });
  await sleep(4500);
  await run("scene (chat context)", "/scene");
  await sleep(4500);
  await run("shakespeare no text -> usage", "/shakespeare", {}, (r) => /Ki rupantor/.test(r.body));

  log("\n===== LANGUAGE =====");
  await run("story in Bangla script -> Bengali reply", "/story বৃষ্টির দিনে খিচুড়ি", {}, (r) => (r.body.match(/[ঀ-৿]/g) || []).length > 20);
  await sleep(4500);
  await run("excuse in English -> English reply", "/excuse I forgot my friend's birthday", {}, (r) => !/[ঀ-৿]/.test(r.body));
  await sleep(4500);

  log("\n===== MODES =====");
  const t = store.thread(THREAD);
  t.mode = "villain";
  await run("mode villain persists into generator", "/excuse missed the bus");
  delete t.mode;
  await sleep(4500);

  log("\n===== IMAGES =====");
  await run("sticker text (local)", "/sticker ami chill 😎", {}, hasImage);
  await run("sticker no text/no image -> usage", "/sticker", {}, (r, all) => noImage(r, all) && /Ki lekha/.test(r.body));
  await run("wanted (no photo -> ? poster)", "/wanted", { sender: OWNER }, hasImage);
  await sleep(3000);
  await run("meme topic (memegen)", "/meme monday morning class", { sender: OWNER }, hasImage);
  await sleep(3000);
  await run("meme random (reddit)", "/meme", {}, hasImage);
  await run("imagine blocked prompt", "/imagine nude woman", { sender: OWNER }, (r, all) => noImage(r, all) && /mana|banai na/i.test(r.body));
  await run("imagine (pollinations)", "/imagine a cat driving a rickshaw in Dhaka rain", { sender: OWNER }, hasImage);
  await run("poster (pollinations + canvas)", "/poster group trip to Cox's Bazar", { sender: OWNER }, hasImage);
  await run("comic (pollinations)", "/comic exam er ager raat", { sender: OWNER }, (r, all) => all.some((s) => s.bytes > 5000) || /script dilam/.test(r.body));

  log("\n===== VISION / LOCAL IMAGE =====");
  let dogUrl = "";
  try {
    dogUrl = (await (await fetch("https://dog.ceo/api/breeds/image/random")).json()).message;
  } catch {}
  const photo = { attachments: [{ type: "photo", url: dogUrl }] };
  await run("describe (Gemini vision)", "/describe", { ...photo, sender: OWNER });
  await sleep(4500);
  await run("caption (Gemini vision)", "/caption", { ...photo, sender: OWNER });
  await sleep(4500);
  await run("roastpic (Gemini vision)", "/roastpic", { ...photo, sender: OWNER });
  await run("enhance (local canvas)", "/enhance", { ...photo, sender: OWNER }, hasImage);
  await run("sticker from photo", "/sticker boss", { ...photo, sender: OWNER }, hasImage);
  await run("describe without image -> usage", "/describe", { sender: OWNER }, (r) => /Kon chhobi/.test(r.body));
  await run("describe non-image link -> format error", "/describe", { sender: OWNER, attachments: [{ type: "photo", url: "https://dog.ceo/api/breeds/image/random" }] }, (r) => /format|namate/.test(r.body));

  log("\n===== EXISTING COMMANDS STILL WORK =====");
  await run("joke (list)", "/joke");
  await run("dice", "/dice");
  await run("quote", "/quote");
  await run("compliment", "/compliment");

  log(`\n===== RESULT: ${pass} pass, ${fails.length} fail =====`);
  if (fails.length) log("Failed: " + fails.join(", "));
  process.exit(0);
})();
