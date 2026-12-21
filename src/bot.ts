import { Bot, InlineKeyboard, type Context } from "grammy";
import type { Config } from "./config.js";
import { searchTracks, identifyAudio, saveFavorite, saveSearch } from "./music.js";
import type { MusicTrack } from "./music.js";

function resultKeyboard(track: MusicTrack): InlineKeyboard {
  return new InlineKeyboard()
    .url("Apple Music’da tinglash", track.trackViewUrl)
    .row()
    .text("❤️ Sevimlilarga saqlash", `fav:${track.trackId}`);
}

export function createBot(config: Config): Bot {
  const bot = new Bot(config.botToken);
  const recentTracks = new Map<number, MusicTrack>();

  async function sendTracks(ctx: Context, tracks: MusicTrack[]): Promise<void> {
    if (!tracks.length) {
      await ctx.reply("Bu so‘rov bo‘yicha qo‘shiq topilmadi. Boshqa nom yoki ijrochi bilan urinib ko‘ring.");
      return;
    }

    for (const track of tracks.slice(0, 5)) {
      recentTracks.set(track.trackId, track);
      const caption = [
        `🎵 ${track.trackName}`,
        `👤 ${track.artistName}`,
        track.collectionName ? `💿 ${track.collectionName}` : "",
      ].filter(Boolean).join("\n");

      await ctx.reply(caption, {
        reply_markup: resultKeyboard(track),
        link_preview_options: { is_disabled: true },
      });
    }
  }

  bot.command("start", async (ctx) => {
    const keyboard = new InlineKeyboard()
      .text("🔎 Musiqa qidirish", "search")
      .text("❤️ Sevimlilar", "favorites")
      .row()
      .text("📚 Kutubxonam", "library")
      .text("❔ Yordam", "help");

    await ctx.reply(
      "🎧 ZORVIA MUSIC’ga xush kelibsiz!\n\n" +
      "Qo‘shiq nomi yoki ijrochi ismini yuboring. Audio yoki video yuborsangiz, qo‘shiqni aniqlashga harakat qilaman.\n\n" +
      "Sevimlilar va qidiruv tarixingiz Mini App kutubxonasida saqlanadi.",
      { reply_markup: keyboard }
    );
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(
      "🔎 Qidirish: qo‘shiq nomi yoki ijrochini yozing.\n" +
      "🎙 Aniqlash: qo‘shiq bor audio, voice yoki video yuboring.\n" +
      "❤️ Sevimli: natijadagi tugmani bosing.\n" +
      "📚 Kutubxona: Mini App orqali sevimlilar va tarixni ko‘ring."
    );
  });

  bot.callbackQuery("search", async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.reply("Qo‘shiq nomi yoki ijrochi ismini yozing 🔎");
  });

  bot.callbackQuery("favorites", async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.reply("❤️ Sevimlilaringizni ko‘rish uchun «Kutubxonam» tugmasidan Mini App’ni oching.");
  });

  bot.callbackQuery("library", async (ctx) => {
    await ctx.answerCallbackQuery();
    const keyboard = new InlineKeyboard().webApp("📚 Kutubxonani ochish", config.appUrl);
    await ctx.reply("ZORVIA MUSIC kutubxonasi:", { reply_markup: keyboard });
  });

  bot.callbackQuery("help", async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.reply("Yordam: /help\n\nQo‘shiq nomini yozing yoki audio/video yuboring.");
  });

  bot.callbackQuery(/^fav:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const trackId = Number(ctx.match[1]);
    const track = recentTracks.get(trackId);
    if (!track) {
      await ctx.reply("Bu natija eskirgan. Qo‘shiqni qaytadan qidirib, sevimlilarga saqlang.");
      return;
    }
    try {
      await saveFavorite(String(ctx.from.id), track);
      await ctx.reply("❤️ Sevimlilaringizga saqlandi!");
    } catch (error) {
      console.error("Favorite save error:", error);
      await ctx.reply("Saqlashda xatolik yuz berdi. Supabase sozlamalarini tekshiring.");
    }
  });

  bot.on(["message:audio", "message:voice", "message:video", "message:video_note"], async (ctx) => {
    if (!config.auddApiToken) {
      await ctx.reply("🎧 Audio orqali aniqlash hozircha sozlanmagan. Administrator AUDD_API_TOKEN qo‘shishi kerak. Hozircha qo‘shiq nomini yozib qidiring.");
      return;
    }

    const message = ctx.message;
    const media = ("audio" in message ? message.audio : undefined)
      ?? ("voice" in message ? message.voice : undefined)
      ?? ("video" in message ? message.video : undefined)
      ?? ("video_note" in message ? message.video_note : undefined);

    if (!media) return;
    if (media.file_size && media.file_size > 10 * 1024 * 1024) {
      await ctx.reply("Fayl hajmi 10 MB dan kichik bo‘lishi kerak.");
      return;
    }

    await ctx.reply("🎧 Audio tekshirilmoqda...");
    try {
      const file = await ctx.api.getFile(media.file_id);
      if (!file.file_path) throw new Error("Telegram file path not found");
      const fileUrl = `https://api.telegram.org/file/bot${config.botToken}/${file.file_path}`;
      const response = await fetch(fileUrl);
      if (!response.ok) throw new Error("Telegram file download failed");
      const bytes = Buffer.from(await response.arrayBuffer());
      const identified = await identifyAudio(config.auddApiToken, bytes, file.file_path.split("/").pop() || "audio.bin");
      if (!identified) {
        await ctx.reply("Afsus, qo‘shiqni aniqlay olmadim. Aniqroq audio yoki boshqa parchasini yuboring.");
        return;
      }
      await sendTracks(ctx, [identified]);
    } catch (error) {
      console.error("Audio identification error:", error);
      await ctx.reply("Audio aniqlashda xatolik yuz berdi. Keyinroq urinib ko‘ring yoki qo‘shiq nomini yozing.");
    }
  });

  bot.on("message:text", async (ctx) => {
    const query = ctx.message.text.trim();
    if (!query || query.startsWith("/")) return;
    if (query.length > 100) {
      await ctx.reply("Qidiruv matni 100 ta belgidan oshmasin.");
      return;
    }

    await ctx.reply("🔎 Qidirilmoqda...");
    try {
      await saveSearch(String(ctx.from.id), query);
      const tracks = await searchTracks(query);
      await sendTracks(ctx, tracks);
    } catch (error) {
      console.error("Search error:", error);
      await ctx.reply("Qidiruvda xatolik yuz berdi. Birozdan keyin urinib ko‘ring.");
    }
  });

  bot.catch((error) => {
    console.error("Bot update error:", error);
  });

  return bot;
}