import "dotenv/config";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} .env faylida kiritilmagan.`);
  return value;
}

export interface Config {
  botToken: string;
  appUrl: string;
  port: number;
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  auddApiToken?: string;
}

export function loadConfig(): Config {
  const appUrl = process.env.APP_URL?.trim() || "http://localhost:3000";
  const port = Number(process.env.PORT || 3000);

  return {
    botToken: required("BOT_TOKEN"),
    appUrl: appUrl.replace(/\/$/, ""),
    port: Number.isFinite(port) ? port : 3000,
    supabaseUrl: process.env.SUPABASE_URL?.trim() || "",
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "",
    auddApiToken: process.env.AUDD_API_TOKEN?.trim() || undefined,
  };
}