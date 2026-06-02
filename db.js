/* ============================================================
   db.js — Couche de données : Supabase si configuré, sinon localStorage
   ------------------------------------------------------------
   Toutes les fonctions sont ASYNC (renvoient des Promises) pour une
   interface unique, quel que soit le mode.

   Dépendances : storage.js (fingerprint, cookies, uuid, loadData/saveData),
                 supabase-config.js, et le client supabase-js (CDN) si activé.
   ============================================================ */

const LOCAL_ADMIN_PASSWORD = "neovibe2025"; // utilisé uniquement en mode local
const ADMIN_AUTHED_KEY = "neovibe_admin_authed";

/* Client Supabase (créé une seule fois) */
let _sbClient = null;
function sb() {
  if (!SUPABASE_ENABLED) return null;
  if (_sbClient) return _sbClient;
  if (!window.supabase || !window.supabase.createClient) {
    console.error("supabase-js non chargé (CDN). Vérifie la balise <script>.");
    return null;
  }
  _sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return _sbClient;
}

/* Normalise une ligne Supabase vers la forme interne (camelCase) */
function _rowToRecord(row) {
  return {
    id: row.id,
    pseudo: row.pseudo,
    timestamp: row.created_at,
    fingerprint: row.fingerprint,
    sessionId: row.session_id,
    networks: row.networks || [],
    answers: row.answers || {},
    generalAnswers: row.general_answers || [],
    demographics: row.demographics || {},
    email: row.email || null
  };
}

/* ============================================================
   ANTI-SPAM
   ============================================================ */
async function dbHasParticipated() {
  const cid = getCookie(COOKIE_NAME);
  const fp = getFingerprint();

  if (SUPABASE_ENABLED) {
    const client = sb();
    if (!client) return false;
    const { data, error } = await client.rpc("already_participated", { fp: fp, sid: cid });
    if (error) { console.warn("already_participated:", error.message); return false; }
    return Boolean(data);
  }

  // Mode local
  const data = loadData();
  return data.responses.some(r =>
    (cid && r.sessionId === cid) || r.fingerprint === fp);
}

/* ============================================================
   ENREGISTREMENT D'UNE RÉPONSE
   responseObj : { pseudo, networks, answers, generalAnswers, demographics, email }
   ============================================================ */
async function dbSaveResponse(responseObj) {
  markSessionStarted();
  const sessionId = getCookie(COOKIE_NAME);
  const fingerprint = getFingerprint();

  // Mémorise les questions posées (rotation) — toujours en local
  const askedIds = [];
  Object.values(responseObj.answers).forEach(arr => arr.forEach(a => askedIds.push(a.questionId)));
  responseObj.generalAnswers.forEach(a => askedIds.push(a.questionId));
  addAskedQuestions(askedIds);

  if (SUPABASE_ENABLED) {
    const client = sb();
    // id + date générés côté client : on n'utilise pas .select() car l'anonyme
    // n'a (volontairement) pas le droit de relire la ligne (pas de policy SELECT).
    const id = generateUUID();
    const nowIso = new Date().toISOString();
    const row = {
      id: id,
      created_at: nowIso,
      pseudo: responseObj.pseudo,
      fingerprint: fingerprint,
      session_id: sessionId,
      networks: responseObj.networks,
      answers: responseObj.answers,
      general_answers: responseObj.generalAnswers,
      demographics: responseObj.demographics,
      email: responseObj.email || null
    };
    const { error } = await client.from("responses").insert(row);
    if (error) {
      // 23505 = violation de contrainte unique (déjà participé depuis ce navigateur)
      if (error.code === "23505") { const e = new Error("already"); e.already = true; throw e; }
      throw error;
    }
    return {
      id: id, pseudo: responseObj.pseudo, timestamp: nowIso,
      fingerprint: fingerprint, sessionId: sessionId,
      networks: responseObj.networks, answers: responseObj.answers,
      generalAnswers: responseObj.generalAnswers,
      demographics: responseObj.demographics, email: responseObj.email || null
    };
  }

  // Mode local
  const data = loadData();
  const record = {
    id: generateUUID(),
    pseudo: responseObj.pseudo,
    timestamp: new Date().toISOString(),
    fingerprint: fingerprint,
    sessionId: sessionId,
    networks: responseObj.networks,
    answers: responseObj.answers,
    generalAnswers: responseObj.generalAnswers,
    demographics: responseObj.demographics,
    email: responseObj.email || null
  };
  data.responses.push(record);
  saveData(data);
  return record;
}

/* Met à jour l'email d'une réponse (page résultats).
   En mode Supabase, l'anon passe par une RPC dédiée qui ne remplit l'email
   que s'il est encore vide (pas d'écrasement, droits minimaux). */
async function dbUpdateEmail(responseId, email) {
  if (SUPABASE_ENABLED) {
    try {
      await sb().rpc("attach_email", { rid: responseId, mail: email });
    } catch (e) { /* non bloquant */ }
    return;
  }
  const data = loadData();
  const r = data.responses.find(x => x.id === responseId);
  if (r) { r.email = email; saveData(data); }
}

/* ============================================================
   ADMIN — authentification
   ============================================================ */
async function dbAdminSignIn(email, password) {
  if (SUPABASE_ENABLED) {
    const client = sb();
    const { error } = await client.auth.signInWithPassword({ email: email, password: password });
    return error ? { ok: false, error: error.message } : { ok: true };
  }
  // Mode local : simple mot de passe
  if (password === LOCAL_ADMIN_PASSWORD) {
    sessionStorage.setItem(ADMIN_AUTHED_KEY, "1");
    return { ok: true };
  }
  return { ok: false, error: "Mot de passe incorrect." };
}

async function dbAdminSignOut() {
  if (SUPABASE_ENABLED) { await sb().auth.signOut(); return; }
  sessionStorage.removeItem(ADMIN_AUTHED_KEY);
}

async function dbAdminIsAuthed() {
  if (SUPABASE_ENABLED) {
    const { data } = await sb().auth.getSession();
    return Boolean(data && data.session);
  }
  return sessionStorage.getItem(ADMIN_AUTHED_KEY) === "1";
}

/* ============================================================
   ADMIN — lecture / suppression
   ============================================================ */
async function dbFetchAll() {
  if (SUPABASE_ENABLED) {
    const client = sb();
    const { data, error } = await client
      .from("responses").select("*").order("created_at", { ascending: true });
    if (error) throw error;
    return (data || []).map(_rowToRecord);
  }
  return loadData().responses;
}

async function dbDelete(responseId) {
  if (SUPABASE_ENABLED) {
    const { error } = await sb().from("responses").delete().eq("id", responseId);
    if (error) throw error;
    return;
  }
  const data = loadData();
  data.responses = data.responses.filter(r => r.id !== responseId);
  saveData(data);
}

async function dbDeleteAll() {
  if (SUPABASE_ENABLED) {
    // supprime tout : filtre toujours vrai
    const { error } = await sb().from("responses").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    if (error) throw error;
    return;
  }
  saveData({ responses: [] });
}

/* Indique le mode courant (pour l'UI) */
function dbMode() { return SUPABASE_ENABLED ? "supabase" : "local"; }
