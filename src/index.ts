import { loadConfig } from "./config.js";
import { createBot } from "./bot.js";
import { createServer } from "./server.js";

const config = loadConfig();
const bot = createBot(config);
const app = createServer(config);
const server = app.listen(config.port, () => {
  console.log(`ZORVIA MUSIC server: ${config.appUrl}`);
});

bot.start({
  onStart: (info) => console.log(`Telegram bot ishga tushdi: @${info.username}`),
});

async function shutdown(signal: string) {
  console.log(`${signal}: xizmatlar to‘xtatilmoqda...`);
  await bot.stop();
  server.close(() => process.exit(0));
}

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));