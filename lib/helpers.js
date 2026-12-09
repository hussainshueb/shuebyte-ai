const fs = require("fs");
const path = require("path");

const TMP_DIR = path.join(__dirname, "..", "tmp");
const { guessFromName } = require("./gender");
const nameCache = new Map();

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const USER_TTL = 30 * 60_000; // 30 minute por abar Facebook theke info ane

/**
 * {name, gender, isFriend}. gender: "male" | "female" | "unknown"
 * Gender er priority: /gender ba /setgender diye set kora > naam dekhe anuman > Facebook.
 */
async function getUser(api, userID) {
  userID = String(userID);
  let base = nameCache.get(userID);
  if (!base || Date.now() - base.at > USER_TTL) {
    try {
      const info = await api.getUserInfo(userID, true);
      // ws3-fca library gender ulta dey (Facebook e 1 = female, 2 = male, kintu library 1 ke "male" bole).
      // Tai ekhane ulte thik kore nicchi.
      const FIX = { male: "female", female: "male" };
      base = {
        at: Date.now(),
        name: info?.name && info.name !== "Facebook User" ? info.name : "bondhu",
        fbGender: FIX[info?.gender] || "unknown",
        isFriend: !!info?.isFriend,
      };
      nameCache.set(userID, base);
    } catch {
      base = base || { at: 0, name: "bondhu", fbGender: "unknown", isFriend: false };
    }
  }
  const store = require("./store");
  const saved = store.allUsers()[userID]?.gender;
  const guess = guessFromName(base.name);
  const gender = saved || (guess !== "unknown" ? guess : base.fbGender);
  return { name: base.name, gender, isFriend: base.isFriend };
}

async function getName(api, userID) {
  return (await getUser(api, userID)).name;
}

const singleCache = new Map(); // threadID -> inbox kina (pathate ja kaj korlo)

/** Text pathay, chaile kauke mention kore. mentionList: [{id, name}] */
async function send(api, threadID, body, { replyTo, mentionList = [], attachment } = {}) {
  const msg = { body };
  if (mentionList.length) {
    msg.mentions = mentionList
      .filter((m) => body.includes(`@${m.name}`))
      .map((m) => ({ tag: `@${m.name}`, id: m.id }));
  }
  if (attachment) msg.attachment = attachment;
  // Inbox (ekjon er shathe chat) e library ke "isSingleUser" bolte hoy, na hole pathay na.
  // Group er ID 16 digit, manusher ID 15 ba kom. Bhul hole ulta ta try kore mone rakhe.
  const id = String(threadID);
  const single = singleCache.has(id) ? singleCache.get(id) : id.length < 16;
  try {
    const r = await api.sendMessage(msg, threadID, replyTo, single);
    singleCache.set(id, single);
    return r;
  } catch (err) {
    try {
      const r = await api.sendMessage(msg, threadID, replyTo, !single);
      singleCache.set(id, !single);
      return r;
    } catch {
      console.error("Message pathate problem:", err?.message || err);
    }
  }
}

/** Internet theke chhobi/GIF namiye stream dey (Messenger e pathanor jonno). */
async function downloadAsStream(url, ext = "jpg", timeoutMs = 15000) {
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 20 * 1024 * 1024) throw new Error("File onek boro");
  const file = path.join(TMP_DIR, `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`);
  fs.writeFileSync(file, buf);
  const stream = fs.createReadStream(file);
  stream.on("close", () => fs.rm(file, { force: true }, () => {}));
  return stream;
}

async function getJSON(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// Group er member list (naam soho), 10 minute cache
const memberCache = new Map(); // threadID -> { at, list: [{id, name}] }
async function groupMembers(api, threadID) {
  const c = memberCache.get(threadID);
  if (c && Date.now() - c.at < 10 * 60_000) return c.list;
  try {
    const info = await api.getThreadInfo(threadID);
    const list = (info?.userInfo || [])
      .map((u) => ({ id: String(u.id), name: u.name || "" }))
      .filter((u) => u.name);
    memberCache.set(threadID, { at: Date.now(), list });
    return list;
  } catch {
    return [];
  }
}

/**
 * Message e jader mention kora hoyeche: [{id, name}]
 * Library mention na dhorte parle message er "@Naam" group member der shathe milay.
 */
async function mentionedUsers(api, event) {
  const direct = Object.entries(event.mentions || {}).map(([id, tag]) => ({
    id: String(id),
    name: String(tag).replace(/^@/, ""),
  }));
  if (direct.length) return direct;

  const body = (event.body || "").toLowerCase();
  if (!body.includes("@")) return [];
  const found = [];
  for (const m of await groupMembers(api, event.threadID)) {
    const full = m.name.toLowerCase();
    const first = full.split(" ")[0];
    let idx = body.indexOf("@" + full);
    if (idx === -1 && first.length >= 3) idx = body.indexOf("@" + first);
    if (idx !== -1) found.push({ ...m, idx });
  }
  return found.sort((a, b) => a.idx - b.idx).map(({ id, name }) => ({ id, name }));
}

/** Kono message er "target" manush: mention, na hole jar message e reply kora hoyeche. */
async function targetOf(api, event) {
  const m = (await mentionedUsers(api, event))[0];
  if (m) return m;
  if (event.messageReply?.senderID) {
    const id = event.messageReply.senderID;
    return { id, name: await getName(api, id) };
  }
  return null;
}

/**
 * Shueb (creator) kina. OWNER_IDS deya thakle shudhu ID dekhe (age "Hussain" naam er jekono manush ke
 * Shueb bhabto, eta bug chilo). OWNER_IDS na thakle tokhon-i shudhu naam dekhe.
 */
function isCreator(id, name = "") {
  const config = require("./config");
  if (config.ownerIds.length) return config.ownerIds.includes(String(id));
  return /\bshueb\b/i.test(name);
}

const isOwner = (id) => require("./config").ownerIds.includes(String(id));

// Group admin list, 2 minute cache
const adminCache = new Map();
async function isGroupAdmin(api, threadID, userID) {
  let c = adminCache.get(threadID);
  if (!c || Date.now() - c.at > 2 * 60_000) {
    try {
      const info = await api.getThreadInfo(threadID);
      c = { at: Date.now(), ids: (info?.adminIDs || []).map((a) => String(a.id ?? a)) };
      adminCache.set(threadID, c);
    } catch {
      return false;
    }
  }
  return c.ids.includes(String(userID));
}
const clearAdminCache = (threadID) => adminCache.delete(threadID);

/** Owner ba group admin kina */
async function canManage(api, event) {
  return isOwner(event.senderID) || (await isGroupAdmin(api, event.threadID, event.senderID));
}

module.exports = {
  pick, getUser, getName, send, downloadAsStream, getJSON, mentionedUsers, targetOf, groupMembers,
  isCreator, isOwner, isGroupAdmin, clearAdminCache, canManage,
};
