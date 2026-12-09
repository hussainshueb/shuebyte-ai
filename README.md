# 🤖 Shuebyte AI (v3): Messenger er Gen Z Adda Bot

> **v3 e notun:**
> - Naam ekhon **Shuebyte AI**. Persona: intelligent, funny, Bengali Gen Z style.
> - **Gender thik moto bujhe:** naam dekhe (Bangladeshi naam list), Facebook, ar nije set kora. Bhul hole `/gender male` ba `/gender female`. Shueb parbe `/setgender @keu female`.
>   Gender jana na thakle bot "bhai/apu" type kichu bolbe na, naam diye dakbe.
> - **Inbox (DM) e kotha:** bot er Facebook friend ra personal message dile bot uttor dibe (mention lage na). Friend na hole 24 ghontay ekbar bole dey, tarpor chup.
>   Shueb: `/dm on/off`, `/allowdm @keu` (friend na holeo allow), `/blockdm @keu`, `/resetdm @keu`. Minute e 6 ta reply limit (account safe).
> - Bug fix: "Hussain" naam er jekono manush ke Shueb bhabto (ekhon shudhu OWNER_IDS), Windows e purono `bot.lock` er jonno bot start hoto na,
>   `/ai` command e ager ekta message context theke hariye jeto, typing indicator fail hole error, hosting e stop korle data save hoto na.

> **v2 e notun:** Teach system, Rank/XP + level title, Coin economy (daily, bet, slot, give, leaderboard), Quiz e coin + AI quiz + 24 ta notun Bangladesh quiz,
> Auto react, Anti gali, Anti spam, AFK, Group change e bot er comment, Custom welcome/leave, Tagall, Bot ban, Settings on/off,
> AI chhobi (/imagine), Weather, Translate, Chat summary, ar bot ekhon group er ager kotha-o bujhe uttor dey.
> Shob data `data/db.json` e thake, restart dileo hariye jay na.

Messenger group ar inbox er jonno moja AI bot: **Shuebyte AI**. Smart, funny, Gen Z vibe. Bhalo kotha bolle chill, gali dile savage comeback. AI (Google Gemini, free) diye Banglish e kotha bole.

Bot er limit: gali shudhu "gadha, bandor, beyadob" type, flirt e kono sexual kotha na, ar keu "thamen" bolle flirt bondho kore. Eigula `lib/ai.js` e lekha ache.

> ⚠️ **Age porun:** Eta Meta er official bot na. Ekta normal Facebook account ke automate kore, tai **bot er account ta ban hote pare**.
> **Kokhono nijer main account use korben na.** Bot er jonno alada account banan.

---

## Commands

| Command | Ki kore |
|---|---|
| `@Shuebyte AI <kotha>` ba bot er message e reply | AI er shathe adda |
| `/ai <kotha>` | AI ke sorasori proshno |
| `/joke` · `/joke ai` | Joke (list theke / AI notun banabe) |
| `/roast @keu` | Halka moja roast (AI) |
| `/love @a @b` (ba `/ship`) | Love test % |
| `/pair` | Group theke random juti |
| `/slap @keu` · `/hug @keu` | Thappor / jhappi GIF soho |
| `/truth` · `/dare` · `/tod` | Truth or dare (`/tod` random kauke dhore) |
| `/dice` · `/quiz` | Lokkha, quiz (a/b/c/d diye uttor) |
| `/meme` · `/cat` · `/dog` | Meme ar chhobi |
| `/quote` · `/quote ai` | Moja quote (list theke / AI notun banabe) |
| `/anime <naam>` | Anime info: score, episode, genre, story, poster (naam na dile random top anime) |
| `/movie [genre/mood]` (ba `/film`) | 3 ta movie recommendation (AI), jemon `/movie horror` |
| `/compliment @keu` | Compliment 💐 |
| `/bday @keu` (ba `/hbd`) | Birthday wish 🎂 (AI) |
| `/pickup [@keu]` | Cheesy pickup line 😏 |
| `/song <naam>` (ba `/gaan`) | YouTube link |
| `/kick @keu` | Group theke ber kore (shudhu group admin/owner, bot keo admin hote hobe) |
| `/restart` | Bot restart (shudhu owner) |
| `/creator` | Ke bot ke baniyeche (Shueb er porichoy) |
| `/del` (bot er message e reply diye) | bot er oi message unsend kore |
| `/uptime` · `/id` · `/help` | Info |

