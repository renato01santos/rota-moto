import "server-only";

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
    || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return null;
  return { url, key };
}

export function isSupabaseConfigured() {
  return getSupabaseConfig() !== null;
}

export function getProposalConfig() {
  const supabase = getSupabaseConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const rateLimitSecret = process.env.PROPOSAL_RATE_LIMIT_SECRET?.trim();
  if (!supabase || !serviceKey || !rateLimitSecret || rateLimitSecret.length < 32) return null;
  return { url: supabase.url, serviceKey, rateLimitSecret };
}

export function isProposalConfigured() {
  return getProposalConfig() !== null;
}
