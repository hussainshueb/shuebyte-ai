// Ekta event theke AI er option: kon bhasha, kon mode, family group kina. Shob command eki jinish use kore.
const language = require("./language");
const store = require("./store");

/** Ei manusher reply er bhasha: user setting > group setting > message dekhe auto. */
function langOf(event, text = "") {
  return language.resolve({
    threadID: event.threadID,
    userID: event.senderID,
    text,
    userPref: store.user(event.senderID).lang,
    groupPref: event.isGroup === false ? null : store.thread(event.threadID).lang,
  }).lang;
}

function aiOpts(event, text = "") {
  const t = store.thread(event.threadID);
  return { lang: langOf(event, text), mode: t.mode || "normal", family: !!t.settings.family };
}

/** Group er recent kotha (context setting off thakle ba DM hole faka). */
function chatContext(event, n = 15) {
  if (event.isGroup === false) return "";
  if (store.thread(event.threadID).settings.context === false) return "";
  return require("./ai").recentText(event.threadID, n);
}

/** User er deya lekha prompt e dhokanor age porishkar (instruction bhanga thekate quote chinho bad, choto kori). */
function userText(s, max = 300) {
  return String(s || "").replace(/[`"“”]/g, "'").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

module.exports = { langOf, aiOpts, chatContext, userText };