### 🆕 v2 commands
| Command | Ki kore |
|---|---|
| `/help` · `/help <category>` · `/help all` | Category wise command list |
| `/teach kire bot = ki re gadha \| bol beta` | bot ke reply shekha (ekadhik reply `\|` diye). Keu "kire bot" likhlei bot uttor dibe |
| `/teachlist` · `/unteach <kotha>` | Shekhano list / muche fela |
| `/rank [@keu]` · `/top` · `/top coin` | Level, XP, title / leaderboard |
| `/daily` · `/bal` · `/give @keu 50` | Daily coin + streak, balance, coin dao |
| `/bet 50` · `/slot 50` | Coin diye khela (`all` = shob) |
| `/quiz ai <topic>` | AI notun quiz banabe. Thik uttor = +30 coin |
| `/imagine <lekha>` | AI chhobi (free, pollinations.ai) |
| `/weather <shohor>` · `/tr [en] <lekha>` · `/summary` | Abohawa, onubad, adda er summary |
| `/afk [karon]` | AFK; keu mention dile bot janabe |
| `/settings` · `/set <feature> on/off` | Feature chalu/bondho (admin) |
| `/tagall [msg]` · `/setwelcome` · `/setleave` | Shobaike tag, nijer welcome/bidaay lekha (`{name}` = manush) |
| `/ban @keu` · `/unban @keu` · `/warns [@keu]` | bot oi manush ke ignore korbe, warning dekha |
| `/groupinfo` · `prefix` likhle | Group info, prefix |

**Automatic:** keyword e emoji react (haha 😆, biryani 🍗, Shueb 👑...), spam korle 1 minute ignore, `/set antigali on` korle nongra gali te warning,
group naam/nickname/admin/emoji bodlale ba call shuru hole bot comment kore, kotha bolle XP ar level up announce.

Keu group e join korle welcome, leave korle bidaay message automatic.
`/slap`, `/roast`, `/kick` mention chara-o kaj kore: kono message e **reply** diye command likhun.

---

## Setup (Windows, ~15 minute)

### 1. Node.js install
https://nodejs.org theke **LTS** version (22 ba notun) namiye install korun.

### 2. Setup chalan
**`setup.bat`** e double-click korun. Eta dependencies install korbe. Pashei purono `adda-bot` folder thakle
oikhan theke `.env` ar `appstate.json` nije-i copy kore nibe, tai step 3-4 abar korte hobe na.

### 3. Gemini API key (free)
1. https://aistudio.google.com/apikey e Google account diye dhukun.
2. **Create API key** chapun, key ta copy korun.
3. `.env` file ta Notepad e khulun, `GEMINI_API_KEY=` er pore paste korun.

### 4. Bot er Facebook account er cookie (`appstate.json`)
1. Chrome e notun ekta **profile** khulun (upore dane profile icon → Add). Main profile e korben na.
2. Oi profile e **bot er Facebook account** e login korun.
3. Chrome Web Store theke **Cookie-Editor** extension install korun.
4. facebook.com khola obosthay extension e click → **Export** → **JSON**.
5. Ei folder e `appstate.json` naame ekta file banan, copy kora lekha ta paste kore save korun.
6. Tarpor oi Chrome profile theke **logout korben na**, shudhu tab bondho korun. Logout korle cookie batil hoye jay.

> 🔒 `appstate.json` = bot account er puro chabi. Kauke deben na, kothao upload korben na.

### 5. Chalan
Purono bot er window khola thakle **age oita bondho korun** (duita ekshathe chalale double reply jabe; v2 nije-i check kore).
**`start.bat`** e double-click. "✅ Shuebyte AI chalu!" dekhle bot ready.
Bot account ke friends group e add korun, tarpor group e `/help` likhun.

### 6. Owner ar group set korun (recommended)
1. Group e `/id` likhun: apnar ID ar group ID dekhabe.
2. `.env` e:
   - `OWNER_IDS=` er pore apnar ID (tahole `/restart` apni chalate parben)
   - `ALLOWED_THREADS=` er pore group ID (tahole bot shudhu oi group e kotha bolbe)
3. Bot window bondho kore abar `start.bat` chalan.

---

## Customize
- **Bot er naam:** `.env` e `BOT_NAME=`
- **Jokes, truth, dare, welcome message, quiz:** `lib/data.js` e nijer moto add/edit korun.
- **Gali list, auto react keyword:** `lib/guard.js`
- **Group change er comment:** `bot.js` e `EVENT_LINES`
- **Shuebyte AI er personality:** `lib/ai.js` e `SYSTEM_PROMPT`. Notun slang ba dialogue ekhane add korle aro real lagbe.

