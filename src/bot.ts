import "dotenv/config";
import { Bot, InlineKeyboard } from "grammy";

const token = process.env.BOT_TOKEN;

if (!token) {
  throw new Error("BOT_TOKEN topilmadi. .env faylini tekshiring.");
}

const bot = new Bot(token);

const welcomeText = [
  "Assalomu alaykum! 🎵",
  "",
  "ZORVIA MUSIC — qo‘shiqlarni topish va sevimli musiqalaringizni saqlash uchun bot.",
  "",
  "Hozircha matn orqali qidiruv bo‘limini tayyorlayapmiz.",
  "Qo‘shiq nomi yoki ijrochi nomini yuborib ko‘ring."
].join("\n");

const mainKeyboard = new InlineKeyboard()
  .text("🔎 Qo‘shiq qidirish", "search")
  .row()
  .text("❤️ Sevimlilar", "favorites")
  .text("🕘 Tarix", "history")
  .row()
  .text("ℹ️ Yordam", "help");

bot.command("start", async (ctx) => {
  await ctx.reply(welcomeText, { reply_markup: mainKeyboard });
});

bot.command("help", async (ctx) => {
  await ctx.reply(
    "🎵 ZORVIA MUSIC yordam\n\n" +
      "/start — asosiy menyu\n" +
      "/help — yordam\n\n" +
      "Qo‘shiq nomi yoki ijrochi nomini yozib qidiruvni boshlashingiz mumkin. " +
      "Audio/video va xirgoyi orqali aniqlash keyingi bosqichlarda ulanadi."
  );
});

bot.callbackQuery("search", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply("🔎 Qo‘shiq nomi yoki ijrochi nomini yuboring.");
});

bot.callbackQuery("favorites", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply("❤️ Sevimli qo‘shiqlar Mini App kutubxonasida saqlanadi. Bu bo‘limni ma’lumotlar bazasi ulangach ishga tushiramiz.");
});

bot.callbackQuery("history", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply("🕘 Qidiruv tarixi ma’lumotlar bazasi ulangach shu yerda ko‘rinadi.");
});

bot.callbackQuery("help", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply("Qo‘shiq nomi yoki ijrochi nomini yuboring. Botning yangi imkoniyatlari bosqichma-bosqich qo‘shiladi.");
});

bot.on("message:text", async (ctx) => {
  const query = ctx.message.text.trim();
  if (!query || query.startsWith("/")) return;

  await ctx.reply(
    `🔎 “${query}” bo‘yicha qidiruv qabul qilindi.\n\nMusiqa katalogi API hali ulanmagan. Keyingi bosqichda haqiqiy qidiruv natijalarini ulaymiz.`
  );
});

bot.catch((error) => {
  console.error("Telegram bot xatosi:", error.error);
});

console.log("ZORVIA MUSIC ishga tushmoqda...");

bot.start({
  onStart: (botInfo) => {
    console.log(`Bot ishga tushdi: @${botInfo.username}`);
  }
});
