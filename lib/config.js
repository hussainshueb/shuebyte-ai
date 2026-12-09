const list = (v) =>
  (v || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

module.exports = {
  geminiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  botName: process.env.BOT_NAME || "Shuebyte AI",
  prefix: process.env.PREFIX || "/",
  ownerIds: list(process.env.OWNER_IDS),
  allowedThreads: list(process.env.ALLOWED_THREADS),
  appStatePath: process.env.APPSTATE_PATH || "appstate.json",
  cooldownMs: 3000,
  // Personal message (DM): friend ra bot er shathe inbox e kotha bolte parbe
  dmEnabled: !/^(0|false|off|no)$/i.test(process.env.DM_ENABLED || "on"),
  dmPerMinute: Number(process.env.DM_PER_MINUTE) || 6, // ekjon minute e koto ta DM reply pabe
};
