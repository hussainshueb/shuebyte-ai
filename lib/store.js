// Chhoto JSON database: data/db.json e shob mone rakhe (XP, coin, teach, settings, warn, AFK).
// Bot bondho hoye abar chalu holeo kichu harabe na.
const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "data");
const FILE = path.join(DIR, "db.json");

const DEFAULT_SETTINGS = {
  autoreact: true, // keyword dekhe emoji react
  antigali: false, // ekjon arekjon ke nongra gali dile bot warning dey
  antiflood: true, // spam korle bot thamay
  levelup: true, // level barle announce
  welcome: true, // join/leave message
  events: true, // group naam/nickname/admin bodlale bot comment kore
  teach: true, // /teach kora auto-reply
  adminonly: false, // shudhu admin ra command chalate parbe
  family: false, // family group: bot bhodro, kono gali/roast/flirt na
  autofun: true, // hashir moment e bot majhe majhe nije ekta moja comment kore
  context: true, // AI reply te group er recent kotha context hishebe
};

const familyIds = (process.env.FAMILY_THREADS || "").split(",").map((x) => x.trim()).filter(Boolean);
let db = { threads: {}, users: {} };
try {
  db = JSON.parse(fs.readFileSync(FILE, "utf8"));
  db.threads ||= {};
  db.users ||= {};
} catch {
  // prothom bar: faka database
}

// Approved group: shudhu egulay bot kotha bole. Prothom bar: age theke je group e chilo shegula approved.
if (!db.approved) {
  db.approved = Object.fromEntries(Object.keys(db.threads).map((id) => [id, true]));
}
const isApproved = (id) => !!db.approved[String(id)];
function setApproved(id, yes) {
  if (yes) db.approved[String(id)] = true;
  else delete db.approved[String(id)];
  save();
}

let timer = null;
function save() {
  if (timer) return;
  timer = setTimeout(flush, 2000);
}
function flush() {
  clearTimeout(timer);
  timer = null;
  try {
    fs.mkdirSync(DIR, { recursive: true });
    const tmp = FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
    fs.renameSync(tmp, FILE);
  } catch (e) {
    console.error("Database save problem:", e.message);
  }
}
process.on("exit", flush);

function thread(id) {
  id = String(id);
  const t = (db.threads[id] ||= {});
  t.settings = { ...DEFAULT_SETTINGS, ...(t.settings || {}) };
  if (familyIds.includes(id)) t.settings.family = true; // .env e FAMILY_THREADS dile shob shomoy family mode
  t.teach ||= {};
  t.custom ||= {};
  return t;
}

function user(id) {
  id = String(id);
  const u = (db.users[id] ||= {});
  u.xp ??= 0;
  u.level ??= 0;
  u.coins ??= 0;
  u.warns ||= {};
  return u;
}

const allUsers = () => db.users;

// Personal message (DM) er settings: enabled = shobar jonno chalu/bondho,
// allow = Shueb approve koreche, block = reject, pending = approval er jonno wait korche {id: {name, at}}
function dm() {
  const d = (db.dm ||= {});
  d.enabled ??= true;
  d.allow ||= [];
  d.block ||= [];
  d.pending ||= {};
  return d;
}

module.exports = { thread, user, allUsers, dm, save, flush, isApproved, setApproved, DEFAULT_SETTINGS };