## Problem hole
| Somossa | Shomadhan |
|---|---|
| `Login hoy nai` | Cookie purono. Step 4 abar kore notun `appstate.json` din. |
| AI bole "hapiye gechhe" | Free limit shesh, 1 minute por try korun. |
| AI kaj korche na | `.env` e key thik ache kina dekhun. Na hole `GEMINI_MODEL` bodle `gemini-3.6-flash` din. |
| `/kick` kaj kore na | Bot account ke group admin banan. |
| Account checkpoint/lock | Facebook e login kore verify korun. Bar bar hole bot kom chalan. |

Bot ke 24 ghonta chalate chaile PC on rakhte hobe. Pore free server e tola jabe.

---

## v4: AI Image, Conversation, Personality, Funny Generators

Shob command `/help` e category hishebe ache: `/help images`, `/help chat`, `/help modes`, `/help funny`. Kono command khujte `/search <shobdo>` (jemon `/search meme`).

### 🎨 AI Image & Media
| Command | Ki kore | Kibhabe |
|---|---|---|
| `/imagine <lekha>` | AI chhobi | Pollinations (Bangla/Banglish lekha age English e anubad hoy) |
| `/avatar <lekha>` | AI avatar | Pollinations |
| `/comic <topic>` | 4 panel comic + golpo | Gemini script + Pollinations chhobi |
| `/poster <topic>` | movie poster | Gemini title + Pollinations art + canvas lekha |
| `/logo <naam> [\| slogan]` | logo | Pollinations icon + canvas naam |
| `/meme [topic \| chat]` | random meme / AI meme | meme-api.com, memegen.link + Gemini |
| `/wanted @keu` | WANTED poster | user er pathano chhobi, na thakle group e dekha profile pic |
| `/sticker [lekha]` | transparent PNG sticker | canvas (chhobi te reply dile chhobi soho) |
| `/enhance` | sharp + color + 2x | canvas (AI redraw na) |
| `/describe` `/caption` `/roastpic` | chhobi bujhe uttor | Gemini vision (free tier e ache) |

Chhobir command: chhobi pathiye tar upor reply diye command likho, ba chhobi pathanor 3 minute er moddhe likho. Shudhu Messenger er CDN er chhobi nay, max `IMAGE_MAX_MB`.

**Limit:** Gemini free tier e chhobi banano nai, tai Pollinations. Key chara ek shathe 1 ta, 45 second por por; shob request ekta line e jay. `POLLINATIONS_KEY` dile beshi limit. Kono provider unlimited free na.

### 💬 AI Conversation
`/shakespeare`, `/genz` (lekha ba message e reply), `/rap @keu`, `/scene [topic]`, `/joke ai` (group er adda dhore), `/breaking` (`/news`), `/story` (topic na dile adda theke), `/meme chat`.
- Auto fun: group e 3 minute e 2+ jon mile hashle, serious kotha na cholle, `AUTOFUN_COOLDOWN_MIN` por por majhe majhe bot nije ekta comment kore. Bondho: `/set autofun off`.
- Context: AI reply te group er recent `CONTEXT_MESSAGES` ta message (shudhu memory te, restart e muche jay). Bondho: `/set context off`. Ek group er kotha onno group e jay na.

### 🎭 AI Personalities
`/mode list`, `/mode <naam>`, `/mode status`, `/mode reset`. Mode: savage, flirty, villain, genz, toxicex, philosopher, comedian, teacher, gangster, innocent, romantic, bengali. Protita group er alada, database e save thake. Admin ba Shueb bodlate pare. Family group e savage, flirty, toxicex, romantic, gangster bondho. Shob mode e proshner kajer uttor ar security rule thake.

### 🤪 Funny Generators
`/excuse` `/lie` `/pickup` `/rizz` `/fortune` `/prediction` `/fakechat` `/breaking` `/headline` `/story` `/drama` `/apology` `/proposal @keu` `/divorce @keu` `/complaint @keu` `/job` `/salary` `/resume` `/bio` `/roastquote`. Group er mode ar user er bhasha (বাংলা/English/Banglish) mene. Fake news/chat/prediction e "(100% fictional • just for fun)" lekha thake.

### Test
`node --env-file=.env tests/smoke.js` -> `tmp/smoke-result.txt`. Ashol Gemini/Pollinations call kore, Messenger e kichu pathay na, database e lekhe na.
