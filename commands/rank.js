// Rank (XP/level) ar coin economy: daily, balance, give, bet, slot, leaderboard.
const config = require("../lib/config");
const store = require("../lib/store");
const voice = require("../lib/voice");
const { send, getName, pick, targetOf, groupMembers } = require("../lib/helpers");

// Banner (chhobi) banano. Library na thakle ba kono problem hole null -> shudhu text jabe.
async function tryCard(api, event, userID, make) {
  try {
    const cards = require("../lib/cards");
    const avatar = await cards.profilePic(api, event.threadID, userID);
    return await make(cards, avatar);
  } catch (e) {
    console.error("[card]", e.message);
    return null;
  }
}
async function sendWithCard(api, event, png, body, mentionList = [], replyTo) {
  if (png) return require("../lib/cards").sendCard(api, event.threadID, png, body, mentionList, replyTo);
  return send(api, event.threadID, body, { mentionList, replyTo });
}

const XP_GAP_MS = 30_000; // 30 second e ekbar-i XP
const levelOf = (xp) => Math.floor(Math.sqrt(xp / 50));
const xpFor = (lvl) => 50 * lvl * lvl;
const DAY = 24 * 3600_000;

const TITLES = [
  [0, "Notun bhorti 🐣"], [3, "Last bench er bandor 🐒"], [6, "Homework chor 📒"], [10, "Class er chalak 🦊"],
  [15, "Monitor 🫡"], [20, "First bench er topper 🏅"], [30, "Shuebyte er dan haat 💪"], [45, "Group er Legend 👑"],
];
const titleOf = (lvl) => TITLES.filter(([l]) => lvl >= l).pop()[1];

const LEVELUP = [
  "📈 Wah @{name}! Level {lvl} e uthli. Ekhon tui \"{title}\". Kintu porashona ta-o kor 📚",
  "🎉 @{name} level {lvl}! Ato kotha bolish, ektu kaj-o kor 😏 Notun title: {title}",
  "🔥 @{name} er level {lvl} holo! Shuebyte proud, W energy 🔥 Title: {title}",
];

const lastXP = new Map();
/** Protiti message e XP dey. Level barle announce kore. */
async function giveXP(api, event) {
  const now = Date.now();
  if (now - (lastXP.get(event.senderID) || 0) < XP_GAP_MS) return;
  lastXP.set(event.senderID, now);
  const u = store.user(event.senderID);
  u.xp += 5 + Math.floor(Math.random() * 11);
  const lvl = levelOf(u.xp);
  if (lvl > u.level) {
    const prevLevel = u.level;
    u.level = lvl;
    u.coins += lvl * 20;
    store.save();
    if (store.thread(event.threadID).settings.levelup && lvl >= 1) {
      const name = await getName(api, event.senderID);
      const lang = voice.langOf(event.threadID, event.senderID);
        const body = voice.line("levelUp", lang, { name, level: lvl, title: titleOf(lvl) }) + "\n" + voice.line("levelBonus", lang, { amount: lvl * 20 });
        const png = await levelUpCard(api, event, event.senderID, name, prevLevel);
      return sendWithCard(api, event, png, body, [{ id: event.senderID, name }]);
    }
  }
  store.save();
}

function parseAmount(arg, have) {
  if (!arg) return NaN;
  if (/^(all|shob)$/i.test(arg)) return have;
  return Math.floor(Number(arg));
}

