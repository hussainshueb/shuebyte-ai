# 🤖 Shuebyte AI

**A Gemini-powered, Bengali Gen Z style chat bot for Facebook Messenger groups and inbox.**

Shuebyte AI joins your Messenger group chats and talks like a witty Bangladeshi Gen Z friend. It is friendly to people who are friendly, fires back with playful comebacks when insulted, and replies in the same language the user writes in: বাংলা (Bangla script), English, Banglish (romanised Bangla) or a mix. On top of AI chat it has a rank and coin economy, games, AI image generation, personality modes and group-management tools.

Built with Node.js, [ws3-fca](https://www.npmjs.com/package/ws3-fca) (unofficial Messenger API) and Google Gemini (free tier).

> ⚠️ **Disclaimer:** This is **not** an official Meta bot. It automates a normal Facebook account through an unofficial API, so **that account can get restricted or banned**. Never use your main account; create a separate account for the bot. Use at your own risk and respect Facebook's terms and other people's privacy.

---

## ✨ Features

- **AI chat (Gemini):** mention the bot, reply to its message, or use `/ai <text>`. Understands recent group context.
- **Multilingual:** auto-detects Bangla script, English and Banglish, with per-user and per-group overrides (`/language`).
- **Personality modes:** normal, savage, flirty, genz, teacher, innocent, romantic, bengali, omarg (`/mode`).
- **Gender-aware replies:** guesses from Bangladeshi names and Facebook data; users can correct it with `/gender`.
- **Inbox (DM) support:** anyone can message the bot privately once the owner approves them (saves API tokens).
- **Rank, XP and coins:** levels, daily rewards, leaderboard, betting/slots and a title shop.
- **AI images and media:** `/imagine`, `/avatar`, `/comic`, `/poster`, `/logo`, `/meme`, `/sticker`, image captioning and roasting.
- **Fun:** jokes, roasts, truth or dare, quizzes (incl. AI quizzes), love test, pickup lines and many funny generators.
- **Group tools:** welcome/leave messages, anti-spam, anti-abuse filter, AFK, tag all, bot ban, admin-only mode.
- **Family-safe mode:** family groups automatically block roasts, flirting and gambling.
- **Owner controls:** only the owner can approve new groups, approve DMs, set levels/coins or restart the bot.

---

## 📋 Commands

Type `/help` in a chat to see every command grouped by category, `/help all` for the full list, or `/search <word>` to find a command.

| Category | Examples |
|---|---|
| 💬 AI Conversation | `/ai`, `/shakespeare`, `/genz`, `/rap @user`, `/story`, `/summary` |
| 🎭 AI Personalities | `/mode list`, `/mode savage`, `/mode reset` |
| 🎨 AI Image & Media | `/imagine`, `/avatar`, `/comic`, `/poster`, `/logo`, `/meme`, `/sticker`, `/enhance`, `/caption` |
| 🤪 Funny Generators | `/excuse`, `/rizz`, `/fortune`, `/fakechat`, `/breaking`, `/drama`, `/resume` |
| 🎉 Fun | `/joke`, `/roast @user`, `/love @a @b`, `/pair`, `/truth`, `/dare`, `/quiz`, `/dice` |
| 🏆 Rank & Coin | `/rank`, `/top`, `/daily`, `/bal`, `/give @user 50`, `/bet 50`, `/slot 50` |
| 🛠️ Tools | `/weather <city>`, `/tr <text>`, `/anime <name>`, `/movie <genre>`, `/song <name>` |
| 👥 Group | `/tagall`, `/setwelcome`, `/setleave`, `/afk`, `/settings`, `/set <feature> on/off` |
| 👮 Admin & Owner | `/approve`, `/stop`, `/start`, `/ban @user`, `/kick @user`, `/dm on/off`, `/allowdm`, `/restart` |

Many commands also work by **replying** to a message instead of mentioning someone.

---

## 🚀 Setup

### Requirements
- Node.js **22 or newer**
- A separate Facebook account for the bot
- A free Google Gemini API key

### 1. Install
```bash
git clone https://github.com/hussainshueb/shuebyte-ai.git
cd shuebyte-ai
npm install
```

### 2. Configure
Copy the example settings file and fill it in:
```bash
cp .env.example .env
```
- `GEMINI_API_KEY`: get a free key at https://aistudio.google.com/apikey
- `OWNER_IDS`: your own Facebook user ID (run the bot once and type `/id` in a chat to find it)
- Optional: `ALLOWED_THREADS`, `FAMILY_THREADS`, image provider keys and rate limits (see comments in `.env.example`)

### 3. Log in the bot account (`appstate.json`)
1. Open a **separate Chrome profile** and log in to the bot's Facebook account.
2. Install the **Cookie-Editor** extension, open facebook.com and export cookies as **JSON**.
3. Save the exported text as `appstate.json` in the project folder.
4. Close the tab but **do not log out**, otherwise the cookies stop working.

> 🔒 `appstate.json` is the full key to the bot account. Never share it or commit it. It is already listed in `.gitignore`.

### 4. Run
```bash
npm start
```
When you see `✅ Shuebyte AI chalu!` the bot is online. Add the bot account to a group and, as the owner, type `/approve` there. The bot stays silent in groups that have not been approved.

The launcher restarts the bot automatically after a crash or `/restart`, and stops two copies from running at once.

---

## 📁 Project structure

```
bot.js          Login, message/event handling, core commands
launcher.js     Keeps the bot running and restarts it on crash
commands/       Command modules (fun, rank, shop, images, tools, admin...)
lib/            AI, language detection, gender, storage, image helpers, bot voice lines
assets/         Images used by the bot
bin/            yt-dlp binary used by the video download command
tests/          Smoke tests (use fake IDs, send nothing to Messenger)
```

Runtime data (users, groups, coins) is stored in `data/db.json`, which is created automatically and is not part of the repository.

## 🎨 Customising
- **Bot name and prefix:** `BOT_NAME` and `PREFIX` in `.env`
- **Personality and rules:** `SYSTEM_PROMPT` in `lib/ai.js`
- **Jokes, truth/dare, quizzes, welcome text:** `lib/data.js`
- **Abuse word list and auto-react keywords:** `lib/guard.js`
- **Event and welcome lines:** `lib/voice.js`

## 🧪 Tests
```bash
node --env-file=.env tests/smoke.js
```
Results are written to `tmp/smoke-result.txt`. The test calls Gemini/Pollinations for real but sends nothing to Messenger and does not touch the database.

## 🛠️ Troubleshooting

| Problem | Fix |
|---|---|
| `Login hoy nai` / `invalid appstate` | Cookies expired. Export a fresh `appstate.json` (step 3). |
| AI says it is out of breath / rate limited | Free Gemini limit reached. Wait a minute and try again. |
| AI not replying | Check `GEMINI_API_KEY`, or try another `GEMINI_MODEL`. |
| `/kick` does not work | Make the bot account a group admin. |
| Account checkpoint / lock | Log in on Facebook and verify. Reduce how much the bot is used. |
| Bot replies twice | Two copies are running (e.g. PC and hosting). Stop one. |

---

## 👤 Author

Made by **Hussain Muhammad Shueb** (Shueb), Computer Science student at University College Birmingham.

- Website: https://shuebdev.netlify.app
- GitHub: [@hussainshueb](https://github.com/hussainshueb)
