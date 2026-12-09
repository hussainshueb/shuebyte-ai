const { send, downloadAsStream, getJSON, pick } = require("../lib/helpers");

// Reddit er moja meme subreddit gula (shob family-friendly na hole skip kore)
const MEME_SUBS = ["memes", "wholesomememes", "ProgrammerHumor", "dankmemes"];

async function sendImage(api, event, url, caption) {
  try {
    const ext = url.split("?")[0].split(".").pop().toLowerCase();
    const stream = await downloadAsStream(url, ["jpg", "jpeg", "png", "gif", "webp"].includes(ext) ? ext : "jpg");
    return send(api, event.threadID, caption, { attachment: stream });
  } catch {
    return send(api, event.threadID, "Chhobi ta ante parlam na 😅 abar try koro.");
  }
}

module.exports = [
  // /meme ekhon commands/images.js e (AI meme soho)
  {
    name: "cat",
    help: "biral er chhobi 🐱",
    async run(api, event) {
      try {
        const j = await getJSON("https://api.thecatapi.com/v1/images/search");
        return sendImage(api, event, j[0].url, "Meow 🐱");
      } catch {
        return send(api, event.threadID, "Biral palai gechhe 🐈");
      }
    },
  },
  {
    name: "dog",
    help: "kukur er chhobi 🐶",
    async run(api, event) {
      try {
        const j = await getJSON("https://dog.ceo/api/breeds/image/random");
        return sendImage(api, event, j.message, "Gheu 🐶");
      } catch {
        return send(api, event.threadID, "Kukur ta beraite gechhe 🐕");
      }
    },
  },
  {
    name: "song",
    aliases: ["gaan"],
    help: "<gaaner naam> - YouTube link",
    async run(api, event, args) {
      const q = args.join(" ").trim();
      if (!q) return send(api, event.threadID, "Gaaner naam likho: /song tumi robe nirobe");
      try {
        const res = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, {
          headers: { "Accept-Language": "en" },
          signal: AbortSignal.timeout(10000),
        });
        const html = await res.text();
        const id = html.match(/"videoId":"([\w-]{11})"/)?.[1];
        if (!id) throw new Error("not found");
        return send(api, event.threadID, `🎵 ${q}\nhttps://www.youtube.com/watch?v=${id}`);
      } catch {
        return send(api, event.threadID, `🎵 Ei link e khuje dekho:\nhttps://www.youtube.com/results?search_query=${encodeURIComponent(q)}`);
      }
    },
  },
  {
    name: "image",
    aliases: ["photo", "pic"],
    help: "<topic> - oi topic er ekta asol chhobi (internet theke)",
    async run(api, event, args) {
      const q = args.join(" ").trim();
      if (!q) return send(api, event.threadID, "Kiser chhobi? /image sunset beach");
      try {
        const j = await getJSON(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=20&mature=false`);
        const list = (j?.results || []).filter((r) => r.url && !r.mature);
        if (!list.length) return send(api, event.threadID, `"${q}" er kono chhobi pelam na 🤷 onno bhabe likhe dekho.`);
        // Prothom kayekta theke random, jate protibar eki chhobi na ashe
        for (const r of [...list.slice(0, 8)].sort(() => Math.random() - 0.5).slice(0, 3)) {
          try {
            const ext = String(r.filetype || r.url.split("?")[0].split(".").pop() || "jpg").toLowerCase();
            const stream = await downloadAsStream(r.url, ["jpg", "jpeg", "png", "gif", "webp"].includes(ext) ? ext : "jpg");
            return send(api, event.threadID, `🖼️ ${q}${r.creator ? `\n📷 ${r.creator}` : ""}`, { attachment: stream });
          } catch {
            // ei ta namlo na, porer ta try
          }
        }
        throw new Error("download failed");
      } catch {
        return send(api, event.threadID, "Chhobi ta ante parlam na 😅 abar try koro.");
      }
    },
  },
];
