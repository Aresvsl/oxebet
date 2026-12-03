import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_ENV: z.enum(["development", "staging", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  API_FOOTBALL_KEY: z.string().optional(),
  THE_ODDS_API_KEY: z.string().optional(),
  THE_ODDS_API_BASE_URL: z.string().url().default("https://api.the-odds-api.com/v4"),
  CRON_SECRET: z.string().optional(),
  PIX_PROVIDER_MODE: z.enum(["sandbox", "disabled"]).default("sandbox"),
  PIX_WEBHOOK_SECRET: z.string().optional(),
});

export function getServerEnv() {
  return serverEnvSchema.parse({
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    API_FOOTBALL_KEY: process.env.API_FOOTBALL_KEY,
    THE_ODDS_API_KEY: process.env.THE_ODDS_API_KEY,
    THE_ODDS_API_BASE_URL: process.env.THE_ODDS_API_BASE_URL,
    CRON_SECRET: process.env.CRON_SECRET,
    PIX_PROVIDER_MODE: process.env.PIX_PROVIDER_MODE,
    PIX_WEBHOOK_SECRET: process.env.PIX_WEBHOOK_SECRET,
  });
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
