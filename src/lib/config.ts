/**
 * Application feature flags controlled via Vite environment variables.
 *
 * Keep `VITE_SHOW_INTERNAL_DETAILS=false` (the default) for public SaaS / Beta
 * deployments so internal model versions, database/provider details, snapshot
 * hashes, and admin sync tools remain hidden. Set `VITE_SHOW_INTERNAL_DETAILS=true`
 * in `.env.local` during local development to reveal all engineering diagnostics.
 */
export const SHOW_INTERNAL_DETAILS =
  import.meta.env.VITE_SHOW_INTERNAL_DETAILS === "true";

export const APP_STAGE =
  (import.meta.env.VITE_APP_STAGE || "Beta").trim() || "Beta";

/**
 * Optional external URL (e.g. Tally / Typeform / Google Form) for league & feature requests.
 * Leave empty to use the built-in Postgres-backed request modal (`POST /api/v1/feedback`).
 */
export const EXTERNAL_FEEDBACK_URL = (
  import.meta.env.VITE_FEEDBACK_URL || ""
).trim();
