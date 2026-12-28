const secret = Buffer.alloc(32, 7).toString("base64");

Object.assign(process.env, {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  SUPABASE_URL: "http://127.0.0.1:55321",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_unit",
  SUPABASE_SECRET_KEY: "sb_secret_unit",
  API_KEY_ENCRYPTION_KEY: secret,
  THROTTLE_HASH_SECRET: secret,
  GEMINI_MASTER_API_KEY: "unit-master-key",
  GEMINI_VALIDATION_MODEL: "gemini-3.5-flash-lite",
});
