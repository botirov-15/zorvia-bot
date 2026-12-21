import "dotenv/config";
import { Bot, InlineKeyboard } from "grammy";

const token = process.env.BOT_TOKEN;

if (!token) {
  throw new Error(
    "BOT_TOKEN topilmadi. .env fayliga BotFather bergan tokenni kiriting."
  );
}

const bot = new Bot(token);

const welcomeText = [
  "Assalomu alaykum! 👋",
  "",
  "Men ZORVIA AI — sizning ta'lim bo'yicha AI yordamchingizman.",
  "",
  "Savollaringizga tushunarli javob berish, mavzularni o'rganish va bilimlaringizni rivojlantirishga yordam beraman.",
  "",
  "Hozircha botning boshlang'ich versiyasi ishlamoqda. AI chat funksiyasini keyingi bosqichda ulaymiz."
].join("\\n");

bot.command("start", async (ctx) => {
  const keyboard = new InlineKeyboard()
    .text("📚 Fanlar", "subjects")
    .text("ℹ️ Yordam", "help");

  await ctx.reply(welcomeText, { reply_markup: keyboard });
});

bot.command("help", async (ctx) => {
  await ctx.reply(
    "ZORVIA AI yordam markazi\\n\\n/start — botni boshlash\\n/help — yordam\\n\\nSavolingizni oddiy xabar sifatida yuborishingiz mumkin. AI javob berish funksiyasi keyingi bosqichda ulanadi."
  );
});

bot.callbackQuery("subjects", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply(
    "📚 O'rganish yo'nalishlari:\\n\\n• Matematika\\n• Fizika\\n• Tillar\\n• IT va dasturlash\\n• Kimyo va biologiya\\n• Tarix va geografiya\\n\\nBu bo'limlarni keyingi bosqichlarda to'liq ishga tushiramiz."
  );
});

bot.callbackQuery("help", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply("Yordam uchun /help buyrug'ini yuboring.");
});

bot.on("message:text", async (ctx) => {
  const text = ctx.message.text.trim();

  if (text.startsWith("/")) return;

  await ctx.reply(
    "Xabaringizni oldim! ✨\\n\\nHozircha AI javob berish tizimi ulanmagan. Uni keyingi bosqichda OpenAI API orqali ulaymiz."
  );
});

bot.catch((error) => {
  console.error("Telegram bot xatosi:", error.error);
});

console.log("ZORVIA AI bot ishga tushmoqda...");

bot.start({
  onStart: (botInfo) => {
    console.log(`Bot ishga tushdi: @${botInfo.username}`);
  }
});
