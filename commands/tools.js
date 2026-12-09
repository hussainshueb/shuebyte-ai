// Kajer jinish: AI chhobi, weather, translate, group er adda summary.
const config = require("../lib/config");
const ai = require("../lib/ai");
const { send, downloadAsStream, getJSON } = require("../lib/helpers");

const WMO = {
  0: "☀️ Poriskar akash", 1: "🌤️ Mostly poriskar", 2: "⛅ Halka megh", 3: "☁️ Meghla", 45: "🌫️ Kuasha", 48: "🌫️ Kuasha",
  51: "🌦️ Gurigur brishti", 53: "🌦️ Gurigur brishti", 55: "🌧️ Brishti", 61: "🌧️ Halka brishti", 63: "🌧️ Brishti", 65: "🌧️ Bhari brishti",
  71: "🌨️ Halka borof", 73: "🌨️ Borof", 75: "❄️ Bhari borof", 80: "🌦️ Thotka brishti", 81: "🌧️ Brishti", 82: "⛈️ Mushuldhare brishti",
  95: "⛈️ Bojropat", 96: "⛈️ Bojropat + shil", 99: "⛈️ Bojropat + shil",
};

// /time: desh/shohor er naam -> timezone. Common gula ekhane, baki open-meteo geocoding diye.
const TZ = {
  bangladesh: "Asia/Dhaka", bd: "Asia/Dhaka", dhaka: "Asia/Dhaka", "বাংলাদেশ": "Asia/Dhaka", deshe: "Asia/Dhaka",
  uk: "Europe/London", england: "Europe/London", london: "Europe/London", britain: "Europe/London", "united kingdom": "Europe/London", birmingham: "Europe/London",
  india: "Asia/Kolkata", pakistan: "Asia/Karachi", nepal: "Asia/Kathmandu", "sri lanka": "Asia/Colombo", bhutan: "Asia/Thimphu", maldives: "Indian/Maldives",
  "saudi arabia": "Asia/Riyadh", saudi: "Asia/Riyadh", uae: "Asia/Dubai", dubai: "Asia/Dubai", qatar: "Asia/Qatar", kuwait: "Asia/Kuwait", oman: "Asia/Muscat", bahrain: "Asia/Bahrain",
  malaysia: "Asia/Kuala_Lumpur", singapore: "Asia/Singapore", japan: "Asia/Tokyo", china: "Asia/Shanghai", korea: "Asia/Seoul", "south korea": "Asia/Seoul",
  thailand: "Asia/Bangkok", indonesia: "Asia/Jakarta", philippines: "Asia/Manila", turkey: "Europe/Istanbul", iran: "Asia/Tehran", iraq: "Asia/Baghdad", egypt: "Africa/Cairo",
  usa: "America/New_York", us: "America/New_York", america: "America/New_York", "new york": "America/New_York", canada: "America/Toronto",
  australia: "Australia/Sydney", "new zealand": "Pacific/Auckland", germany: "Europe/Berlin", france: "Europe/Paris", italy: "Europe/Rome", spain: "Europe/Madrid",
  portugal: "Europe/Lisbon", ireland: "Europe/Dublin", netherlands: "Europe/Amsterdam", sweden: "Europe/Stockholm", russia: "Europe/Moscow", brazil: "America/Sao_Paulo",
};
const MULTI = { usa: 1, us: 1, america: 1, canada: 1, australia: 1, russia: 1, brazil: 1, indonesia: 1 };