async function topIn(api, event, key) {
  const members = await groupMembers(api, event.threadID);
  const ids = members.length ? members.map((m) => m.id) : event.participantIDs || [];
  const nameOf = Object.fromEntries(members.map((m) => [m.id, m.name]));
  return ids
    .map((id) => ({ id, name: nameOf[id], v: store.allUsers()[id]?.[key] || 0 }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v)
    .slice(0, 10);
}

const MEDAL = ["🥇", "🥈", "🥉"];

/** Kono user er profile card (PNG) ba null */
async function profileCard(api, event, t) {
  const u = store.user(t.id);
  const lvl = levelOf(u.xp);
  const [xr, cr] = await Promise.all([positionIn(api, event, t.id, "xp"), positionIn(api, event, t.id, "coins")]);
  return tryCard(api, event, t.id, (c, avatar) =>
    c.makeProfileCard({
      name: t.name, avatar, level: lvl, title: titleOf(lvl), xp: u.xp, xpCur: xpFor(lvl), xpNext: xpFor(lvl + 1),
      coins: u.coins, streak: u.daily?.streak || 0, xpRank: xr.pos, coinRank: cr.pos, members: xr.total,
    })
  );
}

/** Level-up banner (PNG) ba null. /setlevel o eta use kore. */
async function levelUpCard(api, event, userID, name, prevLevel) {
  const u = store.user(userID);
  const lvl = levelOf(u.xp);
  return tryCard(api, event, userID, (c, avatar) =>
    c.makeLevelUpCard({
      name, avatar, level: lvl, prevLevel, title: titleOf(lvl),
      xp: u.xp, xpCur: xpFor(lvl), xpNext: xpFor(lvl + 1), bonus: Math.max(0, lvl - prevLevel) ? lvl * 20 : 0,
    })
  );
}

/** Group e ei user er position (1 = shobar upore). {pos, total} */
async function positionIn(api, event, userID, key) {
  const members = await groupMembers(api, event.threadID);
  const ids = members.length ? members.map((m) => m.id) : event.participantIDs || [];
  const all = store.allUsers();
  const mine = all[String(userID)]?.[key] || 0;
  if (!mine) return { pos: 0, total: ids.length };
  const pos = 1 + ids.filter((id) => (all[id]?.[key] || 0) > mine).length;
  return { pos, total: ids.length };
}

module.exports = [
  {
    name: "rank",
    aliases: ["level", "xp"],
    cat: "rank",
    help: "[@keu] - level, XP, title",
    async run(api, event) {
      const t = (await targetOf(api, event)) || { id: event.senderID, name: await getName(api, event.senderID) };
      const u = store.user(t.id);
      const lvl = levelOf(u.xp);
      const next = xpFor(lvl + 1);
      const prog = Math.round(((u.xp - xpFor(lvl)) / (next - xpFor(lvl))) * 10);
      const body =
        `📊 Report card: @${t.name}\n` +
        `🎓 Level ${lvl} · ${titleOf(lvl)}\n` +
        `✨ XP: ${u.xp}/${next}\n${"🟩".repeat(prog)}${"⬜".repeat(10 - prog)}\n` +
        `💰 Coin: ${u.coins}${u.daily?.streak ? `  ·  🔥 Streak: ${u.daily.streak} din` : ""}`;
      return sendWithCard(api, event, await profileCard(api, event, t), body, [t]);
    },
  },
  {
    name: "profile",
    aliases: ["pf", "me", "card"],
    cat: "rank",
    help: "[@keu] - profile card (level, XP, coin, rank)",
    async run(api, event) {
      const t = (await targetOf(api, event)) || { id: event.senderID, name: await getName(api, event.senderID) };
      const u = store.user(t.id);
      const lvl = levelOf(u.xp);
      const body = `🪪 @${t.name} er profile\n🎓 Level ${lvl} · ${titleOf(lvl)}\n✨ XP ${u.xp}/${xpFor(lvl + 1)} · 💰 ${u.coins} coin`;
      const png = await profileCard(api, event, t);
      return sendWithCard(api, event, png, body, [t]);
    },
  },
  {
    name: "top",
    aliases: ["leaderboard", "lb"],
    cat: "rank",
    help: "group er top 10 (XP). /top coin = shobcheye boro lok",
    async run(api, event, args) {
      const coin = /^(coin|taka|rich|money)$/i.test(args[0] || "");
      const list = await topIn(api, event, coin ? "coins" : "xp");
      if (!list.length) return send(api, event.threadID, "Ekhono kew kichu kamay nai. Kotha bol, XP pabi 😄");
      const lines = list.map((x, i) => `${MEDAL[i] || `${i + 1}.`} ${x.name || "bondhu"} - ${x.v} ${coin ? "coin" : "XP"}`);
      return send(api, event.threadID, `🏆 ${coin ? "Group er boro lok" : "Group er top players"}:\n${lines.join("\n")}`);
    },
  },
  {
    name: "daily",
    cat: "rank",
    help: "protidin free coin + streak bonus",
    async run(api, event) {
      const u = store.user(event.senderID);
      const now = Date.now();
      const last = u.daily?.last || 0;
      if (now - last < DAY) {
        const h = Math.ceil((DAY - (now - last)) / 3600_000);
        return send(api, event.threadID, voice.line("dailyWait", voice.langOf(event.threadID, event.senderID), { h }), { replyTo: event.messageID });
      }
      const streak = now - last < 2 * DAY ? (u.daily?.streak || 0) + 1 : 1;
      const amount = 100 + 20 * Math.min(streak - 1, 10);
      u.daily = { last: now, streak };
      u.coins += amount;
      store.save();
      const body = voice.line("coinDaily", voice.langOf(event.threadID, event.senderID), { amount }) + `\n🔥 Streak: ${streak} · 👛 ${u.coins}`;
      const name = await getName(api, event.senderID);
      const { pos } = await positionIn(api, event, event.senderID, "coins");
      const png = await tryCard(api, event, event.senderID, (c, avatar) =>
        c.makeCoinCard({ name, avatar, coins: u.coins, gained: amount, streak, rankPos: pos, mode: "daily" })
      );
      return sendWithCard(api, event, png, body, [], event.messageID);
    },
  },
  {
    name: "bal",
    aliases: ["balance", "coin", "wallet"],
    cat: "rank",
    help: "[@keu] - koto coin ache",
    async run(api, event) {
      const t = (await targetOf(api, event)) || { id: event.senderID, name: await getName(api, event.senderID) };
      const u = store.user(t.id);
      const c = u.coins;
      const body = `👛 @${t.name} er kache ${c} coin${c === 0 ? " " + voice.line("broke", voice.langOf(event.threadID, event.senderID)) : ""}`;
      const { pos } = await positionIn(api, event, t.id, "coins");
      const png = await tryCard(api, event, t.id, (cards, avatar) =>
        cards.makeCoinCard({ name: t.name, avatar, coins: c, streak: u.daily?.streak || 0, rankPos: pos, mode: "wallet" })
      );
      return sendWithCard(api, event, png, body, [t]);
    },
  },
  {
    name: "give",
    aliases: ["pay", "dao"],
    cat: "rank",
    help: "@keu <coin> - coin de",
    async run(api, event, args) {
      const t = await targetOf(api, event);
      const me = store.user(event.senderID);
      const amount = parseAmount(args.find((a) => /^\d+$|^all$|^shob$/i.test(a)), me.coins);
      if (!t || !(amount > 0)) return send(api, event.threadID, `Emon kore: ${config.prefix}give @keu 50`);
      if (String(t.id) === String(event.senderID)) return send(api, event.threadID, voice.line("giveSelf", voice.langOf(event.threadID, event.senderID)));
      if (me.coins < amount) return send(api, event.threadID, voice.line("notEnough", voice.langOf(event.threadID, event.senderID), { have: me.coins }));
      me.coins -= amount;
      store.user(t.id).coins += amount;
      store.save();
      return send(api, event.threadID, voice.line("coinGive", voice.langOf(event.threadID, event.senderID), { amount, who: `@${t.name}` }), { mentionList: [t] });
    },
  },
  {
    name: "bet",
    aliases: ["coinflip", "toss"],
    cat: "rank",
    help: "<coin> - tos, jitle double",
    async run(api, event, args) {
      const u = store.user(event.senderID);
      const amount = parseAmount(args[0], u.coins);
      if (!(amount > 0)) return send(api, event.threadID, `Koto lagabi? ${config.prefix}bet 50 (ba ${config.prefix}bet all)`);
      if (amount > u.coins) return send(api, event.threadID, voice.line("notEnough", voice.langOf(event.threadID, event.senderID), { have: u.coins }));
      const win = Math.random() < 0.48;
      u.coins += win ? amount : -amount;
      store.save();
      return send(api, event.threadID, win
        ? voice.line("betWin", voice.langOf(event.threadID, event.senderID), { amount, total: u.coins })
        : voice.line("betLose", voice.langOf(event.threadID, event.senderID), { amount, total: u.coins }), { replyTo: event.messageID });
    },
  },
  {
    name: "slot",
    aliases: ["slots"],
    cat: "rank",
    help: "<coin> - slot machine 🎰",
    async run(api, event, args) {
      const u = store.user(event.senderID);
      const amount = parseAmount(args[0], u.coins);
      if (!(amount > 0)) return send(api, event.threadID, `Koto lagabi? ${config.prefix}slot 50`);
      if (amount > u.coins) return send(api, event.threadID, voice.line("notEnough", voice.langOf(event.threadID, event.senderID), { have: u.coins }));
      const sym = ["🍒", "🍋", "🍉", "⭐", "💎"];
      const r = [pick(sym), pick(sym), pick(sym)];
      let mult = 0;
      if (r[0] === r[1] && r[1] === r[2]) mult = r[0] === "💎" ? 10 : 5;
      else if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) mult = 1.5;
      const won = Math.floor(amount * mult);
      u.coins += won - amount;
      store.save();
      const msg = voice.line(mult >= 5 ? "slotJackpot" : mult ? "slotWin" : "slotLose", voice.langOf(event.threadID, event.senderID), { won, amount });
      return send(api, event.threadID, `🎰 | ${r.join(" | ")} |\n${msg}\n👛 Ekhon: ${u.coins}`, { replyTo: event.messageID });
    },
  },
];

module.exports.giveXP = giveXP;
module.exports.addReward = (userID, coins, xp = 0) => {
  const u = store.user(userID);
  u.coins += coins;
  u.xp += xp;
  store.save();
};
module.exports.levelUpCard = levelUpCard;
module.exports.sendWithCard = sendWithCard;
