/* ============================================================
   supabase-config.js — À REMPLIR avec tes identifiants Supabase
   ------------------------------------------------------------
   Où les trouver :
   Dashboard Supabase → Project Settings → API
     • Project URL              → SUPABASE_URL
     • Project API keys → anon  → SUPABASE_ANON_KEY  (clé "anon public",
                                   conçue pour être exposée côté navigateur)

   Tant que ces deux valeurs sont vides, le site fonctionne en mode local
   (localStorage) — pratique pour tester. Dès qu'elles sont renseignées,
   les réponses partent dans ta base Supabase, centralisées pour de vrai.
   ============================================================ */

const SUPABASE_URL = "https://vybswrpsbbaihnfexbjn.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_kj3xwkMm-1GL4yMEQFlZEw_PL1tGw9I"; // clé publishable (publique, OK)

const SUPABASE_ENABLED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
