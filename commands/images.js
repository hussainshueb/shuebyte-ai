// 🎨 AI Image & Media: imagine, avatar, comic, poster, logo, meme, wanted, sticker, enhance, describe, caption, roastpic
const fs = require("fs");
const path = require("path");
const config = require("../lib/config");
const ai = require("../lib/ai");
const language = require("../lib/language");
const imagegen = require("../lib/imagegen");
const fx = require("../lib/imagefx");
const media = require("../lib/media");
const limits = require("../lib/limits");
const { aiOpts, chatContext, userText } = require("../lib/aictx");
const { send, getJSON, pick, targetOf, getName, getUser, isOwner, isCreator } = require("../lib/helpers");

const P = config.prefix;
const IMG_PER_USER_HOUR = Number(process.env.IMAGE_PER_USER_HOUR) || 8;
const IMG_PER_GROUP_HOUR = Number(process.env.IMAGE_PER_GROUP_HOUR) || 30;
const VISION_PER_USER = Number(process.env.VISION_PER_USER_10MIN) || 6;
const TMP = path.join(__dirname, "..", "tmp");

/** Buffer ke attachment kore pathay (tmp file, pathano shesh hole muche jay). */
async function sendBuffer(api, event, buf, body, { ext = "jpg", mentionList = [] } = {}) {
  fs.mkdirSync(TMP, { recursive: true });
  const file = path.join(TMP, `img-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`);
  fs.writeFileSync(file, buf);
  const stream = fs.createReadStream(file);
  stream.on("close", () => fs.rm(file, { force: true }, () => {}));
  return send(api, event.threadID, body, { attachment: stream, replyTo: event.messageID, mentionList });
}

/** AI chhobi er quota: Shueb er limit nai. Ok hole null, na hole user ke dekhanor message. */
function imageQuota(event) {
  if (isOwner(event.senderID)) return null;
  const cool = limits.take(`imgcool:${event.senderID}`, 1, 20_000);
  if (cool) return `⏳ Ektu dom ne, ${cool} second por abar chhobi chao.`;
  const u = limits.take(`img:${event.senderID}`, IMG_PER_USER_HOUR, 3600_000);
  if (u) {
    limits.refund(`imgcool:${event.senderID}`);
    return `🎨 Tor ei ghontar chhobi quota (${IMG_PER_USER_HOUR} ta) shesh. ${limits.waitText(u)} por abar.`;
  }
  const g = limits.take(`imggroup:${event.threadID}`, IMG_PER_GROUP_HOUR, 3600_000);
  if (g) {
    limits.refund(`img:${event.senderID}`);
    limits.refund(`imgcool:${event.senderID}`);
    return `🎨 Ei chat er ei ghontar chhobi quota shesh. ${limits.waitText(g)} por abar try koro.`;
  }
  return null;
}
function refundImage(event) {
  limits.refund(`img:${event.senderID}`);
  limits.refund(`imggroup:${event.threadID}`);
}

function visionQuota(event) {
  if (isOwner(event.senderID)) return null;
  const w = limits.take(`vision:${event.senderID}`, VISION_PER_USER, 600_000);
  return w ? `👀 Eto chhobi dekhte dekhte chokh bethay! ${limits.waitText(w)} por abar.` : null;
}

function loadingText(what) {
  const q = imagegen.queueLength();
  const line = q > 0 ? `\n⏳ Line e ${q} ta chhobi age ache, ektu beshi shomoy lagte pare.` : "";
  return `${what} 20-60 second de ✨${line}`;
}

