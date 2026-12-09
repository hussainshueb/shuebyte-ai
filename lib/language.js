// Bangla + English + Banglish bhasha system.
// Protiti message, protiti user er jonno alada vabe bhasha dhore (pura group er jonno ekta na).
// Priority: user er nijer /language > group er /language group > message dekhe auto detect.

const LANGS = ["bangla", "english", "banglish", "mixed"];

const LABEL = {
  bangla: "বাংলা (Bengali script)",
  english: "English",
  banglish: "Banglish (Roman horofe Bangla)",
  mixed: "Mixed (বাংলা + English)",
  auto: "Auto (message dekhe nije bujhbe)",
};

// Command e je shob naam likhle hobe
const ALIASES = {
  auto: "auto", detect: "auto", default: "auto", reset: "auto",
  bangla: "bangla", bengali: "bangla", bn: "bangla", bangali: "bangla", "বাংলা": "bangla",
  english: "english", en: "english", eng: "english", ingreji: "english", "ইংরেজি": "english",
  banglish: "banglish", banglesh: "banglish", romanized: "banglish", roman: "banglish", benglish: "banglish",
  mixed: "mixed", mix: "mixed",
};
const normalize = (v) => ALIASES[String(v || "").trim().toLowerCase()] || null;

// ---------- Detection ----------
const BN_CHAR = /[ঀ-৿]/g;
const LATIN_CHAR = /[A-Za-z]/g;

// Roman horofe Bangla (Banglish) er common shobdo. English er shathe mile jay emon shobdo (to, so, more, bad) rakhi nai.
const BANGLISH = new Set(`
ami amar amake amra amader tumi tomar tomake tora toder tui tor toke apni apnar apnake se shey tar take tara tader
ki kii kire kirey kemon kmn kemne kmne keno kno kothay kothai kokhon kobe koto koyta kara kar ke kew keu kichu kisu kicchu
ache ase achi asi achis asis acho aso achen asen chilo silo chila chilam silam nai nei nah naa hoy hoi hobe hbe hoise hoyeche hoiche hoilo holo hocche hocche hoitese hoitase
kor koro kore korbo korbi korbe korlam korli korlo korchi kortesi kortasi kortese kortase korteso korcho korchis korish koris korsi korsos korsi
bol bolo boli bolbo bolbi bolse bolche bolchi bolis bolish bollam bolli
jao jai jabo jabi jabe gelam geli gese gechi gechhe jachi jacchi jaitesi
khabo khaiso khaisos khaicho khaisi kheyecho kheyechi khete khaite khawa
dekh dekho dekhi dekhbo dekhsi dekhechi dekhlam dekhis
jani janina jano janis janish janos bujhi bujhlam bujhsi bujhli bujhis bujhos
valo bhalo valoi bhaloi kharap kharaf onek onk ektu aktu shob sob shobai sobai beshi kom
ajke aj aaj kal kalke ekhon akhon pore porey agey tokhon shokal sokal bikal raat dupur
obostha obosta khobor khbr shotti sotti asholei ashole ekdom ekdm thik thikache accha acha achha
bhai vai bhaiya mama dost dosto bondhu apu apa bon baba ammu abbu
na nah hmm hya haa hae haan
diye dite dibo dibi dao den nibo nibi nao nen
lagbe lage lagche lagse lagtese parbo parbi pari paro parsi parchi
shala sala pagol pagla faltu bekar jhamela jhamela jhamelay chup thak thako baad
kisu kono kun konta konti ekta akta duita duto tinta
mone moja moza dhur dur arey arre ore orey eije ei oi ta ti tah
khela khelbo porasona porashona pora porbo
`.split(/\s+/).filter(Boolean));

// English er common shobdo (Banglish e shadharonoto ashe na)
const ENGLISH = new Set(`
i im i'm am is was were be been being the a an and or but if then than this that these those
you your yours you're u ur he it its they them their we our us my me mine
what why how when where who which whose whom
do does did done doing dont don't doesnt didnt can cant can't could would should will wont won't shall may might must
have has had having get got gonna wanna gotta going go went come came
not no yes yeah yep nope please thanks thank sorry hello hey hi
about with from into onto for of in on at by up down out over just really very so too also still even only
know think want need like love hate feel make made take took give gave tell told say said see saw look
good bad great nice cool fine okay sure today tomorrow yesterday now later
something anything nothing everything someone anyone everyone people thing things time day
`.split(/\s+/).filter(Boolean));

// Banglish er shesh e eshob thake (kortesi, jabo, korlam, bolchis, khaiso)
const BANGLISH_SUFFIX = /(tesi|tasi|tese|tase|teso|chhi|cchi|chis|chish|lam|li|bo|bi|ben|sos|isi|iso|ilam|ilo)$/;

