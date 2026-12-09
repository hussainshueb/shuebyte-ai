// 🛒 Shuebyte Shop: gaming rank (nickname e), VIP 🌹, gift, power-up, custom, mystery box, leaderboard.
// Coin ager rank system (store.user().coins) thekei kata hoy. Notun data: u.shop, t.shop.
const store = require("../lib/store");
const config = require("../lib/config");
const { send, pick, getUser, targetOf, groupMembers, isOwner, mentionedUsers, canManage } = require("../lib/helpers");

// ---------- Config ----------
const RANKS = [
  { key: "bronze", label: "Bronze", emoji: "🥉", price: 200 },
  { key: "silver", label: "Silver", emoji: "🥈", price: 500 },
  { key: "gold", label: "Gold", emoji: "🥇", price: 1200 },
  { key: "diamond", label: "Diamond", emoji: "💎", price: 3000 },
  { key: "legend", label: "Legend", emoji: "👑", price: 7000 },
  { key: "mythic", label: "Mythic", emoji: "🔥", price: 15000 },
];
const VIP = { label: "VIP", emoji: "🌹" };
const KING_EMOJI = "🏆";

const ITEMS = {
  rose: { price: 50, cat: "🎁 Gift", desc: "@kauke 🌹 ar ekta cute line", target: true },
  shoutout: { price: 150, cat: "🎁 Gift", desc: "@kauke niye bot special proshongsha korbe", target: true },
  roast: { price: 200, cat: "🎁 Gift", desc: "@kauke 🔥 Roast Bomb (3 ta roast ekshathe)", target: true, noFamily: true },
  doublexp: { price: 300, cat: "⚡ Power-up", desc: "1 ghonta double XP" },
  shield: { price: 250, cat: "⚡ Power-up", desc: "24 ghonta keu roast/slap korte parbe na" },
  luck: { price: 150, cat: "⚡ Power-up", desc: "porer /bet ba /slot jitle +50% bonus" },
  emoji: { price: 400, cat: "🎨 Custom", desc: "rank er pashe nijer emoji (/buy emoji 🐼)" },
  welcome: { price: 500, cat: "🎨 Custom", desc: "protidin prothom message e bot special welcome dibe (lifetime)" },
  pin: { price: 800, cat: "🎨 Custom", desc: "tomar message 24 ghonta Message of the Day (/buy pin {lekha})" },
  mystery: { price: 100, cat: "🎲 Moja", desc: "mystery box: 0–500 coin ba free power-up (din e 5 ta)" },
};
const HOUR = 3600_000;
const DAY = 24 * HOUR;
const MYSTERY_PER_DAY = 5;

const P = () => config.prefix || "/";
const today = () => new Date().toISOString().slice(0, 10);
const month = () => new Date().toISOString().slice(0, 7);

