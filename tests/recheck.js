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
const OUT = path.join(ROOT, "tmp", "recheck-result.txt");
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

const ERR = /Server ektu lag|brain overheat|slow down|banate parlam na/i;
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
  for (const [w, t] of [["Rahim", "ajke abar load shedding"], ["Karim", "exam kal, kichu pori nai"]]) ai.noteMessage(THREAD, w, t);
  await run("bio (no directive leak)", "/bio coder", {}, (r) => !/LANGUAGE FOR/i.test(r.body) && r.body.length > 10);
  await sleep(4000);
  await run("story random (no gender tag)", "/story random", {}, (r) => !/\((chhele|meye|gender ojana)\)/.test(r.body));
  await sleep(4000);
  await run("drama (no markdown)", "/drama", {}, (r) => !/\*\*/.test(r.body));
  await sleep(4000);
  await run("apology", "/apology");
  await run("poster (pollinations + canvas)", "/poster group trip to Cox's Bazar", { sender: OWNER }, hasImage);
  log(`\nRECHECK: ${pass} pass, ${fails.length} fail ${fails.join(", ")}`);
  process.exit(0);
})();