function timeLine(place, zone) {
  const now = new Date();
  const time = now.toLocaleTimeString("en-GB", { timeZone: zone, hour: "numeric", minute: "2-digit", hour12: true });
  const date = now.toLocaleDateString("en-GB", { timeZone: zone, weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const off = new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(now).find((x) => x.type === "timeZoneName")?.value || "";
  return `📍 ${place}\n⏰ ${time.toUpperCase()}\n📅 ${date}\n🌐 ${zone.replace(/_/g, " ")} (${off.replace("GMT", "UTC") || "UTC"})`;
}

module.exports = [
  // /imagine ekhon commands/images.js e (notun provider system soho)
  {
    name: "weather",
    aliases: ["abohawa", "wether"],
    cat: "tools",
    help: "<shohor> - abohawa",
    async run(api, event, args) {
      const city = args.join(" ").trim() || "Dhaka";
      try {
        const g = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`);
        const p = g?.results?.[0];
        if (!p) return send(api, event.threadID, `"${city}" naame kono jaiga pelam na. Banan thik kor 😤`);
        const w = await getJSON(
          `https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}` +
            "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m" +
            "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1"
        );
        const c = w.current, d = w.daily;
        const tip = c.temperature_2m >= 32 ? "Gorom! Pani khash beshi 💧" : c.temperature_2m <= 12 ? "Thanda! Jacket nish 🧥" : (d.precipitation_probability_max?.[0] ?? 0) >= 60 ? "Chhata nish ☂️" : "Bhalo din, ber ho 😎";
        return send(api, event.threadID,
          `📍 ${p.name}${p.country ? ", " + p.country : ""}\n${WMO[c.weather_code] || "🌡️"}\n` +
          `🌡️ ${Math.round(c.temperature_2m)}°C (mone hoy ${Math.round(c.apparent_temperature)}°C)\n` +
          `⬆️ ${Math.round(d.temperature_2m_max[0])}° ⬇️ ${Math.round(d.temperature_2m_min[0])}°  ·  💧 ${c.relative_humidity_2m}%  ·  💨 ${Math.round(c.wind_speed_10m)} km/h\n` +
          `☔ Brishti chance: ${d.precipitation_probability_max?.[0] ?? "?"}%\n\n🤖 Shuebyte: ${tip}`);
      } catch {
        return send(api, event.threadID, "Abohawa office bondho ekhon 🌧️ ektu por try kor.");
      }
    },
  },
  {
    name: "time",
    aliases: ["shomoy", "clock"],
    cat: "tools",
    help: "<desh/shohor> - oikhane ekhon koyta baje",
    async run(api, event, args) {
      const q = args.join(" ").trim();
      if (!q) return send(api, event.threadID, `🕐 Ekhon shomoy\n\n${timeLine("Bangladesh 🇧🇩", "Asia/Dhaka")}\n\n${timeLine("UK 🇬🇧", "Europe/London")}\n\nOnno desh: ${config.prefix}time japan`);
      const key = q.toLowerCase();
      let zone = TZ[key], place = q.length <= 3 ? q.toUpperCase() : q.replace(/\b\w/g, (c) => c.toUpperCase());
      if (!zone) {
        try {
          const g = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1`);
          const p = g?.results?.[0];
          if (p?.timezone) {
            zone = p.timezone;
            place = `${p.name}${p.country && p.country !== p.name ? ", " + p.country : ""}`;
          }
        } catch {
          // net problem: niche "pelam na" bolbe
        }
      }
      if (!zone) return send(api, event.threadID, `"${q}" naame kono desh/shohor pelam na 🤔 Banan thik kor, ba boro shohor er naam de.`);
      try {
        return send(api, event.threadID, `🕐 𝗟𝗢𝗖𝗔𝗟 𝗧𝗜𝗠𝗘\n\n${timeLine(place, zone)}${MULTI[key] ? "\n(Ei desh e onek timezone, eta main ta. Shohor er naam dile exact pabi.)" : ""}`);
      } catch {
        return send(api, event.threadID, "Ghori ta ektu thamche gelo 😅 abar try kor.");
      }
    },
  },
  {
    name: "translate",
    aliases: ["tr", "onubad"],
    cat: "tools",
    help: "[bhasha] <lekha> - onubad (message e reply diyeo hoy)",
    async run(api, event, args) {
      let lang = "";
      if (args[0] && /^(en|english|bn|bangla|bangla?lish|hi|hindi|ar|arabic|ur|urdu|es|fr|de|ja|ko|zh)$/i.test(args[0])) lang = args.shift();
      const text = args.join(" ").trim() || event.messageReply?.body || "";
      if (!text) return send(api, event.threadID, `Ki onubad korbo? ${config.prefix}tr en ami tomake miss kori\nBa kono message e reply diye ${config.prefix}tr`);
      const target = lang ? `"${lang}" bhashay` : "English hole Banglish e (Roman horofe Bangla), ar Bangla/Banglish hole English e";
      try {
        const r = await ai.once(`Ei lekhata ${target} onubad koro. Shudhu onubad ta likho, kono extra kotha na:\n\n${text}`);
        return send(api, event.threadID, `🌐 ${r}`, { replyTo: event.messageID });
      } catch (e) {
        return send(api, event.threadID, ai.friendlyError(e));
      }
    },
  },
  {
    name: "summary",
    aliases: ["recap", "tldr"],
    cat: "tools",
    help: "group e ektu age ki kotha holo, Shuebyte short e bolbe",
    async run(api, event) {
      const log = ai.recentText(event.threadID, 25);
      if (!log) return send(api, event.threadID, "Ami chalu howar por ekhono kew kichu bole nai 🤷");
      try {
        const r = await ai.once(
          `Ei group chat ta Shuebyte AI er Gen Z style e Banglish e 3-5 ta bullet e summary koro (ke ki bollo, ki niye adda). Moja kore, kintu thik thik. Chat:\n${log}`
        );
        return send(api, event.threadID, `📝 Shuebyte er recap (no cap):\n${r}`);
      } catch (e) {
        return send(api, event.threadID, ai.friendlyError(e));
      }
    },
  },
];
