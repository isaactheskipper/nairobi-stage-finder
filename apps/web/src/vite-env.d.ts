/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Anonymous analytics ingestion Edge Function URL. */
  readonly VITE_ANALYTICS_INGEST_URL?: string;
  /** Public Supabase project URL (used by the private /admin dashboard). */
  readonly VITE_SUPABASE_URL?: string;
  /** Public Supabase anon/publishable key. Never the service-role key. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
