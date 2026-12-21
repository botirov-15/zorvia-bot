import { getDb } from "./db.js";

export interface MusicTrack {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackViewUrl: string;
}

interface ITunesTrack {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackViewUrl?: string;
}

function normalizeTrack(item: ITunesTrack): MusicTrack | null {
  if (!item.trackId || !item.trackName || !item.artistName || !item.trackViewUrl) return null;
  return {
    trackId: item.trackId,
    trackName: item.trackName,
    artistName: item.artistName,
    collectionName: item.collectionName,
    artworkUrl100: item.artworkUrl100,
    previewUrl: item.previewUrl,
    trackViewUrl: item.trackViewUrl,
  };
}

export async function searchTracks(query: string, mode: "text" | "id" = "text"): Promise<MusicTrack[]> {
  const endpoint = mode === "id" ? "https://itunes.apple.com/lookup" : "https://itunes.apple.com/search";
  const url = new URL(endpoint);
  if (mode === "id") {
    url.searchParams.set("id", query);
  } else {
    url.searchParams.set("entity", "song");
    url.searchParams.set("limit", "8");
    url.searchParams.set("term", query);
    url.searchParams.set("country", "UZ");
  }

  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`Music search failed: ${response.status}`);

  const data = await response.json() as { results?: ITunesTrack[] };
  return (data.results || []).map(normalizeTrack).filter((track): track is MusicTrack => Boolean(track));
}

export async function saveFavorite(telegramUserId: string, track: MusicTrack): Promise<void> {
  const { error } = await getDb()
    .from("favorites")
    .upsert({
      telegram_user_id: telegramUserId,
      track_id: String(track.trackId),
      track,
    }, { onConflict: "telegram_user_id,track_id", ignoreDuplicates: true });

  if (error) throw error;
}

export async function removeFavorite(telegramUserId: string, trackId: string): Promise<void> {
  const { error } = await getDb()
    .from("favorites")
    .delete()
    .eq("telegram_user_id", telegramUserId)
    .eq("track_id", trackId);
  if (error) throw error;
}

export async function getFavorites(telegramUserId: string): Promise<MusicTrack[]> {
  const { data, error } = await getDb()
    .from("favorites")
    .select("track")
    .eq("telegram_user_id", telegramUserId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data || []).map((row) => row.track as MusicTrack);
}

export async function saveSearch(telegramUserId: string, query: string): Promise<void> {
  // Search still works before Supabase is configured; history becomes persistent after setup.
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;

  const { error } = await getDb().from("search_history").insert({
    telegram_user_id: telegramUserId,
    query,
  });
  if (error) throw error;
}

export async function getHistory(telegramUserId: string): Promise<Array<{ query: string; created_at: string }>> {
  const { data, error } = await getDb()
    .from("search_history")
    .select("query,created_at")
    .eq("telegram_user_id", telegramUserId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;
  return data || [];
}

export async function identifyAudio(apiToken: string, bytes: Buffer, filename: string): Promise<MusicTrack | null> {
  const form = new FormData();
  form.append("api_token", apiToken);
  form.append("return", "apple_music");
  form.append("file", new Blob([new Uint8Array(bytes)]), filename);

  const response = await fetch("https://api.audd.io/", {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) throw new Error(`Audio recognition failed: ${response.status}`);
  const data = await response.json() as {
    status?: string;
    result?: {
      title?: string;
      artist?: string;
      song_link?: string;
      apple_music?: { url?: string; artwork?: { url?: string } };
    } | null;
  };

  const result = data.result;
  if (data.status !== "success" || !result?.title || !result.artist) return null;

  const trackUrl = result.apple_music?.url || result.song_link;
  if (!trackUrl) return null;

  return {
    trackId: Math.abs(hashCode(`${result.artist}-${result.title}`)),
    trackName: result.title,
    artistName: result.artist,
    artworkUrl100: result.apple_music?.artwork?.url,
    trackViewUrl: trackUrl,
  };
}

function hashCode(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return hash || 1;
}