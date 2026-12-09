// Bot ke chalay, ar crash ba /restart hole abar chalu kore.
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const RESTART_CODE = 2;
const LOCK = path.join(__dirname, "bot.lock");
const BEAT_MS = 10_000; // protiti 10 second e lock file "ami beche achi" update kore
let recentRestarts = [];

// Eki shathe duita bot jate na chole (tahole group e duita kore reply ashto).
// Age shudhu PID dekhtam: window jor kore bondho korle lock theke jeto, ar Windows oi PID onno
// program ke dile bot ar chalu-i hoto na. Ekhon lock e shomoy-o thake: 30 second purono hole lock ta mora.
function alreadyRunning() {
  try {
    const raw = fs.readFileSync(LOCK, "utf8").trim();
    const [pidStr, atStr] = raw.split(":");
    const pid = Number(pidStr);
    if (!pid || pid === process.pid) return false;
    if (!atStr || Date.now() - Number(atStr) > 3 * BEAT_MS) return false; // purono/mora lock
    process.kill(pid, 0); // process ta beche ache kina check (kichu bondho kore na)
    return true;
  } catch {
    return false;
  }
}

if (alreadyRunning()) {
  console.log("⚠️ Shuebyte AI already onno ekta window e cholche!");
  console.log("Duita ekshathe chalale group e duita kore reply jabe. Ager ta bondho kore tarpor abar chalao.");
  console.log("(Hosting e cholle PC te chalanor dorkar nai, dui jaygay chalale double reply hobe.)");
  process.exit(0);
}
const beat = () => {
  try {
    fs.writeFileSync(LOCK, `${process.pid}:${Date.now()}`);
  } catch {}
};
beat();
setInterval(beat, BEAT_MS).unref();
process.on("exit", () => {
  try {
    if (Number(fs.readFileSync(LOCK, "utf8").split(":")[0]) === process.pid) fs.rmSync(LOCK);
  } catch {}
});

let child = null;
function start() {
  child = spawn(process.execPath, [path.join(__dirname, "bot.js")], {
    stdio: "inherit",
    env: process.env,
  });

  child.on("exit", (code, signal) => {
    child = null;
    if (code === 0) {
      console.log("Bot bondho holo.");
      process.exit(0);
    }

    const now = Date.now();
    recentRestarts = recentRestarts.filter((t) => now - t < 60_000);
    recentRestarts.push(now);
    if (recentRestarts.length > 5) {
      console.error("1 minute e 5 bar crash korlo, tai thamlam. Upore error ta dekho.");
      process.exit(1);
    }

    const why = code === RESTART_CODE ? "/restart command" : `crash (code ${code ?? signal})`;
    console.log(`Bot thamlo: ${why}. 3 second por abar chalu hocche...`);
    setTimeout(start, 3000);
  });
}

// Bondho korle bot ke-o bondho kori, jate database save hoy ar eka eka cholte na thake
function shutdown() {
  if (child) {
    child.once("exit", () => process.exit(0));
    child.kill("SIGINT");
    setTimeout(() => process.exit(0), 5000).unref();
  } else process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
start();
