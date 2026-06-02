/* ============================================================
   storage.js — Gestion localStorage, anti-spam, structure données
   ============================================================ */

const STORAGE_KEY = "neovibe_survey_data";
const SESSION_KEY = "neovibe_session";        // pseudo + état en cours
const ASKED_KEY   = "neovibe_asked_questions"; // rotation des questions
const COOKIE_NAME = "neovibe_participated";

/* -------------------- UUID léger -------------------- */
function generateUUID() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/* -------------------- Hash léger (djb2) -------------------- */
function lightHash(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
    hash = hash & 0xffffffff;
  }
  return (hash >>> 0).toString(16);
}

/* -------------------- Fingerprint client -------------------- */
function getFingerprint() {
  const parts = [
    navigator.userAgent || "",
    navigator.language || "",
    (window.screen ? screen.width + "x" + screen.height : ""),
    (Intl.DateTimeFormat().resolvedOptions().timeZone || "")
  ];
  return lightHash(parts.join("|"));
}

/* -------------------- Cookies -------------------- */
function setCookie(name, value, days) {
  const d = new Date();
  d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = name + "=" + encodeURIComponent(value) +
    ";expires=" + d.toUTCString() + ";path=/;SameSite=Lax";
}
function getCookie(name) {
  const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}

/* -------------------- Données globales -------------------- */
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { responses: [] };
    const parsed = JSON.parse(raw);
    if (!parsed.responses) parsed.responses = [];
    return parsed;
  } catch (e) {
    return { responses: [] };
  }
}
function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/* -------------------- Anti-spam -------------------- */
/* La détection « déjà participé » et l'enregistrement vivent désormais
   dans db.js (dbHasParticipated / dbSaveResponse), pour fonctionner aussi
   bien en mode Supabase qu'en mode local. */

/* Pose le cookie de session (id unique, 7 jours) au début du sondage. */
function markSessionStarted() {
  if (!getCookie(COOKIE_NAME)) {
    setCookie(COOKIE_NAME, generateUUID(), 7);
  }
}

/* -------------------- Session (pseudo + état) -------------------- */
function setSession(obj) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(obj));
}
function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
  } catch (e) { return null; }
}
function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

/* -------------------- Rotation des questions -------------------- */
function getAskedQuestions() {
  try {
    return JSON.parse(localStorage.getItem(ASKED_KEY)) || [];
  } catch (e) { return []; }
}
function addAskedQuestions(ids) {
  const current = new Set(getAskedQuestions());
  ids.forEach(id => current.add(id));
  localStorage.setItem(ASKED_KEY, JSON.stringify([...current]));
}

/* -------------------- Validation pseudo -------------------- */
function isValidPseudo(pseudo) {
  return typeof pseudo === "string" && /^[a-zA-Z0-9]{3,20}$/.test(pseudo);
}

/* L'enregistrement, la mise à jour d'email et la suppression sont gérés
   par db.js (dbSaveResponse / dbUpdateEmail / dbDelete / dbDeleteAll). */
