// AI generator command er common kaj: quota, typing, mode/bhasha, error, fictional label.
const ai = require("./ai");
const limits = require("./limits");
const { aiOpts } = require("./aictx");
const { send, pick, isOwner, isCreator, getUser, getName, targetOf } = require("./helpers");

const PER_MIN = Number(process.env.AI_FUN_PER_USER_MIN) || 6;
const FICTION = "\n\n(100% fictional • just for fun)";

// Protibar alada output er jonno ekta random "angle"
const ANGLES = [
  "Ekdom notun idea dao, common/purono joke na.",
  "Shesh e ekta unexpected twist rakho.",
  "Mile gele deshi (Bangladeshi) reference dao.",
  "Over-the-top dramatic koro.",
  "Choto ar punchy rakho.",
  "Ekta absurd, hashir detail dhukao.",
  "Kono ekta khub specific, relatable situation dhoro.",
];

function quota(event) {
  if (isOwner(event.senderID)) return null;
  const w = limits.take(`gen:${event.senderID}`, PER_MIN, 60_000);
  return w ? `😮‍💨 Bro slow down! ${w} second por abar.` : null;
}

/** Target manush "Naam (chhele/meye)" format e, Shueb hole janiye dey. */
async function who(api, t) {
  const u = await getUser(api, t.id);
  const tag = u.gender === "female" ? "meye" : u.gender === "male" ? "chhele" : "gender ojana";
  return `"${u.name}" (${tag})${isCreator(t.id, t.name) ? " [ei manush Shueb, tomar creator: take shudhu hype/respect, roast na]" : ""}`;
}

const self = async (api, event) => ({ id: event.senderID, name: await getName(api, event.senderID) });
const targetOrSelf = async (api, event) => (await targetOf(api, event)) || self(api, event);

/**
 * AI diye likhe pathay.
 * header: shuru te (jemon "📰 BREAKING"), fictional: niche label, langText: bhasha bujhar jonno user er lekha.
 */
async function gen(api, event, { task, header = "", fictional = false, mentionList = [], langText = "", angle = true, fallback = null }) {
  const q = quota(event);
  if (q) return send(api, event.threadID, q, { replyTo: event.messageID });
  try { api.sendTypingIndicator?.(true, event.threadID)?.catch?.(() => {}); } catch {}
  const opts = aiOpts(event, langText);
  try {
    const out = await ai.creative(angle ? `${task}\n(${pick(ANGLES)})` : task, opts);
    return send(api, event.threadID, `${header}${out}${fictional ? FICTION : ""}`, { replyTo: event.messageID, mentionList });
  } catch (e) {
    limits.refund(`gen:${event.senderID}`);
    console.error("[gen]", e.message);
    // Offline backup (jemon purono pickup line list) thakle sheta-i dei
    if (fallback) return send(api, event.threadID, `${header}${fallback()}`, { replyTo: event.messageID, mentionList });
    return send(api, event.threadID, ai.friendlyError(e, opts.lang), { replyTo: event.messageID });
  }
}

module.exports = { gen, who, self, targetOrSelf, FICTION };
