// Shuebyte er notification ar system message gulo (welcome, leave, level up, coin, event, spam, error).
// Protiti category te 3 bhashay onek gulo variation: bangla (বাংলা হরফ), banglish, english.
// "mixed" hole bangla pool use hoy. Eki line poroporo repeat hoy na.
// Placeholder: {name} {who} {x} {bot} {prefix} {level} {title} {amount} {total} {h} {have} {won}
// Je placeholder er value deya hoy na, sheta jemon ache temon thake (bot.js er fill() {name} ke @mention banay).
const language = require("./language");
const store = require("./store");

let data = {};
try {
  data = require("./data");
} catch {
  // data.js na pele shudhu nicher line gulo
}

const L = {
  // ---------- Group e notun manush ----------
  welcome: {
    banglish: [
      "Welcome {name}! 🎉 Group e notun member, shobai ektu bhodro hoye jao 😌",
      "Asho asho {name}! Adda te ekta chair khali chilo, ekhon fill up 🪑",
      "{name} eshe gelo! Intro de to, naam ar priyo khabar ki? 😄",
      "Notun manush detected: {name} 👀 Lojja paish na, ekhane shobai half pagol",
      "Welcome {name}! Niyom ekta-i: bhalo thakbi, bhalo rakhbi. Baki shob chaos free 😎",
      "{name} join korlo! Ekhon theke tor seen-zone er hishab rakha hobe 😏",
      "Oi shobai, {name} ke welcome koro! Ar {name}, cha khao ☕",
    ],
    bangla: [
      "আমাদের গ্রুপে নতুন অতিথি! স্বাগতম {name} 🎉",
      "{name}, স্বাগতম! আড্ডায় বসে পড়ো, চা আসছে ☕",
      "নতুন মুখ দেখা যাচ্ছে! {name}, নিজের একটু পরিচয় দাও তো 😄",
      "স্বাগতম {name}! এখানে নিয়ম একটাই: ভালো থাকো, সবাইকে ভালো রাখো।",
      "{name} চলে এসেছে! এবার আড্ডা আরও জমবে 🔥",
      "আরে {name}! এসো এসো, লজ্জা পেও না, এখানে সবাই একটু পাগল 😂",
    ],
    english: [
      "Everyone, meet {name}! Behave yourselves for at least five minutes 😌",
      "A new human has entered the chat. Welcome {name}! 👋",
      "Welcome aboard {name}! Don't be shy, the chaos is free.",
      "{name} just joined. Quick intro? Name and favourite food, go 😄",
      "Look who's here! Welcome {name}, grab a seat 🪑",
      "New member unlocked: {name} 🎉",
    ],
  },
  // ---------- Keu group chere gele (kokhono apoman na) ----------
  goodbye: {
    banglish: [
      "{name} group chere chole gelo! Kono farewell-o dilo na? 😭",
      "Ekjon komlo, golpo kintu cholbei. Bhalo thakish {name} 👋",
      "{name} left... dorja khola roilo, mon chaile fire ashish 🚪",
      "Ar ei bhabe {name} vanish 🫥 Bidaay bondhu!",
      "{name} chole gelo 😢 Tor seat ta kintu khali-i rakhlam.",
    ],
    bangla: [
      "{name} গ্রুপ ছেড়ে চলে গেছে। বিদায়টাও দিয়ে গেল না! 😢",
      "একজন সদস্য চলে গেল। আড্ডা কিন্তু চলবে! ভালো থেকো {name} 👋",
      "{name} চলে গেল... দরজা খোলা রইল, মন চাইলে ফিরে এসো 🚪",
      "বিদায় {name}! তোমার জায়গাটা খালিই রাখলাম।",
    ],
    english: [
      "{name} has left the chat. No goodbye speech, nothing? 😭",
      "And just like that, {name} disappeared from the group 🫥",
      "Bye {name}! The door's always open 🚪",
      "{name} left the building. Take care! 👋",
    ],
  },
  // ---------- Bot nije group e add hole ----------
  botJoin: {
    banglish: [
      "Assalamu Alaikum shobai! {bot} chole eshechhe 🎉\nAdda jomanor dayitto ekhon amar. Ki ki parbo dekhte {prefix}help likh!",
      "Hello hello! Ami {bot} 😎 Bhalo kotha bolle bhalo, beyadobi korle... dekhai jabe 😏\nCommand dekhte {prefix}help",
    ],
    bangla: [
      "আসসালামু আলাইকুম সবাই! {bot} চলে এসেছে 🎉\nকী কী পারি দেখতে {prefix}help লেখো!",
      "সবাইকে হ্যালো! আমি {bot} 😎 আড্ডা এখন থেকে আরও জমবে।\nকমান্ড দেখতে {prefix}help",
    ],
    english: [
      "Hey everyone! {bot} has arrived 🎉\nType {prefix}help to see what I can do.",
      "Hello humans! I'm {bot} 😎 Be nice and I'll be nicer.\nCommands: {prefix}help",
    ],
  },
  groupApproved: {
    banglish: [
      "✅ Shueb approve korlo! Assalamu Alaikum shobai, {bot} online 🎉😎\nKi ki parbo janar jonno {prefix}help likh!",
      "✅ Approved! {bot} ekhon ei group e live 😎\nShuru korte {prefix}help likh.",
    ],
    bangla: [
      "✅ Shueb অনুমোদন দিয়েছে! আসসালামু আলাইকুম সবাই, {bot} এখন অনলাইন 🎉\nকী কী পারি জানতে {prefix}help লেখো!",
    ],
    english: [
      "✅ Shueb approved this group! {bot} is now online 🎉\nType {prefix}help to see what I can do.",
    ],
  },
  // ---------- Group events (bot.js er say(key, x, who)) ----------
  name: {
    banglish: [
      "📝 Group er naam ekhon \"{x}\"! Notun naam, notun identity 😌",
      "📝 Rebranding detected: \"{x}\" 🔥",
      "📝 \"{x}\"... hmm, Shuebyte approve korlo 😌",
      "📝 Abar naam bodlalo! Ekhon amra \"{x}\". Protidin bodlale identity crisis hobe bro 😭",
    ],
    bangla: [
      "📝 গ্রুপের নতুন নাম: \"{x}\"! নতুন নাম, নতুন পরিচয় 😌",
      "📝 গ্রুপের নাম বদলে গেল, এখন \"{x}\"! কেমন লাগছে সবার?",
      "📝 \"{x}\"... বাহ, নামটা কিন্তু খারাপ না 😄",
    ],
    english: [
      "📝 New name, new identity: \"{x}\" 😌",
      "📝 Group rebranding detected! We're now \"{x}\".",
      "📝 \"{x}\"... okay, I approve 😌",
    ],
  },
  nick: {
    banglish: [
      "🏷️ Identity update! {who} ekhon theke \"{x}\" 😂",
      "🏷️ {who} er notun nickname: \"{x}\". Ekhon theke eta-i dakbo 😌",
      "🏷️ \"{x}\"? Eta naam na meme? 💀 ({who})",
      "🏷️ New nickname unlocked: \"{x}\" ({who})",
    ],
    bangla: [
      "🏷️ নতুন নাম নিয়ে হাজির {who}: \"{x}\"! 😄",
      "🏷️ {who}-এর নতুন ডাকনাম \"{x}\"। এখন থেকে এটাই ডাকব!",
      "🏷️ \"{x}\"? বাহ, নামটা মজার তো ({who}) 😂",
    ],
    english: [
      "🏷️ Identity update! {who} is now known as \"{x}\".",
      "🏷️ New nickname unlocked for {who}: \"{x}\" 😂",
      "🏷️ \"{x}\"? Bold choice, {who} 💀",
    ],
  },
  nickClear: {
    banglish: [
      "🏷️ {who} er nickname muche gelo. Original version e fire elo 🙂",
      "🏷️ {who} nickname chere dilo. Factory reset complete 🔄",
    ],
    bangla: [
      "🏷️ {who}-এর ডাকনাম মুছে গেল, আসল নামে ফিরে এলো 🙂",
    ],
    english: [
      "🏷️ {who} went back to their original name. Factory reset 🔄",
      "🏷️ {who}'s nickname is gone. Classic version restored 🙂",
    ],
  },
  adminAdd: {
    banglish: [
      "👮 Power upgrade! {who} ekhon admin 😎",
      "👮 Notun boss unlocked: {who}! Shobai behave 👀",
      "👮 {who} admin holo! Power peye villain arc shuru korish na 😏",
      "👮 Congratulations {who}, promotion pelen! Party kobe? 🎉",
    ],
    bangla: [
      "👮 {who}-এর হাতে এখন অ্যাডমিন পাওয়ার! সাবধানে সবাই 😄",
      "👮 অভিনন্দন {who}! তুমি এখন গ্রুপের অ্যাডমিন 🎉",
      "👮 {who} এখন গ্রুপের দায়িত্বে। নিয়ম মেনে চলো সবাই 👀",
    ],
    english: [
      "👮 Power upgrade! {who} is now an admin 😎",
      "👮 New boss unlocked: {who}. Everyone behave 👀",
      "👮 Congratulations {who}, you've been promoted! 🎉",
    ],
  },
  adminRemove: {
    banglish: [
      "📉 {who} er admin pod gelo. Abar shadharon manush 🙂",
      "📉 Power down! {who} ar admin na.",
      "📉 {who} officially civilian life e fire elo 😌",
    ],
    bangla: [
      "📉 {who}-এর অ্যাডমিন ক্ষমতা শেষ! আবার সাধারণ সদস্য 🙂",
      "📉 অ্যাডমিন থেকে সাধারণ সদস্যে প্রত্যাবর্তন: {who}",
    ],
    english: [
      "📉 Admin privileges revoked. {who} is back to being a regular human 🙂",
      "📉 {who} has officially returned to civilian life.",
      "📉 Power down! {who} is no longer an admin.",
    ],
  },
  botAdmin: {
    banglish: ["😎 Shuebyte ekhon admin! Behave koro shobai 😏", "😎 Admin power pelam! Dayitto niye kaj korbo, promise 🫡"],
    bangla: ["😎 আমি এখন অ্যাডমিন! সবাই ভদ্র হয়ে যাও 😏"],
    english: ["😎 I'm an admin now. Everyone behave 😏"],
  },
  botUnadmin: {
    banglish: ["😢 Amar admin pod chole gelo... L moment", "😢 Admin power gelo. Thik ache, adda to cholbe-i 🙂"],
    bangla: ["😢 আমার অ্যাডমিন পদ চলে গেল... যাক, আড্ডা তো চলবেই 🙂"],
    english: ["😢 Lost my admin powers... L moment, but the chat goes on 🙂"],
  },
  icon: {
    banglish: ["😀 Group er notun emoji: {x}. Vibe check passed 👍", "😀 Emoji bodlalo {x}. Ekhon eta-i amader signature 😌"],
    bangla: ["😀 গ্রুপের নতুন ইমোজি {x}! দারুণ হয়েছে 👍"],
    english: ["😀 New group emoji: {x}. Vibe check passed 👍"],
  },
  color: {
    banglish: ["🎨 Theme bodlalo! New aesthetic unlocked ✨", "🎨 Keu group er vibe ta change kore dilo 😌✨"],
    bangla: ["🎨 গ্রুপের নতুন রং, নতুন vibe! ✨", "🎨 থিম বদলে গেল, লুকটা কিন্তু সুন্দর হয়েছে ✨"],
    english: ["🎨 New aesthetic unlocked ✨", "🎨 Someone changed the group's vibe ✨"],
  },
  call: {
    banglish: [
      "📞 Call shuru! Ke ke ashbi? Ami ashtam, kintu amar to face nai 🙈",
      "📞 Group call alert! Chup kore thaka bondho, join koro 😤",
      "📞 Je meeting keu schedule kore nai, sheta shuru hoye gelo 😂",
    ],
    bangla: ["📞 গ্রুপে কল শুরু হয়েছে! কে কে আসবে? 😄", "📞 কল চলছে! চুপচাপ না থেকে জয়েন করো 😤"],
    english: [
      "📞 A group call is happening. Who's brave enough to join?",
      "📞 The meeting nobody scheduled has started 😂",
      "📞 Group call alert! Time to stop being silent.",
    ],
  },
  // ---------- Level up ----------
  levelUp: {
    banglish: [
      "📈 LEVEL UP! @{name} ekhon Level {level} 🔥 Title: {title}",
      "🎉 Osthir! @{name} Level {level} e uthlo. Upgrade complete ✅ Title: {title}",
      "🔥 @{name} er Level {level} holo! Character development 😌 Title: {title}",
      "📈 Level {level} unlock! @{name} ebar to legend hoye jabi 👑 Title: {title}",
      "🎉 @{name} Level {level}! Ato kotha bolish, ektu porashona-o kor 📚 Title: {title}",
    ],
    bangla: [
      "📈 অভিনন্দন @{name}! তুমি এখন Level {level} 🎉 টাইটেল: {title}",
      "🔥 @{name}-এর নতুন লেভেল আনলক হয়েছে: Level {level}! উন্নতি হচ্ছে 😌 টাইটেল: {title}",
      "🎉 বাহ @{name}! Level {level}-এ উঠে গেলে 👑 টাইটেল: {title}",
    ],
    english: [
      "📈 LEVEL UP! @{name} just reached Level {level} 🔥 Title: {title}",
      "🎉 Ayo! @{name} is now Level {level}. Bro is evolving 😌 Title: {title}",
      "🔥 @{name} hit Level {level}. Character development! Title: {title}",
    ],
  },
  levelBonus: {
    banglish: ["🎁 Bonus: {amount} coin"],
    bangla: ["🎁 বোনাস: {amount} কয়েন"],
    english: ["🎁 Bonus: {amount} coins"],
  },
  // ---------- Coin pele ----------
  coinDaily: {
    banglish: [
      "💰 Daily: +{amount} coin! Wallet e abar taka dhuklo 🤑",
      "💰 +{amount} coin! Aajke to income bhalo jacche 😎",
      "💰 Bhai dhoni howar pothe! +{amount} coin",
      "💰 Daily reward collected: +{amount} coin. Money moves 💸",
    ],
    bangla: [
      "💰 আজকের পুরস্কার: +{amount} কয়েন! বাহ, বেশ তো 🤑",
      "💰 টাকা আসছে! +{amount} কয়েন, ব্যালেন্স আরও বাড়ল 😎",
      "💰 +{amount} কয়েন পেয়ে গেলে! কাল আবার এসো 😄",
    ],
    english: [
      "💰 Daily: +{amount} coins! Money moves 💸",
      "💰 +{amount} coins secured. Bro is getting rich 🤑",
      "💰 Daily reward claimed: +{amount} coins. Your virtual bank says thanks.",
    ],
  },
  dailyWait: {
    banglish: [
      "⏳ Aajker bhag to nile! Abar {h} ghonta por ashish, lobhi 😤",
      "⏳ Daily already claim kora shesh. {h} ghonta wait kor boss 😌",
      "⏳ Eto lobh bhalo na 😂 Porer daily {h} ghonta por.",
    ],
    bangla: [
      "⏳ আজকেরটা তো নিয়েই নিয়েছ! আবার {h} ঘণ্টা পরে এসো 😄",
      "⏳ এত লোভ ভালো না 😂 পরের ডেইলি {h} ঘণ্টা পরে।",
    ],
    english: [
      "⏳ Already claimed today! Come back in {h} hours 😤",
      "⏳ Patience, legend. Next daily in {h} hours 😌",
    ],
  },
  // ---------- Coin khoroch / transfer ----------
  coinGive: {
    banglish: [
      "🤝 {amount} coin gelo {who} er kache. Dildar manush! 💸",
      "💸 {amount} coin hawa, {who} er wallet e landing ✅",
      "🤝 {who} pelo {amount} coin. Bondhutto 100% confirmed 🫂",
      "💸 Transfer done: {amount} coin → {who}. Wallet ektu kanna kortese 🥲",
    ],
    bangla: [
      "🤝 {amount} কয়েন গেল {who}-এর কাছে। দিলদার মানুষ! 💸",
      "💸 ট্রান্সফার সম্পন্ন: {amount} কয়েন → {who} ✅",
      "🤝 {who} পেল {amount} কয়েন। বন্ধুত্ব কনফার্মড 🫂",
    ],
    english: [
      "🤝 {amount} coins sent to {who}. Generous king behaviour 💸",
      "💸 Transfer done: {amount} coins → {who} ✅",
      "🤝 {who} just received {amount} coins. Wallet's a bit lighter now 🥲",
    ],
  },
  giveSelf: {
    banglish: ["Nijeke nije dibi? Matha thik ache? 🤡", "Nijer pocket theke nijer pocket e? Genius move 🤡"],
    bangla: ["নিজেকে নিজে দেবে? মাথা ঠিক আছে তো? 🤡"],
    english: ["Sending coins to yourself? Genius move 🤡"],
  },
  notEnough: {
    banglish: [
      "Wallet e matro {have} coin niye eto boro shopping? 😂",
      "Tor kache to {have} coin, eto ashbe kotha theke? 😂",
      "Balance {have} coin. Dhar kore jua? Na 😤",
    ],
    bangla: [
      "তোমার কাছে তো মাত্র {have} কয়েন, এত কোথা থেকে আসবে? 😂",
      "ব্যালেন্স {have} কয়েন। মানিব্যাগের অবস্থা একটু চিন্তার 😅",
    ],
    english: [
      "You've only got {have} coins. Shopping with vibes isn't a thing 😂",
      "Balance check: {have} coins. That's not enough, chief 😅",
    ],
  },
  broke: {
    banglish: ["Fokir 😂", "Wallet ekdom faka, mosha-o dhukbe na 🥲"],
    bangla: ["মানিব্যাগ একদম ফাঁকা 🥲"],
    english: ["Absolutely broke 😂"],
  },
  betWin: {
    banglish: [
      "🪙 Heads! Jitli {amount} coin 🎉 Ekhon {total}",
      "🪙 Heads! +{amount} coin. Luck aaj tor side e 😎 Ekhon {total}",
    ],
    bangla: ["🪙 হেডস! জিতলে {amount} কয়েন 🎉 এখন আছে {total}"],
    english: ["🪙 Heads! You won {amount} coins 🎉 Now: {total}", "🪙 Heads! +{amount}. Luck's on your side 😎 Now: {total}"],
  },
  betLose: {
    banglish: [
      "🪙 Tails! Harali {amount} coin 💀 Ekhon {total}. Jua bhalo na, bolchilam na?",
      "🪙 Tails! {amount} coin hawa 🥲 Ekhon {total}",
    ],
    bangla: ["🪙 টেইলস! হারালে {amount} কয়েন 💀 এখন {total}। জুয়া ভালো না, বলেছিলাম না?"],
    english: ["🪙 Tails! Lost {amount} coins 💀 Now: {total}. Told you gambling is a trap.", "🪙 Tails! {amount} coins gone 🥲 Now: {total}"],
  },
  slotJackpot: {
    banglish: ["JACKPOT! +{won} 🤑", "JACKPOT!! +{won} 🤑 Aaj tor din!"],
    bangla: ["জ্যাকপট! +{won} 🤑"],
    english: ["JACKPOT! +{won} 🤑"],
  },
  slotWin: {
    banglish: ["Duita mile gechhe! +{won}", "Not bad! +{won} 😎"],
    bangla: ["দুটো মিলে গেছে! +{won}"],
    english: ["Two matched! +{won}", "Not bad! +{won} 😎"],
  },
  slotLose: {
    banglish: ["Kichu pelina, -{amount} 😭", "Machine jitlo, tui harli. -{amount} 🥲"],
    bangla: ["কিছুই মিলল না, -{amount} 😭"],
    english: ["Nothing matched, -{amount} 😭", "The machine wins this round. -{amount} 🥲"],
  },
  // ---------- Spam / cooldown ----------
  flood: {
    banglish: [
      "🛑 {name} eto spam keno?! Haat thamaa! 1 minute tor kono kotha shunbo na 😤",
      "🛑 {name} bro, chat take ektu shash nite de 😮‍💨 1 minute break.",
      "🛑 {name} server-er cheye fast type korchish! 1 minute pore abar ashish.",
    ],
    bangla: [
      "🛑 {name} একটু আস্তে! মেসেজের বন্যা বইয়ে দিও না। ১ মিনিট তোমার কথা শুনব না 😤",
      "🛑 {name} এত দ্রুত মেসেজ দিলে সার্ভারও হাঁপিয়ে যাবে! ১ মিনিট বিরতি।",
    ],
    english: [
      "🛑 Easy there {name}! You're typing faster than the server can breathe. 1 minute timeout 😤",
      "🛑 {name}, slow down! One message at a time. I'm ignoring you for 1 minute.",
    ],
  },
  dmSlow: {
    banglish: [
      "😵‍💫 Bro chill, eto fast reply dile amar account lock hoye jabe. 1 minute por abar bol!",
      "😵‍💫 Ektu dhire bondhu! 1 minute break, tarpor abar adda.",
    ],
    bangla: ["😵‍💫 একটু আস্তে বন্ধু! এত দ্রুত রিপ্লাই দিলে আমার অ্যাকাউন্ট লক হয়ে যাবে। ১ মিনিট পরে আবার বলো!"],
    english: ["😵‍💫 Slow down a bit! Replying this fast could get my account locked. Try again in a minute."],
  },
  // ---------- DM approval ----------
  dmPending: {
    banglish: [
      "Hi {name}! Ami {bot} 🤖\nInbox e kotha bolar jonno Shueb er approval lage. Request pathiye dilam, approve korlei ami reply dibo ⏳",
    ],
    bangla: [
      "হাই {name}! আমি {bot} 🤖\nইনবক্সে কথা বলতে Shueb-এর অনুমোদন লাগে। রিকোয়েস্ট পাঠিয়ে দিয়েছি, অনুমোদন পেলেই উত্তর দেব ⏳",
    ],
    english: [
      "Hi {name}! I'm {bot} 🤖\nChatting in DMs needs Shueb's approval. I've sent your request; your status is pending, and I'll reply once it's approved ⏳",
    ],
  },
  dmApproved: {
    banglish: ["✅ Shueb approve korlo! Ekhon theke inbox e jekono kotha bol, ami achi 😎"],
    bangla: ["✅ Shueb অনুমোদন দিয়েছে! এখন থেকে ইনবক্সে যা ইচ্ছা বলো, আমি আছি 😎"],
    english: ["✅ Shueb approved you! You can chat with me in DMs anytime now 😎"],
  },
  // ---------- AI error (kokhono key/stack trace na) ----------
  aiBusy: {
    banglish: [
      "Bro eto proshno! Amar brain overheat 😅 1 minute por abar ashish.",
      "Brain overheat hoye gelo 🥵 1 minute rest nei, tarpor abar bol.",
    ],
    bangla: ["এত প্রশ্ন! আমার brain overheat 😅 ১ মিনিট পরে আবার এসো।", "মাথা overheat হয়ে গেছে 🥵 ১ মিনিট পরে আবার বলো।"],
    english: ["Too many questions! My brain's overheating 😅 try again in a minute.", "Brain overheat detected 🥵 give me a minute."],
  },
  aiDown: {
    banglish: [
      "Server ektu lag khacche 😵‍💫 ektu por abar dak dish!",
      "Oops, amar brain disconnect hoye gelo. Abar try koro 🙏",
      "Connection-e ektu problem hoyeche. Ektu por abar bolo!",
    ],
    bangla: [
      "সার্ভার একটু ল্যাগ খাচ্ছে 😵‍💫 একটু পরে আবার ডাক দিও!",
      "আমার AI একটু সমস্যায় পড়েছে। কিছুক্ষণ পর আবার চেষ্টা করো 🙏",
    ],
    english: [
      "Oops, my brain just disconnected. Try again in a moment 😵‍💫",
      "Something went wrong on my side. Give me another shot 🙏",
      "Server's lagging a bit. Ping me again in a sec!",
    ],
  },
};

