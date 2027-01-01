/** Stops the server at startup when settings are missing, instead of failing later. */
export function checkEnv(env: Record<string, unknown>) {
  const need = env.NODE_ENV === "production" ? ["DATABASE_URL", "CORS_ORIGINS"] : ["DATABASE_URL"];
  const missing = need.filter((key) => !env[key]);
  if (missing.length) throw new Error(`Missing settings: ${missing.join(", ")}. See apps/api/.env.example`);
  return env;
}