function words(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/@\S+/g, " ")
    .split(/[^a-z'ঀ-৿]+/)
    .filter(Boolean);
}

/**
 * Ekta message er bhasha: "bangla" | "english" | "banglish" | "mixed" | null.
 * null mane bujha gelo na (shudhu emoji, "ok", "lol", naam), tokhon ager context dekhe thik hobe.
 */
function detect(text) {
  const s = String(text || "");
  const bn = (s.match(BN_CHAR) || []).length;
  const ws = words(s);

  if (bn > 0) {
    const bnWords = ws.filter((w) => /[ঀ-৿]/.test(w)).length;
    const latinWords = ws.filter((w) => /^[a-z']{2,}$/.test(w)).length;
    // Bangla horof er majhe English shobdo (mood, bro, exam) thakle mixed
    if (latinWords >= 1 && latinWords / Math.max(1, bnWords + latinWords) >= 0.2) return "mixed";
    return "bangla";
  }

  const latin = ws.filter((w) => /^[a-z']+$/.test(w));
  if (!latin.length) return null;

  let b = 0;
  let e = 0;
  for (const w of latin) {
    if (BANGLISH.has(w)) b += 1;
    else if (ENGLISH.has(w)) e += 1;
    else if (w.length >= 4 && BANGLISH_SUFFIX.test(w)) b += 0.5;
  }
  if (b === 0 && e === 0) return null;
  if (b >= 1 && b * 1.5 >= e) return "banglish";
  if (e > 0) return "english";
  return null;
}

// ---------- Context mone rakha (per user, per thread) ----------
const userLast = new Map(); // `${threadID}:${userID}` -> {lang, at}
const threadRecent = new Map(); // threadID -> [{userID, lang}]
const THREAD_MAX = 12;
const USER_TTL = 6 * 3600_000; // 6 ghonta por purono bhasha bhule jay

/** Protiti message e call hoy: ke kon bhashay kotha bolche mone rakhe. Detect kora bhasha return kore. */
function observe(threadID, userID, text) {
  const lang = detect(text);
  if (!lang) return null;
  userLast.set(`${threadID}:${userID}`, { lang, at: Date.now() });
  const list = threadRecent.get(String(threadID)) || [];
  list.push({ userID: String(userID), lang });
  if (list.length > THREAD_MAX) list.shift();
  threadRecent.set(String(threadID), list);
  return lang;
}

function lastOf(threadID, userID) {
  const v = userLast.get(`${threadID}:${userID}`);
  return v && Date.now() - v.at < USER_TTL ? v.lang : null;
}

/** Group e shesh kotha gulay kon bhasha beshi cholche. */
function threadMajority(threadID) {
  const list = threadRecent.get(String(threadID)) || [];
  if (!list.length) return null;
  const count = {};
  list.slice(-8).forEach((x, i) => (count[x.lang] = (count[x.lang] || 0) + 1 + i * 0.01)); // tie hole notun ta jite
  return Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * Ei reply kon bhashay hobe.
 * @returns {{lang, source}} source: "user" | "group" | "message" | "user-context" | "group-context" | "default"
 */
function resolve({ threadID, userID, text, userPref, groupPref }) {
  if (LANGS.includes(userPref)) return { lang: userPref, source: "user" };
  if (LANGS.includes(groupPref)) return { lang: groupPref, source: "group" };
  const now = detect(text);
  if (now) return { lang: now, source: "message" };
  const mine = lastOf(threadID, userID);
  if (mine) return { lang: mine, source: "user-context" };
  const group = threadMajority(threadID);
  if (group) return { lang: group, source: "group-context" };
  return { lang: "banglish", source: "default" };
}

// ---------- AI er jonno instruction ----------
const DIRECTIVES = {
  bangla:
    "LANGUAGE FOR THIS REPLY = BANGLA SCRIPT. Write the whole reply in natural, everyday Bangladeshi Bengali using Bengali script (বাংলা হরফ), the way young Bangladeshi friends text each other (cholito bhasha, tui/tumi as fits), never stiff textbook or sadhu Bangla and never word-by-word machine translation. Common English words Bangladeshis normally say in English (bro, chill, exam, vibe, sorry) can stay in English letters, but every Bangla word must be in Bengali script, no Roman-letter Bangla. Use correct Bengali spelling.",
  english:
    "LANGUAGE FOR THIS REPLY = ENGLISH. Write the whole reply in casual, natural English like a Gen Z friend. Do not switch to Bangla or Banglish (a name or a single slang word the user themselves used is fine).",
  banglish:
    "LANGUAGE FOR THIS REPLY = BANGLISH. Write Bangla using Roman/English letters, the way Bangladeshis text (for example the style of: ki obostha bro, ki korteso, ajke mood off keno), mixing in English slang naturally. Do NOT use Bengali script at all.",
  mixed:
    "LANGUAGE FOR THIS REPLY = MIXED (code-switching). The user mixes Bengali script with English words. Mirror that naturally: write the Bangla parts in Bengali script and keep the English words in English exactly the way the user does (for example the style of: কী হয়েছে bro, কে mood নষ্ট করল আবার). Do not convert it fully to one language.",
};
const COMMON =
  " Keep this one language style for the entire reply, do not switch randomly. Do not translate the user's message unless they ask. If the user clearly asks you to reply in a specific language or to translate something, do what they ask for that reply. Emojis are fine.";

function directive(lang) {
  return (DIRECTIVES[lang] || DIRECTIVES.banglish) + COMMON;
}

const STRICT = {
  bangla: "IMPORTANT: your previous attempt was in the wrong script. Write it in Bengali script (বাংলা) this time.",
  english: "IMPORTANT: your previous attempt was not in English. Write it in English this time, no Bengali script.",
  banglish: "IMPORTANT: your previous attempt used Bengali script. Write it in Roman letters (Banglish) this time, zero Bengali script.",
};

/** Reply ta chawa script e holo kina (bhul hole ai.js ekbar abar try kore). */
function scriptOk(reply, lang) {
  const s = String(reply || "");
  const bn = (s.match(BN_CHAR) || []).length;
  const la = (s.match(LATIN_CHAR) || []).length;
  if (bn + la < 6) return true;
  if (lang === "bangla") return bn / (bn + la) >= 0.5;
  if (lang === "english" || lang === "banglish") return bn === 0;
  return true; // mixed: jekono ta chole
}

module.exports = { LANGS, LABEL, normalize, detect, observe, resolve, lastOf, threadMajority, directive, scriptOk, STRICT, DIRECTIVES };