/** Bangla/Banglish prompt hole image AI er jonno choto English prompt e anubad. */
async function englishPrompt(text) {
  if (language.detect(text) === "english") return text;
  try {
    const r = await ai.once(
      `Translate this image idea into one short, vivid English image-generation prompt (max 40 words). ` +
      `Only output the prompt.\n<<<\n${userText(text, 300)}\n>>>`
    );
    return r.replace(/^["'\s]+|["'\s]+$/g, "") || text;
  } catch {
    return text;
  }
}

/** Chhobi banano + quota + error handle. ok hole buffer, na hole null (user ke already janano hoye gechhe). */
async function makeImage(api, event, prompt, size, loading) {
  const q = imageQuota(event);
  if (q) {
    await send(api, event.threadID, q, { replyTo: event.messageID });
    return null;
  }
  await send(api, event.threadID, loadingText(loading), { replyTo: event.messageID });
  try {
    const { buf } = await imagegen.generate(prompt, size);
    return buf;
  } catch (e) {
    refundImage(event);
    await send(api, event.threadID, imagegen.errorText(e), { replyTo: event.messageID });
    return null;
  }
}

const argText = (args, event) => args.join(" ").trim() || (event.messageReply?.body || "").trim();

async function needImage(api, event, cmd) {
  try {
    const img = await media.imageFromEvent(event);
    if (!img) await send(api, event.threadID, media.NO_IMAGE_HELP(cmd, P), { replyTo: event.messageID });
    return img;
  } catch (e) {
    console.error(`[${cmd}] image:`, e.message);
    await send(api, event.threadID, media.mediaErrorText(e), { replyTo: event.messageID });
    return null;
  }
}

async function visionCmd(api, event, cmd, task) {
  const q = visionQuota(event);
  if (q) return send(api, event.threadID, q, { replyTo: event.messageID });
  const img = await needImage(api, event, cmd);
  if (!img) return;
  try { api.sendTypingIndicator?.(true, event.threadID)?.catch?.(() => {}); } catch {}
  try {
    const r = await ai.vision(task, img, aiOpts(event));
    return send(api, event.threadID, r, { replyTo: event.messageID });
  } catch (e) {
    console.error(`[${cmd}]`, e.message);
    return send(api, event.threadID, ai.friendlyError(e, aiOpts(event).lang), { replyTo: event.messageID });
  }
}

// memegen.link er text encoding
function memeText(s) {
  const t = fx.latinOnly(String(s || "")).slice(0, 90);
  if (!t) return "_";
  return t
    .replace(/_/g, "__").replace(/-/g, "--").replace(/ /g, "_")
    .replace(/\?/g, "~q").replace(/&/g, "~a").replace(/%/g, "~p").replace(/#/g, "~h")
    .replace(/\//g, "~s").replace(/\\/g, "~b").replace(/</g, "~l").replace(/>/g, "~g").replace(/"/g, "''");
}
const MEME_TEMPLATES = {
  drake: [2, "Drake: line1 = jeta reject, line2 = jeta prefer"],
  db: [3, "Distracted Boyfriend: line1 = notun lobh (other woman), line2 = chhele (je tempt hocche), line3 = girlfriend (je dayitto)"],
  gru: [4, "Gru's plan: 4 step, 4th step e plan ulte jay (3 ar 4 same hote pare)"],
  pigeon: [3, "Is this a pigeon: line1 = manush, line2 = jinish, line3 = 'Is this ...?' bhul bujha"],
  fine: [2, "This is fine: line1 = situation, line2 = 'This is fine'"],
  buzz: [2, "X X everywhere: line1 = 'X', line2 = 'X everywhere'"],
  spongebob: [2, "Mocking SpongeBob: line1 = keu bole, line2 = sheta mocking cAsE e"],
  success: [2, "Success Kid: choto jit"],
  both: [2, "Why not both: line1 = proshno, line2 = 'why not both?'"],
  "woman-cat": [2, "Woman yelling at cat: line1 = ragi manush er obhijog, line2 = biral er cool uttor"],
  astronaut: [4, "Always has been: line1 = obak hoye abishkar, line2 = 'Wait, it's all X?', line3 = 'Always has been', line4 = faka rakho ' '"],
  exit: [3, "Left exit: line1 = bhalo rasta, line2 = pagla rasta, line3 = gari (je pagla rasta ney)"],
  harold: [2, "Hide the pain Harold: hashi mukhe kosto"],
  mordor: [2, "One does not simply: line1 = 'One does not simply', line2 = kaj"],
  fry: [2, "Futurama Fry: 'Not sure if X / or Y'"],
  rollsafe: [2, "Roll Safe: buddhiman-type bokami logic"],
  stonks: [2, "Stonks: bhul hishab e lav"],
  "panik-kalm-panik": [3, "Panik / Kalm / Panik"],
  gb: [4, "Galaxy brain: 4 step e aro beshi 'genius' (asole bokami)"],
  pooh: [2, "Tuxedo Pooh: line1 = shadharon version, line2 = fancy version"],
  sadfrog: [2, "Feels bad man"],
  same: [3, "They're the same picture: line1 = jinish A, line2 = jinish B, line3 = 'They're the same picture'"],
};

async function aiMeme(api, event, topic, fromChat) {
  const q = imageQuota(event);
  if (q) return send(api, event.threadID, q, { replyTo: event.messageID });
  const opts = aiOpts(event, topic);
  const list = Object.entries(MEME_TEMPLATES).map(([id, [n, d]]) => `${id} (${n} line): ${d}`).join("\n");
  const ctx = fromChat ? chatContext(event, 15) : "";
  if (fromChat && !ctx) {
    refundImage(event);
    return send(api, event.threadID, `Ekhono group e emon adda hoy nai je meme banabo 🤷 ${P}meme <topic> diye try koro.`, { replyTo: event.messageID });
  }
  const about = ctx ? `Group er ei adda theke ekta moja moment niye:\n<<<\n${ctx}\n>>>` : `Topic: <<<${userText(topic, 200)}>>>`;
  const style = opts.lang === "english" ? "English" : "Banglish (Roman horofe Bangla, karon meme font e Bangla horof nai) ba English";
  try {
    const j = await ai.creativeJSON(
      `Ekta moja meme banao. ${about}\nNicher template gula theke best ta bachho:\n${list}\n` +
      `Lekha hobe ${style}, protiti line choto (max 8 shobdo), kono emoji na. Kauke apoman na.\n` +
      `Format: {"template":"id","lines":["...","..."]}`,
      opts
    );
    const tpl = MEME_TEMPLATES[j?.template] ? j.template : "drake";
    const need = MEME_TEMPLATES[tpl][0];
    const lines = (Array.isArray(j?.lines) ? j.lines : []).slice(0, need);
    while (lines.length < need) lines.push(" ");
    const url = `https://api.memegen.link/images/${tpl}/${lines.map(memeText).join("/")}.jpg?width=800`;
    const buf = await media.downloadImage(url, { allowAnyHost: true, timeoutMs: 25000 });
    return sendBuffer(api, event, buf, `😂 ${fromChat ? "Group er adda theke meme" : userText(topic, 60)}`);
  } catch (e) {
    refundImage(event);
    console.error("[meme ai]", e.message);
    return send(api, event.threadID, "Meme ta banate parlam na 😅 ektu por abar try koro.", { replyTo: event.messageID });
  }
}

const MEME_SUBS = ["memes", "wholesomememes", "ProgrammerHumor", "dankmemes"];

module.exports = [
  {
    name: "imagine",
    aliases: ["img", "draw", "art"],
    cat: "images",
    help: "<description> - AI chhobi banay 🎨 (bangla/english jekono bhashay)",
    async run(api, event, args) {
      const raw = argText(args, event);
      if (!raw) return send(api, event.threadID, `Ki akbo? ${P}imagine biral er gaye school uniform, rickshaw chalacche`);
      let prompt;
      try {
        prompt = imagegen.cleanPrompt(raw);
      } catch (e) {
        return send(api, event.threadID, imagegen.errorText(e), { replyTo: event.messageID });
      }
      const en = await englishPrompt(prompt);
      const buf = await makeImage(api, event, en, { width: 768, height: 768 }, "🎨 Shuebyte akte boshlo...");
      if (buf) return sendBuffer(api, event, buf, `🖼️ ${userText(raw, 120)}`);
    },
  },
  {
    name: "meme",
    cat: "images",
    help: "[topic] - random meme; topic dile AI meme; /meme chat = group er adda theke meme",
    async run(api, event, args) {
      const topic = args.join(" ").trim();
      if (/^(chat|adda|group)$/i.test(topic)) return aiMeme(api, event, "", true);
      if (topic) return aiMeme(api, event, topic, false);
      try {
        for (let i = 0; i < 3; i++) {
          const j = await getJSON(`https://meme-api.com/gimme/${pick(MEME_SUBS)}`);
          if (j?.url && !j.nsfw && !j.spoiler) {
            const buf = await media.downloadImage(j.url, { allowAnyHost: true });
            return sendBuffer(api, event, buf, `😂 ${j.title || ""}`);
          }
        }
      } catch {}
      return send(api, event.threadID, "Meme pelam na, nijei ekta meme hoye ja 🤡");
    },
  },
  {
    name: "wanted",
    cat: "images",
    help: "@keu - WANTED poster (chhobi te reply dile oi chhobi, na hole profile pic)",
    async run(api, event) {
      const target = (await targetOf(api, event)) || { id: event.senderID, name: await getName(api, event.senderID) };
      let photo = null;
      try {
        // Age user er deya chhobi, na thakle target er profile pic (group er member der card e jeta use hoy)
        const img = await media.imageFromEvent(event, 900);
        photo = img?.buf || (await require("../lib/cards").profilePic(api, event.threadID, target.id));
      } catch (e) {
        return send(api, event.threadID, media.mediaErrorText(e), { replyTo: event.messageID });
      }
      const opts = aiOpts(event);
      const u = await getUser(api, target.id);
      const creator = isCreator(target.id, target.name);
      let j = {};
      try {
        j = await ai.creativeJSON(
          `"${u.name}" (${u.gender === "female" ? "meye" : u.gender === "male" ? "chhele" : "gender ojana"}) er jonno ekta moja WANTED poster.` +
          (creator ? " Se Shueb, bot er creator: take legend hishebe dekhao (jemon 'too much talent')." : "") +
          ` "crime": bondhu-shulov moja 'oporadh' (jemon group e shudhu 'ok' reply), Roman horofe (English/Banglish), max 14 shobdo. ` +
          `"reward": moja puroshkar, Roman horofe, max 6 shobdo. Real oporadh ba apoman na.\nFormat: {"crime":"...","reward":"..."}`,
          opts
        );
      } catch {
        j = { crime: pick(["Seen kore reply na deya", "Group e shudhu sticker pathano", "Treat er kotha bole palano"]), reward: "1 plate kacchi" };
      }
      try {
        const buf = await fx.wantedPoster({ photo, name: u.name, crime: j.crime, reward: j.reward });
        return sendBuffer(api, event, buf, `🤠 WANTED: @${target.name}\n(100% fictional • just for fun)`, { mentionList: [target] });
      } catch (e) {
        console.error("[wanted]", e.message);
        return send(api, event.threadID, "Poster ta banate parlam na 😅", { replyTo: event.messageID });
      }
    },
  },
  {
    name: "sticker",
    aliases: ["stk"],
    cat: "images",
    help: "[lekha] - transparent sticker (chhobi te reply dile chhobi soho)",
    async run(api, event, args) {
      const text = args.join(" ").trim();
      let photo = null;
      try {
        photo = (await media.imageFromEvent(event, 1024))?.buf || null;
      } catch (e) {
        return send(api, event.threadID, media.mediaErrorText(e), { replyTo: event.messageID });
      }
      if (!text && !photo) return send(api, event.threadID, `Ki lekha thakbe? ${P}sticker ami chill 😎\n(Chhobi te reply diye ${P}sticker dile chhobi diyeo hoy)`);
      if (text && !fx.latinOnly(text) && !photo) return send(api, event.threadID, "Sticker e lekha English/Roman horofe dao (Bangla font nai) 🙏");
      try {
        const png = await fx.sticker({ text, photo });
        return sendBuffer(api, event, png, "", { ext: "png" });
      } catch (e) {
        console.error("[sticker]", e.message);
        return send(api, event.threadID, "Sticker banate parlam na 😅", { replyTo: event.messageID });
      }
    },
  },
  {
    name: "enhance",
    aliases: ["hd", "upscale"],
    cat: "images",
    help: "chhobi porishkar/sharp + 2x boro (chhobi te reply diye)",
    async run(api, event) {
      const q = visionQuota(event);
      if (q) return send(api, event.threadID, q, { replyTo: event.messageID });
      let url;
      try {
        url = media.findImage(event);
        if (!url) return send(api, event.threadID, media.NO_IMAGE_HELP("enhance", P), { replyTo: event.messageID });
        const raw = await media.downloadImage(url);
        const out = await fx.enhance(raw);
        return sendBuffer(api, event, out.buf, `✨ Enhanced: ${out.width}x${out.height}${out.upscaled ? " (2x)" : ""}\n(Sharp + contrast + color fix, AI redraw na)`);
      } catch (e) {
        console.error("[enhance]", e.message);
        return send(api, event.threadID, media.mediaErrorText(e), { replyTo: event.messageID });
      }
    },
  },
  {
    name: "describe",
    aliases: ["whatisthis", "dekh"],
    cat: "images",
    help: "chhobi te ki ache bole dey (chhobi te reply diye)",
    run: (api, event) =>
      visionCmd(api, event, "describe",
        "Ei chhobi te ki ache sheta 3-5 line e boornona koro: mul jinish, jayga, mood, lekha thakle sheta. Manush thakle tader poshak/kaj bolo, kintu chehara niye mantobbo ba ke se anuman na."),
  },
  {
    name: "caption",
    cat: "images",
    help: "chhobir jonno 3 ta moja caption (chhobi te reply diye)",
    run: (api, event) =>
      visionCmd(api, event, "caption",
        "Ei chhobir jonno 3 ta alada dhoroner moja social-media caption dao (1 ta witty, 1 ta Gen Z, 1 ta deshi). Numbered list, protita 1 line. Chehara/shorir niye na."),
  },
];

module.exports.push(...require("./download"));
module.exports.push(...require("./shop"));