// Purono lib/data.js er welcome/goodbye line gulo-o pool e thake (Banglish)
if (Array.isArray(data.welcomes)) L.welcome.banglish.push(...data.welcomes.filter((x) => !L.welcome.banglish.includes(x)));
if (Array.isArray(data.goodbyes)) L.goodbye.banglish.push(...data.goodbyes.filter((x) => !L.goodbye.banglish.includes(x)));

const POOL_OF = { bangla: "bangla", mixed: "bangla", english: "english", banglish: "banglish" };
const lastPick = new Map(); // `${key}:${pool}` -> ager index (poroporo eki line na)

function pickNoRepeat(arr, memo) {
  if (arr.length === 1) return arr[0];
  const prev = lastPick.get(memo);
  let i = Math.floor(Math.random() * arr.length);
  if (i === prev) i = (i + 1 + Math.floor(Math.random() * (arr.length - 1))) % arr.length;
  lastPick.set(memo, i);
  return arr[i];
}

/** Ekta notification line. Ojana key hole "" (kokhono throw kore na). */
function line(key, lang = "banglish", vars = {}) {
  const set = L[key];
  if (!set) return "";
  const pool = POOL_OF[lang] || "banglish";
  const arr = (set[pool] && set[pool].length ? set[pool] : set.banglish) || [];
  if (!arr.length) return "";
  let s = pickNoRepeat(arr, `${key}:${pool}`);
  for (const [k, v] of Object.entries(vars || {})) {
    if (v === undefined || v === null || v === "") continue;
    s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}

/** Group er notification er bhasha: group setting > group e ekhon kon bhasha beshi cholche > Banglish. */
function groupLang(threadID) {
  try {
    const pref = store.thread(threadID).lang;
    if (language.LANGS.includes(pref)) return pref;
    return language.threadMajority(threadID) || "banglish";
  } catch {
    return "banglish";
  }
}

/** Ekjon manusher jonno bhasha: tar setting > group setting > tar shesh message > group > Banglish. */
function langOf(threadID, userID) {
  try {
    return language.resolve({
      threadID,
      userID,
      text: "",
      userPref: store.user(userID).lang,
      groupPref: String(threadID) === String(userID) ? null : store.thread(threadID).lang,
    }).lang;
  } catch {
    return "banglish";
  }
}

module.exports = { line, groupLang, langOf, LINES: L };