// ---------- Data ----------
function shopOf(id) {
  const u = store.user(id);
  const s = (u.shop ||= {});
  s.tier ??= -1;
  s.powers ||= {};
  s.nickSet ||= {};
  s.welcomeSeen ||= {};
  return { u, s };
}
function threadShop(threadID) {
  const t = store.thread(threadID);
  return (t.shop ||= {});
}
const active = (s, power) => (s.powers[power] || 0) > Date.now();
const left = (ts) => {
  const m = Math.max(0, Math.round((ts - Date.now()) / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}gh ${m % 60}m` : `${m}m`;
};

// ---------- Nickname ----------
function titleOf(userID, threadID) {
  const { s } = shopOf(userID);
  let t = "";
  if (s.vip) t = `${VIP.label} ${VIP.emoji}`;
  else if (s.tier >= 0) t = `${RANKS[s.tier].label} ${RANKS[s.tier].emoji}`;
  if (!t && !s.emoji) return "";
  if (s.emoji) t = t ? `${t}${s.emoji}` : s.emoji;
  if (threadID && threadShop(threadID).king?.month === month() && threadShop(threadID).king?.id === String(userID)) t += ` ${KING_EMOJI}`;
  return t;
}

async function baseName(api, userID) {
  const { s } = shopOf(userID);
  if (s.nick) return s.nick;
  const full = (await getUser(api, userID)).name || "bondhu";
  return full.length <= 18 ? full : full.split(" ")[0];
}

// Ek bare ekta nickname, majhe 2.5 second gap (Facebook jate spam na bhabe)
const queue = [];
let busy = false;
function setNick(api, threadID, userID, { clear = false, force = false } = {}) {
  if (queue.some((j) => j.threadID === String(threadID) && j.userID === String(userID))) return;
  queue.push({ api, threadID: String(threadID), userID: String(userID), clear, force });
  if (!busy) drain();
}
async function drain() {
  busy = true;
  while (queue.length) {
    const job = queue.shift();
    try {
      const title = titleOf(job.userID, job.threadID);
      const nick = job.clear ? "" : title ? `${await baseName(job.api, job.userID)} ${title}` : job.force ? await baseName(job.api, job.userID) : "";
      const fn = job.api.nickname || job.api.changeNickname;
      if (fn) await fn.call(job.api, nick.slice(0, 50), job.threadID, job.userID);
      shopOf(job.userID).s.nickSet[job.threadID] = Date.now();
      store.save();
    } catch (e) {
      console.warn("[shop] nickname set hoy nai:", e && (e.message || e.error || e));
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
  busy = false;
}

// ---------- Text ----------
const ROSE_LINES = [
  "🌹 {from} tomake ekta golap pathalo, {to}! Keu ekjon tomake special mone kore 🥹",
  "🌹 {to}, ei golap ta {from} er pokkho theke. Mukhe hashi ta dhore rakho 😊",
  "🌹✨ Delivery for {to}! Sender: {from}. Message: \"tumi khub sundor manush\" 💌",
  "🌹 {from} → {to}. Group e aj ektu prem prem vibe 🫶",
];
const SHOUTOUT_LINES = [
  "📣 SHOUTOUT 📣\n{to} hocche ei group er asol hero 🦸 Kotha bole kom, kintu jokhon bole, shobai shune. Respect++ 🫡\n— courtesy of {from}",
  "📣 Ekta special announcement!\n{to} er moto bondhu pawa lottery jeta-r moto 🎟️ Shobai ekta ❤️ dao!\n— {from} er pokkho theke",
  "📣 Attention please!\n{to} aj theke officially \"Group er Mood Booster\" 🌈 Tumi na thakle adda pheka 😌\n— sponsored by {from}",
  "📣 {to}, tumi je koto bhalo manush, sheta {from} shobaike janate chay 🫶 Keep shining ✨",
];
const WELCOME_LINES = [
  "✨ {name} {title} group e entry nilo! Shobai ekta hello dao 👋",
  "🎉 Shabdhan! {name} {title} online e eshe gese 😎",
  "🌟 Welcome back, {name} {title}! Ajke group er rong e alada 💫",
  "🚨 VIP alert! {name} {title} chat e dhuklo, shobai shoja hoye boso 😌",
];
const fillT = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");

// ---------- Helpers ----------
async function reply(api, event, body, mentionList) {
  return send(api, event.threadID, body, { replyTo: event.messageID, mentionList });
}
function spend(u, price) {
  if (u.coins < price) return false;
  u.coins -= price;
  store.save();
  return true;
}
const notEnough = (u, price) => `💸 Coin kom! Lagbe ${price}, tomar ache ${u.coins}.\n${P()}daily diye coin nao 😉`;

function findCmd(name) {
  for (const f of ["fun", "social", "funny", "images", "rank"]) {
    try {
      const list = require(`./${f}`);
      const c = Array.isArray(list) && list.find((x) => x.name === name);
      if (c) return c;
    } catch {}
  }
  return null;
}

// ---------- Monthly King/Queen ----------
async function checkKing(api, threadID) {
  const ts = threadShop(threadID);
  if (ts.king?.month === month() || ts.kingChecking) return;
  ts.kingChecking = true;
  try {
    const members = await groupMembers(api, threadID);
    if (!members.length) return;
    const all = store.allUsers();
    const top = members
      .map((m) => ({ ...m, coins: all[m.id]?.coins || 0 }))
      .sort((a, b) => b.coins - a.coins)[0];
    const old = ts.king?.id;
    ts.king = { month: month(), id: top && top.coins > 0 ? top.id : null };
    store.save();
    if (old && old !== ts.king.id) setNick(api, threadID, old);
    if (ts.king.id) {
      const g = (await getUser(api, ts.king.id)).gender;
      const word = g === "female" ? "Queen 👸" : "King 🤴";
      await send(api, threadID,
        `${KING_EMOJI} Monthly King/Queen ghoshona!\n@${top.name} ei masher Monthly ${word}! (${top.coins} coin)\nPurostkar: nickname e ${KING_EMOJI} badge, pura mash 🎉`,
        { mentionList: [{ id: top.id, name: top.name }] });
      setNick(api, threadID, ts.king.id);
    }
  } finally {
    ts.kingChecking = false;
  }
}

// ---------- Hooks (bot.js read-only, tai ager command gulo wrap kori) ----------
let hooked = false;
function installHooks() {
  if (hooked) return;
  hooked = true;
  const rank = require("./rank");

  // 1) Protita message: double XP, welcome, nickname refresh, monthly king
  const origXP = rank.giveXP;
  rank.giveXP = async function (api, event) {
    const { u, s } = shopOf(event.senderID);
    const before = u.xp;
    const r = await origXP.call(this, api, event);
    try {
      if (active(s, "doublexp") && u.xp > before) { u.xp += u.xp - before; store.save(); }
      if (event.isGroup !== false) {
        const tid = String(event.threadID);
        if (s.welcome && s.welcomeSeen[tid] !== today()) {
          s.welcomeSeen[tid] = today();
          store.save();
          const name = await baseName(api, event.senderID);
          send(api, tid, fillT(pick(WELCOME_LINES), { name, title: titleOf(event.senderID, tid) || "⭐" }));
        }
        if (titleOf(event.senderID, tid) && Date.now() - (s.nickSet[tid] || 0) > DAY) setNick(api, tid, event.senderID);
        checkKing(api, tid).catch(() => {});
      }
    } catch (e) {
      console.warn("[shop] hook:", e.message);
    }
    return r;
  };

  // 2) VIP ra /daily te double coin
  const daily = findCmd("daily");
  if (daily && !daily.__shop) {
    const orig = daily.run;
    daily.run = async function (api, event, args) {
      const { u, s } = shopOf(event.senderID);
      const before = u.coins;
      const r = await orig.call(this, api, event, args);
      const gained = u.coins - before;
      if (s.vip && gained > 0) {
        u.coins += gained;
        store.save();
        await reply(api, event, `🌹 VIP bonus: +${gained} coin! (double daily) 👛 Ekhon: ${u.coins}`);
      }
      return r;
    };
    daily.__shop = true;
  }

  // 3) Luck: /bet ba /slot jitle +50%
  for (const name of ["bet", "slot"]) {
    const c = findCmd(name);
    if (!c || c.__shop) continue;
    const orig = c.run;
    c.run = async function (api, event, args) {
      const { u, s } = shopOf(event.senderID);
      const before = u.coins;
      const r = await orig.call(this, api, event, args);
      const won = u.coins - before;
      if (s.luck > 0 && won > 0) {
        const bonus = Math.ceil(won * 0.5);
        u.coins += bonus;
        s.luck -= 1;
        store.save();
        await reply(api, event, `🍀 Luck power-up kaj korlo! Bonus +${bonus} coin 👛 Ekhon: ${u.coins}`);
      }
      return r;
    };
    c.__shop = true;
  }

  // 4) Shield: roast/slap theke rokkha
  for (const name of ["roast", "slap", "roastpic"]) {
    const c = findCmd(name);
    if (!c || c.__shield) continue;
    const orig = c.run;
    c.run = async function (api, event, args) {
      try {
        const t = await targetOf(api, event);
        if (t && String(t.id) !== String(event.senderID) && !isOwner(event.senderID)) {
          const { s } = shopOf(t.id);
          if (active(s, "shield")) {
            return reply(api, event, `🛡️ @${t.name} er shield on ache (${left(s.powers.shield)} baki)! Ekhon attack kora jabe na 😎`, [t]);
          }
        }
      } catch {}
      return orig.call(this, api, event, args);
    };
    c.__shield = true;
  }
}

// ---------- Commands ----------
function shopText(userID) {
  const { u, s } = shopOf(userID);
  const p = P();
  const next = RANKS[s.tier + 1];
  let out = `🛒 SHUEBYTE SHOP\n👛 Tomar coin: ${u.coins}\n\n🎮 RANK (nickname e boshbe, siri moto)\n`;
  out += RANKS.map((r, i) => `${i <= s.tier ? "✅" : i === s.tier + 1 ? "👉" : "🔒"} ${r.label} ${r.emoji} — ${r.price}`).join("\n");
  out += next ? `\nKinte: ${p}buy rank` : "\n🔥 Tumi max rank e!";
  let cat = "";
  for (const [k, it] of Object.entries(ITEMS)) {
    if (it.cat !== cat) { cat = it.cat; out += `\n\n${cat}`; }
    out += `\n• ${p}buy ${k}${it.target ? " @naam" : ""} (${it.price}) – ${it.desc}`;
  }
  out += `\n\n📊 ${p}myrank · ${p}top · ${p}motd · ${p}setnick {naam}`;
  return out;
}

async function buyRank(api, event, u, s) {
  const next = RANKS[s.tier + 1];
  if (!next) return reply(api, event, "🔥 Tumi already Mythic! Er upore kichu nai, legend 😎");
  if (!spend(u, next.price)) return reply(api, event, notEnough(u, next.price));
  s.tier += 1;
  store.save();
  setNick(api, event.threadID, event.senderID);
  const after = RANKS[s.tier + 1];
  return reply(api, event,
    `🎉 Rank up! Tumi ekhon ${next.label} ${next.emoji}\n` +
    (s.vip ? "🌹 (Tumi VIP, tai nickname e VIP-i dekhabe, rank pichone save thaklo)\n" : "Nickname e boshe jacche...\n") +
    `👛 Baki coin: ${u.coins}` +
    (after ? `\n➡️ Porer rank: ${after.label} ${after.emoji} (${after.price})` : "\n🔥 MAX RANK! Respect 🫡"));
}

async function buyItem(api, event, args) {
  const p = P();
  const key = (args[0] || "").toLowerCase();
  const { u, s } = shopOf(event.senderID);
  const t = store.thread(event.threadID);

  const rankByName = RANKS.findIndex((r) => r.key === key);
  if (key === "rank" || rankByName >= 0) {
    if (rankByName >= 0 && rankByName !== s.tier + 1) {
      return reply(api, event, rankByName <= s.tier
        ? `✅ ${RANKS[rankByName].label} already ache tomar!`
        : `🔒 Siri moto kinte hobe! Age ${RANKS[s.tier + 1].label} ${RANKS[s.tier + 1].emoji} kino (${p}buy rank)`);
    }
    return buyRank(api, event, u, s);
  }

  const it = ITEMS[key];
  if (!it) return reply(api, event, `🤔 Ei item nai. ${p}shop dekho.`);
  if (it.noFamily && t.settings.family) return reply(api, event, "🙏 Family group e eta bondho 😊");

  let target = null;
  if (it.target) {
    target = await targetOf(api, event);
    if (!target) return reply(api, event, `Kake dibe? Example: ${p}buy ${key} @naam`);
  }
  if (key === "emoji") {
    const e = args.slice(1).join(" ").trim();
    if (!e || /[a-z0-9]/i.test(e) || [...e].length > 4) return reply(api, event, `Ekta emoji dao. Example: ${p}buy emoji 🐼`);
    if (!spend(u, it.price)) return reply(api, event, notEnough(u, it.price));
    s.emoji = e;
    store.save();
    setNick(api, event.threadID, event.senderID);
    return reply(api, event, `🎨 Done! Tomar emoji ${e} nickname e boshe jacche 😎`);
  }
  if (key === "pin") {
    const text = args.slice(1).join(" ").trim();
    if (!text) return reply(api, event, `Ki pin korba? Example: ${p}buy pin Aj raat 10 tay adda!`);
    if (text.length > 200) return reply(api, event, "Pin message 200 okkhorer moddhe rakho 🙏");
    if (!spend(u, it.price)) return reply(api, event, notEnough(u, it.price));
    const name = await baseName(api, event.senderID);
    threadShop(event.threadID).motd = { text, name, until: Date.now() + DAY };
    store.save();
    return send(api, event.threadID, `📌 MESSAGE OF THE DAY\n\n"${text}"\n— ${name}\n\n(24 ghonta ${p}motd dile dekha jabe)`);
  }
  if (key === "welcome" && s.welcome) return reply(api, event, "✅ Welcome already kena ache tomar!");
  if (key === "mystery") {
    s.mystery = s.mystery?.day === today() ? s.mystery : { day: today(), n: 0 };
    if (s.mystery.n >= MYSTERY_PER_DAY) return reply(api, event, `📦 Ajker ${MYSTERY_PER_DAY} ta box shesh, kal abar eso!`);
  }

  if (!spend(u, it.price)) return reply(api, event, notEnough(u, it.price));
  const from = await baseName(api, event.senderID);

  switch (key) {
    case "rose":
      return send(api, event.threadID, fillT(pick(ROSE_LINES), { from, to: `@${target.name}` }), { mentionList: [target] });
    case "shoutout":
      return send(api, event.threadID, fillT(pick(SHOUTOUT_LINES), { from, to: `@${target.name}` }), { mentionList: [target] });
    case "roast": {
      const roast = findCmd("roast");
      const { s: ts } = shopOf(target.id);
      if (active(ts, "shield") && !isOwner(event.senderID)) {
        u.coins += it.price; store.save();
        return reply(api, event, `🛡️ @${target.name} er shield on! Coin ferot dilam 😅`, [target]);
      }
      if (!roast) { u.coins += it.price; store.save(); return reply(api, event, "Roast command pawa jay nai, coin ferot dilam."); }
      await send(api, event.threadID, `🔥🔥🔥 ROAST BOMB by ${from} 🔥🔥🔥`);
      for (let i = 0; i < 3; i++) {
        await roast.run(api, event, [`@${target.name}`]);
        await new Promise((r) => setTimeout(r, 2000));
      }
      return;
    }
    case "doublexp":
      s.powers.doublexp = Math.max(Date.now(), s.powers.doublexp || 0) + HOUR;
      store.save();
      return reply(api, event, `⚡ Double XP on! ${left(s.powers.doublexp)} cholbe. Ebar chat koro 😎`);
    case "shield":
      s.powers.shield = Math.max(Date.now(), s.powers.shield || 0) + DAY;
      store.save();
      return reply(api, event, `🛡️ Shield on! ${left(s.powers.shield)} keu tomake roast/slap korte parbe na 😌`);
    case "luck":
      s.luck = (s.luck || 0) + 1;
      store.save();
      return reply(api, event, `🍀 Luck ready (${s.luck} ta)! Porer ${p}bet ba ${p}slot jitle +50% bonus.`);
    case "welcome":
      s.welcome = true;
      store.save();
      return reply(api, event, "✨ Done! Ekhon theke protidin group e tomar prothom message e bot tomake grand welcome dibe 😎");
    case "mystery": {
      s.mystery.n += 1;
      const roll = Math.random();
      let msg;
      if (roll < 0.25) msg = "💨 Faka box! Kichui nai 😭";
      else if (roll < 0.5) { u.coins += 50; msg = "🪙 +50 coin!"; }
      else if (roll < 0.7) { u.coins += 150; msg = "💰 +150 coin! Lav holo 😎"; }
      else if (roll < 0.8) { u.coins += 300; msg = "💰💰 +300 coin! Jackpot er kache 🔥"; }
      else if (roll < 0.85) { u.coins += 500; msg = "🎰 JACKPOT! +500 coin 🤑"; }
      else if (roll < 0.95) { s.powers.doublexp = Math.max(Date.now(), s.powers.doublexp || 0) + HOUR; msg = "⚡ Free Double XP (1 ghonta)!"; }
      else { s.powers.shield = Math.max(Date.now(), s.powers.shield || 0) + DAY; msg = "🛡️ Free Shield (24 ghonta)!"; }
      store.save();
      return reply(api, event, `📦 Mystery box khulche...\n\n${msg}\n👛 Ekhon: ${u.coins} · Ajke ${MYSTERY_PER_DAY - s.mystery.n} ta box baki`);
    }
  }
}

installHooks();

module.exports = [
  {
    name: "shop",
    cat: "rank",
    aliases: ["store"],
    help: "- coin diye rank, power-up, gift kino 🛒",
    run: (api, event) => reply(api, event, shopText(event.senderID)),
  },
  {
    name: "buy",
    cat: "rank",
    help: "{item} - shop theke kino (/shop dekho)",
    async run(api, event, args) {
      if (!args.length) return reply(api, event, shopText(event.senderID));
      return buyItem(api, event, args);
    },
  },
  {
    name: "myrank",
    cat: "rank",
    aliases: ["tier"],
    help: "- tomar game rank, coin, power-up",
    async run(api, event) {
      const t = (await targetOf(api, event)) || { id: event.senderID, name: await baseName(api, event.senderID) };
      const { u, s } = shopOf(t.id);
      const r = s.tier >= 0 ? `${RANKS[s.tier].label} ${RANKS[s.tier].emoji}` : "Unranked";
      const next = RANKS[s.tier + 1];
      const powers = [
        active(s, "doublexp") && `⚡ Double XP (${left(s.powers.doublexp)})`,
        active(s, "shield") && `🛡️ Shield (${left(s.powers.shield)})`,
        s.luck > 0 && `🍀 Luck x${s.luck}`,
        s.welcome && "✨ Welcome",
      ].filter(Boolean);
      const king = threadShop(event.threadID).king;
      return reply(api, event,
        `🎮 @${t.name}\n` +
        (s.vip ? `🌹 VIP (Shueb er special)\n` : "") +
        `🏅 Rank: ${r}${s.emoji ? " " + s.emoji : ""}\n` +
        (king?.month === month() && king.id === String(t.id) ? `${KING_EMOJI} Ei masher King/Queen!\n` : "") +
        `👛 Coin: ${u.coins}\n` +
        (next ? `➡️ Porer rank: ${next.label} ${next.emoji} (${next.price})\n` : "🔥 MAX rank\n") +
        `⚡ Power-up: ${powers.length ? powers.join(", ") : "nai"}`,
        [t]);
    },
  },
  {
    name: "motd",
    cat: "rank",
    help: "- ajker Message of the Day 📌",
    run(api, event) {
      const m = threadShop(event.threadID).motd;
      if (!m || m.until < Date.now()) return reply(api, event, `📌 Ekhon kono Message of the Day nai. ${P()}buy pin {lekha} diye nijer ta dao!`);
      return send(api, event.threadID, `📌 MESSAGE OF THE DAY\n\n"${m.text}"\n— ${m.name}\n⏳ ${left(m.until)} baki`);
    },
  },
  {
    name: "setnick",
    cat: "rank",
    help: "{naam} - rank er age tomar naam ki dekhabe (@keu {naam} = karo nickname, admin)",
    async run(api, event, args) {
      const m = (await mentionedUsers(api, event))[0];
      if (m && String(m.id) !== String(event.senderID)) {
        // Onno karo nickname: shudhu group admin ba Shueb
        if (!(await canManage(api, event))) return reply(api, event, "🔒 Onno karo nickname shudhu group admin ba Shueb bodlate parbe.");
        const name = args.join(" ").split(`@${m.name}`).join(" ").replace(/@\S+/g, "").replace(/\s+/g, " ").trim();
        const { s } = shopOf(m.id);
        if (!name) {
          s.nick = "";
          store.save();
          setNick(api, event.threadID, m.id, { clear: !titleOf(m.id, event.threadID) });
          return reply(api, event, `🔄 @${m.name} er nickname abar Facebook er naam e fire gelo.`, [m]);
        }
        if (name.length > 18) return reply(api, event, "Naam 18 okkhorer moddhe rakho 🙏");
        s.nick = name;
        store.save();
        setNick(api, event.threadID, m.id, { force: true });
        return reply(api, event, `✅ @${m.name} er notun nickname: ${name} ${titleOf(m.id, event.threadID)}`.trim(), [m]);
      }
      const name = args.join(" ").replace(/@/g, "").trim();
      const { s } = shopOf(event.senderID);
      if (!name) { s.nick = ""; store.save(); setNick(api, event.threadID, event.senderID); return reply(api, event, "🔄 Naam abar Facebook er naam e fire gelo."); }
      if (name.length > 18) return reply(api, event, "Naam 18 okkhorer moddhe rakho 🙏");
      s.nick = name;
      store.save();
      if (titleOf(event.senderID, event.threadID)) setNick(api, event.threadID, event.senderID);
      return reply(api, event, `✅ Ekhon theke nickname: ${name} ${titleOf(event.senderID, event.threadID) || "(rank kinle title boshbe)"}`);
    },
  },
  // ----- Shueb only -----
  {
    name: "vip",
    cat: "admin",
    help: "@naam - (Shueb only) VIP 🌹 dao",
    async run(api, event) {
      if (!isOwner(event.senderID)) return reply(api, event, "🌹 VIP shudhu Shueb dite pare 😌");
      const t = await targetOf(api, event);
      if (!t) return reply(api, event, `Kake? ${P()}vip @naam`);
      const { s } = shopOf(t.id);
      s.vip = true;
      store.save();
      setNick(api, event.threadID, t.id);
      return send(api, event.threadID, `🌹✨ @${t.name} ekhon theke Shueb er VIP! ✨🌹\nDaily te double coin, ar nickname e VIP 🌹`, { mentionList: [t] });
    },
  },
  {
    name: "unvip",
    cat: "admin",
    help: "@naam - (Shueb only) VIP sorao",
    async run(api, event) {
      if (!isOwner(event.senderID)) return;
      const t = await targetOf(api, event);
      if (!t) return reply(api, event, `Kake? ${P()}unvip @naam`);
      const { s } = shopOf(t.id);
      s.vip = false;
      store.save();
      setNick(api, event.threadID, t.id, { clear: !titleOf(t.id, event.threadID) });
      return reply(api, event, `✅ @${t.name} er VIP sorano holo.`, [t]);
    },
  },
  {
    name: "viplist",
    cat: "admin",
    help: "- (Shueb only) VIP der list",
    async run(api, event) {
      if (!isOwner(event.senderID)) return;
      const ids = Object.entries(store.allUsers()).filter(([, u]) => u.shop?.vip).map(([id]) => id);
      if (!ids.length) return reply(api, event, "🌹 Ekhono kono VIP nai.");
      const names = await Promise.all(ids.map(async (id) => (await getUser(api, id)).name));
      return reply(api, event, `🌹 VIP LIST (${ids.length})\n\n${names.map((n) => `• ${n}`).join("\n")}`);
    },
  },
  {
    name: "giverank",
    cat: "admin",
    help: "@naam {rank} - (Shueb only) free rank dao, 'none' dile muche jay",
    async run(api, event, args) {
      if (!isOwner(event.senderID)) return;
      const t = await targetOf(api, event);
      const want = args.map((a) => a.toLowerCase()).find((a) => a === "none" || RANKS.some((r) => r.key === a));
      if (!t || !want) return reply(api, event, `Example: ${P()}giverank @naam gold\nRank: ${RANKS.map((r) => r.key).join(", ")}, none`);
      const { s } = shopOf(t.id);
      s.tier = want === "none" ? -1 : RANKS.findIndex((r) => r.key === want);
      store.save();
      setNick(api, event.threadID, t.id, { clear: !titleOf(t.id, event.threadID) });
      return send(api, event.threadID,
        s.tier >= 0 ? `🎁 Shueb @${t.name} ke ${RANKS[s.tier].label} ${RANKS[s.tier].emoji} dilo!` : `🔄 @${t.name} er rank muche dewa holo.`,
        { mentionList: [t] });
    },
  },
];
