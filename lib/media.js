// Messenger er chhobi (attachment) khuje ber kora, nirapode download kora, ar AI er jonno chhoto kora.
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const MAX_BYTES = Math.max(1, Number(process.env.IMAGE_MAX_MB) || 8) * 1024 * 1024;
const MAX_SIDE = 1536; // AI ke pathanor age eto boro kori (token bachay)
const IMAGE_TYPES = new Set(["photo", "animated_image", "image"]);
// Shudhu Facebook/Messenger er CDN theke chhobi nei (onno jekono link na, SSRF bachate)
const ALLOWED_HOSTS = [/\.fbcdn\.net$/i, /\.fbsbx\.com$/i, /(^|\.)facebook\.com$/i, /(^|\.)messenger\.com$/i, /(^|\.)fbcdn\.net$/i];
const OK_MIME = /^image\/(jpeg|jpg|png|webp|gif|bmp)$/i;
// Shudhu tests/smoke.js er jonno (Messenger chara onno link theke test chhobi): production e kokhono set hoy na
const TEST_ANY_HOST = process.env.SHUEBYTE_TEST === "1";

// threadID -> { url, sender, at } : group e shesh pathano chhobi (3 minute mone rakhe, shudhu link)
const lastImage = new Map();
const LAST_TTL = 3 * 60_000;

function imageFromAttachments(list) {
  for (const a of list || []) {
    if (!IMAGE_TYPES.has(a?.type)) continue;
    const url = a.largePreviewUrl || a.url || a.previewUrl || a.thumbnailUrl;
    if (url) return url;
  }
  return null;
}

/** Notun message e chhobi thakle mone rakhe (pore "/caption" likhle oita dhore). */
function noteImage(event) {
  const url = imageFromAttachments(event.attachments);
  if (url) lastImage.set(String(event.threadID), { url, sender: String(event.senderID), at: Date.now() });
}

/**
 * Command er jonno chhobi: 1) ei message er attachment 2) je message e reply korche tar chhobi
 * 3) ei manush 3 minute er moddhe ei chat e je chhobi pathiyeche.
 */
function findImage(event) {
  const own = imageFromAttachments(event.attachments) || imageFromAttachments(event.messageReply?.attachments);
  if (own) return own;
  const last = lastImage.get(String(event.threadID));
  if (last && last.sender === String(event.senderID) && Date.now() - last.at < LAST_TTL) return last.url;
  return null;
}

class MediaError extends Error {
  constructor(code, msg) {
    super(msg || code);
    this.code = code;
  }
}

function hostAllowed(url) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && ALLOWED_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

/** Messenger er chhobi download kore Buffer dey. Size, type, host check kore. */
async function downloadImage(url, { allowAnyHost = false, timeoutMs = 20000 } = {}) {
  if (!allowAnyHost && !TEST_ANY_HOST && !hostAllowed(url)) throw new MediaError("host", "chhobi ta Messenger er na");
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: "follow", headers: { Accept: "image/*" } });
  if (!res.ok) throw new MediaError("http", `HTTP ${res.status}`);
  const type = (res.headers.get("content-type") || "").split(";")[0].trim();
  if (!OK_MIME.test(type)) throw new MediaError("type", `unsupported ${type}`);
  const len = Number(res.headers.get("content-length") || 0);
  if (len > MAX_BYTES) throw new MediaError("size", "file onek boro");
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_BYTES) throw new MediaError("size", "file onek boro");
  return buf;
}

/** Jekono chhobi ke JPEG e anbe, boro dik maxSide er beshi hobe na. GIF hole prothom frame. */
async function normalize(buf, maxSide = MAX_SIDE, quality = 85) {
  let img;
  try {
    img = await loadImage(buf);
  } catch {
    throw new MediaError("type", "chhobi ta khola gelo na");
  }
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return { buf: c.toBuffer("image/jpeg", quality), width: w, height: h, mime: "image/jpeg" };
}

/** Message theke chhobi khuje, download kore, normalize kore dey. Chhobi na thakle null. */
async function imageFromEvent(event, maxSide = MAX_SIDE) {
  const url = findImage(event);
  if (!url) return null;
  return normalize(await downloadImage(url), maxSide);
}

/** User ke dekhanor moto error (bhitorer error/link dekhay na). */
function mediaErrorText(e) {
  switch (e?.code) {
    case "size": return `📦 Chhobi ta onek boro (${Math.round(MAX_BYTES / 1048576)}MB er kom pathao).`;
    case "type": return "🖼️ Ei format ta parlam na. JPG, PNG, WEBP ba GIF pathao.";
    case "host": return "🔒 Shudhu Messenger e pathano chhobi niye kaj kori.";
    default: return "😵 Chhobi ta namate parlam na, abar pathiye try koro.";
  }
}

const NO_IMAGE_HELP = (cmd, p = "/") =>
  `🖼️ Kon chhobi? Chhobi pathiye tar upor reply diye ${p}${cmd} likho (ba chhobi pathanor 3 minute er moddhe ${p}${cmd}).`;

module.exports = { noteImage, findImage, downloadImage, normalize, imageFromEvent, mediaErrorText, MediaError, NO_IMAGE_HELP, hostAllowed };
