/* ============================================================
   admin.js — Interface admin (protégée par mot de passe, MVP)
   ============================================================ */

const PAGE_SIZE = 20;

let AdminState = {
  page: 1,
  filterNetwork: "",
  filterAge: "",
  filterScore: "" // "low" <3 / "mid" 3-4 / "high" >=4
};

/* Cache des réponses chargées depuis la base (ou le localStorage) */
let DB_RESPONSES = [];

/* -------------------- Connexion -------------------- */
(function initLogin() {
  const btn = document.getElementById("login-btn");
  const emailEl = document.getElementById("admin-email");
  const pass = document.getElementById("admin-pass");
  const err = document.getElementById("login-error");
  const supa = (typeof dbMode === "function" && dbMode() === "supabase");

  // En mode Supabase : email + mot de passe ; en mode local : mot de passe seul
  document.getElementById("admin-email-field").hidden = !supa;
  document.getElementById("admin-mode").textContent = supa
    ? "Connexion sécurisée (Supabase Auth)."
    : "Mode local (localStorage) — données de ce navigateur uniquement.";

  async function tryLogin() {
    err.hidden = true;
    btn.disabled = true;
    const res = await dbAdminSignIn(emailEl ? emailEl.value.trim() : "", pass.value);
    btn.disabled = false;
    if (res.ok) {
      await showDashboard();
    } else {
      err.textContent = res.error || "Connexion impossible.";
      err.hidden = false;
    }
  }
  btn.addEventListener("click", tryLogin);
  pass.addEventListener("keydown", e => { if (e.key === "Enter") tryLogin(); });
  if (emailEl) emailEl.addEventListener("keydown", e => { if (e.key === "Enter") tryLogin(); });

  // Reprise de session (Supabase garde l'admin connecté)
  (async function () {
    try { if (await dbAdminIsAuthed()) await showDashboard(); } catch (e) {}
  })();
})();

async function showDashboard() {
  document.getElementById("login-screen").hidden = true;
  document.getElementById("dashboard").hidden = false;
  bindDashboardActions();
  await refreshAndRender();
}

/* Recharge les réponses depuis la base puis redessine */
async function refreshAndRender() {
  const main = document.getElementById("admin-main");
  main.innerHTML = '<div class="card"><p class="discreet">Chargement des réponses…</p></div>';
  try {
    DB_RESPONSES = await dbFetchAll();
  } catch (e) {
    main.innerHTML = '<div class="card"><h2 class="card-title">Erreur de chargement</h2>' +
      '<p class="discreet">' + escapeHtml(e.message || String(e)) + '</p></div>';
    return;
  }
  renderDashboard();
}

function bindDashboardActions() {
  document.getElementById("logout-btn").addEventListener("click", async () => {
    await dbAdminSignOut();
    document.getElementById("dashboard").hidden = true;
    document.getElementById("login-screen").hidden = false;
    document.getElementById("admin-pass").value = "";
  });
  document.getElementById("export-json").addEventListener("click", exportJSON);
  document.getElementById("export-csv").addEventListener("click", exportCSV);
  document.getElementById("export-analysis").addEventListener("click", exportAnalysis);
  document.getElementById("clear-all").addEventListener("click", async () => {
    if (!DB_RESPONSES.length) return;
    if (confirm("Supprimer TOUTES les réponses (" + DB_RESPONSES.length + ") ? Action irréversible.") &&
        confirm("Confirme une dernière fois : tout effacer ?")) {
      try { await dbDeleteAll(); } catch (e) { alert("Suppression impossible : " + (e.message || e)); return; }
      AdminState.page = 1;
      await refreshAndRender();
    }
  });
}

/* ============================================================
   Calculs
   ============================================================ */
function recordDimScores(record) {
  const sums = {}, counts = {};
  const consume = e => {
    if (e.type !== "curseur") return;
    sums[e.dimension] = (sums[e.dimension] || 0) + Number(e.value);
    counts[e.dimension] = (counts[e.dimension] || 0) + 1;
  };
  Object.values(record.answers).forEach(a => a.forEach(consume));
  record.generalAnswers.forEach(consume);
  const res = {};
  for (let d = 1; d <= 6; d++) res[d] = counts[d] ? sums[d] / counts[d] : null;
  return res;
}

function recordAvgScore(record) {
  let sum = 0, n = 0;
  const consume = e => { if (e.type === "curseur") { sum += Number(e.value); n++; } };
  Object.values(record.answers).forEach(a => a.forEach(consume));
  record.generalAnswers.forEach(consume);
  return n ? sum / n : null;
}

function recordNetDimScore(record, net, dim) {
  const arr = (record.answers[net] || []).filter(a => a.type === "curseur" && a.dimension === dim);
  if (!arr.length) return null;
  return arr.reduce((s, a) => s + Number(a.value), 0) / arr.length;
}

/* ============================================================
   Rendu du tableau de bord
   ============================================================ */
function renderDashboard() {
  const main = document.getElementById("admin-main");
  const responses = DB_RESPONSES;

  if (!responses.length) {
    main.innerHTML = '<div class="card"><h2 class="card-title">Aucune réponse collectée pour l\'instant.</h2></div>';
    return;
  }

  let html = "";
  html += renderKPIs(responses);
  html += renderNeoVibeIndicator(responses);
  html += '<div class="admin-grid">';
  html += renderNetworkChart(responses);
  html += renderDimensionRadar(responses);
  html += '</div>';
  html += renderCrossTable(responses);
  html += '<div class="admin-grid">';
  html += renderDemographics(responses);
  html += renderWordList(responses);
  html += '</div>';
  html += renderQuestionAnalysis(responses);
  html += renderResponsesTable(responses);

  main.innerHTML = html;
  bindTableEvents(responses);
}

/* ---------- KPIs ---------- */
function renderKPIs(responses) {
  const dates = responses.map(r => new Date(r.timestamp)).sort((a, b) => a - b);
  const first = dates[0], last = dates[dates.length - 1];
  return '<div class="kpi-row">' +
    kpi("Réponses collectées", responses.length) +
    kpi("Première réponse", fmtDate(first)) +
    kpi("Dernière réponse", fmtDate(last)) +
    '</div>';
}
function kpi(label, val) {
  return '<div class="kpi-card"><div class="kpi-val">' + escapeHtml(String(val)) +
    '</div><div class="kpi-label">' + escapeHtml(label) + '</div></div>';
}

/* ---------- Indicateur NeoVibe ---------- */
function renderNeoVibeIndicator(responses) {
  let malEtre = 0, isolement = 0, benef = 0, withData = 0;
  responses.forEach(r => {
    const d = recordDimScores(r);
    const hasData = d[3] != null || d[4] != null;
    if (hasData) withData++;
    const mal = d[3] != null && d[3] < 3;
    const iso = d[4] != null && d[4] < 3;
    if (mal) malEtre++;
    if (iso) isolement++;
    if (mal || iso) benef++;
  });
  const base = withData || responses.length;
  const pct = Math.round((benef / base) * 100);
  return '<div class="card highlight-card neovibe-indicator">' +
    '<p class="hl-kicker">Indicateur NeoVibe</p>' +
    '<h2 class="hl-title">' + pct + '% des répondants pourraient bénéficier de NeoVibe</h2>' +
    '<div class="indicator-sub">' +
    '<span>Mal-être post-session (dim 3 &lt; 3) : <strong>' + malEtre + '</strong></span>' +
    '<span>Sentiment d\'isolement (dim 4 &lt; 3) : <strong>' + isolement + '</strong></span>' +
    '</div></div>';
}

/* ---------- Réseaux les plus utilisés ---------- */
function renderNetworkChart(responses) {
  const counts = {};
  responses.forEach(r => r.networks.forEach(n => counts[n] = (counts[n] || 0) + 1));
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...entries.map(e => e[1]), 1);
  let bars = "";
  entries.forEach(([net, c]) => {
    bars += '<div class="bar-row">' +
      '<div class="bar-label">' + escapeHtml(networkLabel(net)) + '</div>' +
      '<div class="bar-track"><div class="bar-fill" style="width:' + (c / max * 100) +
      '%;background:' + networkColor(net) + '"></div></div>' +
      '<div class="bar-val">' + c + '</div></div>';
  });
  return '<div class="card"><h2 class="card-title">Réseaux les plus utilisés</h2>' + bars + '</div>';
}

/* ---------- Radar dimensions (global) ---------- */
function renderDimensionRadar(responses) {
  const sums = {}, counts = {};
  responses.forEach(r => {
    const d = recordDimScores(r);
    for (let k = 1; k <= 6; k++) if (d[k] != null) { sums[k] = (sums[k] || 0) + d[k]; counts[k] = (counts[k] || 0) + 1; }
  });
  const avg = {};
  for (let k = 1; k <= 6; k++) avg[k] = counts[k] ? sums[k] / counts[k] : null;
  let legend = '<div class="dim-legend">';
  for (let k = 1; k <= 6; k++)
    legend += '<div class="dim-legend-item"><span>' + DIMENSIONS[k].label + '</span><strong>' +
      (avg[k] == null ? "—" : avg[k].toFixed(2)) + '</strong></div>';
  legend += '</div>';
  return '<div class="card"><h2 class="card-title">Score moyen par dimension</h2>' +
    radarSVG(avg) + legend + '</div>';
}

/* ---------- Tableau croisé réseau × dimension ---------- */
function renderCrossTable(responses) {
  let html = '<div class="card"><h2 class="card-title">Score moyen par réseau × dimension</h2>';
  html += '<div class="table-scroll"><table class="data-table"><thead><tr><th>Réseau</th>';
  for (let d = 1; d <= 6; d++) html += '<th>' + DIMENSIONS[d].label + '</th>';
  html += '</tr></thead><tbody>';

  NETWORKS.forEach(n => {
    const usedBy = responses.filter(r => r.networks.includes(n.id));
    if (!usedBy.length) return;
    html += '<tr><td><span class="net-dot sm" style="background:' + n.color + '"></span>' +
      escapeHtml(n.label) + '</td>';
    for (let d = 1; d <= 6; d++) {
      const vals = usedBy.map(r => recordNetDimScore(r, n.id, d)).filter(v => v != null);
      const avg = vals.length ? (vals.reduce((s, v) => s + v, 0) / vals.length) : null;
      html += '<td>' + (avg == null ? "—" : scoreCell(avg)) + '</td>';
    }
    html += '</tr>';
  });
  html += '</tbody></table></div></div>';
  return html;
}
function scoreCell(v) {
  const cls = v < 3 ? "sc-low" : (v < 4 ? "sc-mid" : "sc-high");
  return '<span class="score-pill ' + cls + '">' + v.toFixed(1) + '</span>';
}

/* ---------- Démographie ---------- */
function renderDemographics(responses) {
  const dist = (key) => {
    const c = {};
    responses.forEach(r => {
      const v = r.demographics && r.demographics[key];
      if (v) c[v] = (c[v] || 0) + 1;
    });
    return c;
  };
  const block = (title, counts) => {
    const max = Math.max(...Object.values(counts), 1);
    let bars = "";
    Object.entries(counts).forEach(([k, v]) => {
      bars += '<div class="bar-row"><div class="bar-label sm">' + escapeHtml(k) + '</div>' +
        '<div class="bar-track"><div class="bar-fill grad" style="width:' + (v / max * 100) + '%"></div></div>' +
        '<div class="bar-val">' + v + '</div></div>';
    });
    return '<h3 class="sub-title">' + title + '</h3>' + bars;
  };
  return '<div class="card"><h2 class="card-title">Répartition démographique</h2>' +
    block("Tranche d'âge", dist("ageRange")) +
    block("Genre", dist("gender")) +
    block("Temps d'écran", dist("screenTime")) +
    '</div>';
}

/* ---------- Réponses libres fréquentes ---------- */
const STOPWORDS = new Set(("le la les un une des de du au aux et ou à a en que qui quoi pas plus " +
  "pour avec sans dans sur sous mais donc car ne se sa son ses ma mon mes ta ton tes ce cet cette " +
  "est sont être avoir je tu il elle on nous vous ils elles me te y d l c s n j qu si tout tous " +
  "fait faire trop très bien plus moins comme aussi cela ça leur leurs vraiment").split(/\s+/));

function renderWordList(responses) {
  const freq = {};
  responses.forEach(r => {
    const texts = [];
    Object.values(r.answers).forEach(a => a.forEach(x => { if (x.type === "libre" && x.value) texts.push(x.value); }));
    r.generalAnswers.forEach(x => { if (x.type === "libre" && x.value) texts.push(x.value); });
    texts.forEach(t => {
      t.toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/).forEach(w => {
        if (w.length > 3 && !STOPWORDS.has(w)) freq[w] = (freq[w] || 0) + 1;
      });
    });
  });
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 40);
  if (!top.length)
    return '<div class="card"><h2 class="card-title">Mots-clés des réponses libres</h2><p class="discreet">Aucune réponse libre pour l\'instant.</p></div>';
  const max = top[0][1];
  let cloud = '<div class="wordcloud">';
  top.forEach(([w, c]) => {
    const size = 0.85 + (c / max) * 1.6;
    const op = 0.5 + (c / max) * 0.5;
    cloud += '<span class="cloud-word" style="font-size:' + size.toFixed(2) + 'rem;opacity:' +
      op.toFixed(2) + '" title="' + c + '">' + escapeHtml(w) + '</span>';
  });
  cloud += '</div>';
  return '<div class="card"><h2 class="card-title">Mots-clés des réponses libres</h2>' + cloud + '</div>';
}

/* ============================================================
   ANALYSE PAR QUESTION (vue d'ensemble agrégée)
   ============================================================ */

/* Liste ordonnée de toutes les questions de la banque (réseaux + général) */
function allQuestionsOrdered() {
  const list = [];
  NETWORKS.forEach(n => (QUESTIONS[n.id] || []).forEach(q => list.push({ q, scope: n.id })));
  GENERAL_POOL.forEach(q => list.push({ q, scope: "general" }));
  return list;
}

/* Regroupe toutes les valeurs répondues par questionId */
function collectAnswersByQuestion(responses) {
  const map = {}; // questionId -> [valeurs]
  const push = a => { (map[a.questionId] = map[a.questionId] || []).push(a.value); };
  responses.forEach(r => {
    Object.values(r.answers).forEach(arr => arr.forEach(push));
    r.generalAnswers.forEach(push);
  });
  return map;
}

/* Libellé lisible du type de question */
function typeLabel(q) {
  if (q.type === "curseur") return "score (1–5)";
  if (q.type === "choix") return q.multi ? "QCM" : "QCU";
  return "texte libre";
}

function mean(nums) { return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null; }
function median(nums) {
  if (!nums.length) return null;
  const s = nums.slice().sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/* Dépouille une question à choix : compte par option + collecte les « Autre » libres */
function tallyChoix(q, values) {
  const counts = {};
  (q.options || []).forEach(o => counts[o] = 0);
  const others = [];
  values.forEach(v => {
    const arr = Array.isArray(v) ? v : [v];
    arr.forEach(x => {
      if (Object.prototype.hasOwnProperty.call(counts, x)) counts[x]++;
      else if (x != null && x !== "") others.push(x); // « Autre : … »
    });
  });
  return { counts, others };
}

/* Distribution 1..5 pour un curseur */
function curseurDistribution(values) {
  const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  values.forEach(v => { const n = Number(v); if (dist[n] != null) dist[n]++; });
  return dist;
}

/* ---------- Rendu écran ---------- */
function renderQuestionAnalysis(responses) {
  const byQ = collectAnswersByQuestion(responses);
  const ordered = allQuestionsOrdered();

  let html = '<div class="card"><div class="analysis-head">' +
    '<h2 class="card-title" style="margin:0">Analyse détaillée par question</h2>' +
    '<span class="discreet" style="margin:0">Agrégé sur toutes les réponses</span></div>';

  let currentScope = null;
  let any = false;

  ordered.forEach(({ q, scope }) => {
    const values = byQ[q.id];
    if (!values || !values.length) return; // pas de réponse → on saute
    any = true;

    if (scope !== currentScope) {
      currentScope = scope;
      const label = scope === "general" ? "Questions générales" : networkLabel(scope);
      html += '<h3 class="sub-title analysis-group">' +
        (scope === "general" ? "" : '<span class="net-dot sm" style="background:' + networkColor(scope) + '"></span>') +
        escapeHtml(label) + '</h3>';
    }

    html += '<div class="qa-block">';
    html += '<div class="qa-q">' + escapeHtml(q.text) +
      ' <span class="qa-meta">[' + DIMENSIONS[q.dim].label + ' · ' + typeLabel(q) + ' · ' +
      values.length + ' rép.]</span></div>';

    if (q.type === "curseur") {
      const nums = values.map(Number).filter(v => !isNaN(v));
      const dist = curseurDistribution(nums);
      const maxD = Math.max(...Object.values(dist), 1);
      html += '<div class="qa-stats">' +
        '<span>Moyenne <strong>' + (mean(nums) || 0).toFixed(2) + '</strong></span>' +
        '<span>Médiane <strong>' + (median(nums) || 0) + '</strong></span>' +
        '<span>Réponses <strong>' + nums.length + '</strong></span></div>';
      html += '<div class="qa-dist">';
      for (let i = 1; i <= 5; i++) {
        html += '<div class="bar-row"><div class="bar-label sm">' + i + '</div>' +
          '<div class="bar-track"><div class="bar-fill grad" style="width:' + (dist[i] / maxD * 100) + '%"></div></div>' +
          '<div class="bar-val">' + dist[i] + '</div></div>';
      }
      html += '</div>';
    } else if (q.type === "choix") {
      const { counts, others } = tallyChoix(q, values);
      const maxC = Math.max(...Object.values(counts), 1);
      html += '<div class="qa-options">';
      Object.entries(counts).forEach(([opt, c]) => {
        html += '<div class="bar-row"><div class="bar-label opt">' + escapeHtml(opt) + '</div>' +
          '<div class="bar-track"><div class="bar-fill grad" style="width:' + (c / maxC * 100) + '%"></div></div>' +
          '<div class="bar-val">' + c + '</div></div>';
      });
      html += '</div>';
      if (others.length) {
        html += '<div class="qa-free"><div class="qa-free-title">Réponses « Autre » (' + others.length + ')</div><ul>';
        others.forEach(t => html += '<li>' + escapeHtml(t) + '</li>');
        html += '</ul></div>';
      }
    } else if (q.type === "libre") {
      const texts = values.filter(v => v != null && String(v).trim() !== "");
      html += '<div class="qa-free"><div class="qa-free-title">' + texts.length + ' réponse(s)</div>';
      if (texts.length) { html += '<ul>'; texts.forEach(t => html += '<li>' + escapeHtml(t) + '</li>'); html += '</ul>'; }
      else html += '<p class="discreet">Aucune réponse écrite.</p>';
      html += '</div>';
    }

    html += '</div>';
  });

  if (!any) html += '<p class="discreet">Aucune donnée à analyser.</p>';
  html += '</div>';
  return html;
}

/* ---------- Export de l'analyse (Markdown lisible) ---------- */
function buildAnalysisReport(responses) {
  const byQ = collectAnswersByQuestion(responses);
  const ordered = allQuestionsOrdered();
  const L = [];
  L.push("# Analyse NeoVibe — The Social Reset");
  L.push("");
  L.push("- Réponses totales : " + responses.length);
  L.push("- Généré le : " + new Date().toLocaleString("fr-FR"));
  L.push("");

  let currentScope = null;
  ordered.forEach(({ q, scope }) => {
    const values = byQ[q.id];
    if (!values || !values.length) return;
    if (scope !== currentScope) {
      currentScope = scope;
      L.push("");
      L.push("## " + (scope === "general" ? "Questions générales" : networkLabel(scope)));
    }
    L.push("");
    L.push("### " + q.text);
    L.push("_Dimension : " + DIMENSIONS[q.dim].label + " · Type : " + typeLabel(q) + " · " + values.length + " réponses_");

    if (q.type === "curseur") {
      const nums = values.map(Number).filter(v => !isNaN(v));
      const dist = curseurDistribution(nums);
      L.push("- Moyenne : " + (mean(nums) || 0).toFixed(2));
      L.push("- Médiane : " + (median(nums) || 0));
      L.push("- Distribution : " + [1, 2, 3, 4, 5].map(i => i + "→" + dist[i]).join("  "));
    } else if (q.type === "choix") {
      const { counts, others } = tallyChoix(q, values);
      Object.entries(counts).forEach(([opt, c]) => L.push("- " + opt + " : " + c));
      if (others.length) {
        L.push("- Réponses « Autre » :");
        others.forEach(t => L.push("  - " + t));
      }
    } else if (q.type === "libre") {
      const texts = values.filter(v => v != null && String(v).trim() !== "");
      if (!texts.length) L.push("- (aucune réponse écrite)");
      else texts.forEach(t => L.push("- " + String(t).replace(/\r?\n/g, " ")));
    }
  });

  return L.join("\n");
}

function exportAnalysis() {
  download("neovibe_analyse.md", buildAnalysisReport(DB_RESPONSES), "text/markdown;charset=utf-8");
}

/* ============================================================
   Liste des réponses (paginée + filtres + détail)
   ============================================================ */
function getFiltered(responses) {
  return responses.filter(r => {
    if (AdminState.filterNetwork && !r.networks.includes(AdminState.filterNetwork)) return false;
    if (AdminState.filterAge && (!r.demographics || r.demographics.ageRange !== AdminState.filterAge)) return false;
    if (AdminState.filterScore) {
      const s = recordAvgScore(r);
      if (s == null) return false;
      if (AdminState.filterScore === "low" && !(s < 3)) return false;
      if (AdminState.filterScore === "mid" && !(s >= 3 && s < 4)) return false;
      if (AdminState.filterScore === "high" && !(s >= 4)) return false;
    }
    return true;
  });
}

function renderResponsesTable(responses) {
  const filtered = getFiltered(responses);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (AdminState.page > totalPages) AdminState.page = totalPages;
  const start = (AdminState.page - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  // Options de filtre réseau
  let netOpts = '<option value="">Tous les réseaux</option>';
  NETWORKS.forEach(n => netOpts += '<option value="' + n.id + '"' +
    (AdminState.filterNetwork === n.id ? " selected" : "") + '>' + escapeHtml(n.label) + '</option>');
  const ages = ["-18 ans", "18-24 ans", "25-34 ans", "35-44 ans", "45 ans et +"];
  let ageOpts = '<option value="">Tous âges</option>';
  ages.forEach(a => ageOpts += '<option value="' + a + '"' +
    (AdminState.filterAge === a ? " selected" : "") + '>' + a + '</option>');
  let scoreOpts = '<option value="">Tous scores</option>' +
    '<option value="low"' + (AdminState.filterScore === "low" ? " selected" : "") + '>Bas (&lt; 3)</option>' +
    '<option value="mid"' + (AdminState.filterScore === "mid" ? " selected" : "") + '>Moyen (3–4)</option>' +
    '<option value="high"' + (AdminState.filterScore === "high" ? " selected" : "") + '>Haut (≥ 4)</option>';

  let html = '<div class="card"><h2 class="card-title">Liste des réponses (' + filtered.length + ')</h2>';
  html += '<div class="filters">' +
    '<select id="f-net" class="select">' + netOpts + '</select>' +
    '<select id="f-age" class="select">' + ageOpts + '</select>' +
    '<select id="f-score" class="select">' + scoreOpts + '</select>' +
    '</div>';

  html += '<div class="table-scroll"><table class="data-table responses"><thead><tr>' +
    '<th>Pseudo</th><th>Date</th><th>Réseaux</th><th>Score moyen</th><th></th></tr></thead><tbody>';
  pageItems.forEach(r => {
    const s = recordAvgScore(r);
    html += '<tr class="row-click" data-id="' + r.id + '">' +
      '<td>' + escapeHtml(r.pseudo) + '</td>' +
      '<td>' + fmtDate(new Date(r.timestamp)) + '</td>' +
      '<td>' + r.networks.map(n => escapeHtml(networkLabel(n))).join(", ") + '</td>' +
      '<td>' + (s == null ? "—" : scoreCell(s)) + '</td>' +
      '<td><button class="del-btn" data-id="' + r.id + '" title="Supprimer ce sondage">✕</button></td></tr>';
  });
  html += '</tbody></table></div>';

  html += '<div class="pagination">' +
    '<button class="btn btn-ghost btn-sm" id="page-prev"' + (AdminState.page <= 1 ? " disabled" : "") + '>← Préc.</button>' +
    '<span class="page-info">Page ' + AdminState.page + ' / ' + totalPages + '</span>' +
    '<button class="btn btn-ghost btn-sm" id="page-next"' + (AdminState.page >= totalPages ? " disabled" : "") + '>Suiv. →</button>' +
    '</div></div>';
  html += '<div id="detail-modal"></div>';
  return html;
}

function bindTableEvents(responses) {
  const fNet = document.getElementById("f-net");
  const fAge = document.getElementById("f-age");
  const fScore = document.getElementById("f-score");
  if (fNet) fNet.addEventListener("change", () => { AdminState.filterNetwork = fNet.value; AdminState.page = 1; renderDashboard(); });
  if (fAge) fAge.addEventListener("change", () => { AdminState.filterAge = fAge.value; AdminState.page = 1; renderDashboard(); });
  if (fScore) fScore.addEventListener("change", () => { AdminState.filterScore = fScore.value; AdminState.page = 1; renderDashboard(); });

  const prev = document.getElementById("page-prev");
  const next = document.getElementById("page-next");
  if (prev) prev.addEventListener("click", () => { AdminState.page--; renderDashboard(); });
  if (next) next.addEventListener("click", () => { AdminState.page++; renderDashboard(); });

  document.querySelectorAll(".row-click").forEach(row => {
    row.addEventListener("click", () => showDetail(row.dataset.id, responses));
  });
  document.querySelectorAll(".del-btn").forEach(btn => {
    btn.addEventListener("click", async e => {
      e.stopPropagation(); // ne pas ouvrir le détail
      const r = responses.find(x => x.id === btn.dataset.id);
      const who = r ? r.pseudo : "ce sondage";
      if (confirm("Supprimer le sondage de « " + who + " » ? Action irréversible.")) {
        try { await dbDelete(btn.dataset.id); } catch (err) { alert("Suppression impossible : " + (err.message || err)); return; }
        await refreshAndRender();
      }
    });
  });
}

function showDetail(id, responses) {
  const r = responses.find(x => x.id === id);
  if (!r) return;
  const modal = document.getElementById("detail-modal");

  let body = '<div class="detail-meta">' +
    '<div><strong>Pseudo :</strong> ' + escapeHtml(r.pseudo) + '</div>' +
    '<div><strong>Date :</strong> ' + fmtDate(new Date(r.timestamp)) + '</div>' +
    '<div><strong>Fingerprint :</strong> <code>' + escapeHtml(r.fingerprint) + '</code></div>' +
    '<div><strong>Email :</strong> ' + (r.email ? escapeHtml(r.email) : "—") + '</div>' +
    '<div><strong>Âge :</strong> ' + escapeHtml(r.demographics.ageRange || "—") + '</div>' +
    '<div><strong>Genre :</strong> ' + escapeHtml(r.demographics.gender || "—") + '</div>' +
    '<div><strong>Temps d\'écran :</strong> ' + escapeHtml(r.demographics.screenTime || "—") + '</div>' +
    '</div>';

  const renderAns = (arr) => arr.map(a => {
    const q = getQuestionById(a.questionId);
    const val = Array.isArray(a.value) ? a.value.join(", ") : a.value;
    return '<div class="ans-row"><div class="ans-q">' + escapeHtml(q ? q.text : a.questionId) +
      ' <span class="ans-dim">[' + DIMENSIONS[a.dimension].label + ']</span></div>' +
      '<div class="ans-v">' + (val === "" || val == null ? "<em>(vide)</em>" : escapeHtml(val)) + '</div></div>';
  }).join("");

  r.networks.forEach(net => {
    if (r.answers[net]) body += '<h3 class="sub-title">' + escapeHtml(networkLabel(net)) + '</h3>' + renderAns(r.answers[net]);
  });
  body += '<h3 class="sub-title">Questions générales</h3>' + renderAns(r.generalAnswers);

  body += '<div class="modal-footer"><button class="btn btn-ghost btn-sm btn-danger" id="modal-delete">Supprimer ce sondage</button></div>';

  modal.innerHTML = '<div class="modal-backdrop"><div class="modal-card">' +
    '<button class="modal-close" id="modal-close">✕</button>' +
    '<h2 class="card-title">Détail de la réponse</h2>' + body + '</div></div>';
  document.getElementById("modal-close").addEventListener("click", () => modal.innerHTML = "");
  document.getElementById("modal-delete").addEventListener("click", async () => {
    if (confirm("Supprimer le sondage de « " + r.pseudo + " » ? Action irréversible.")) {
      try { await dbDelete(r.id); } catch (err) { alert("Suppression impossible : " + (err.message || err)); return; }
      modal.innerHTML = "";
      await refreshAndRender();
    }
  });
  modal.querySelector(".modal-backdrop").addEventListener("click", e => {
    if (e.target.classList.contains("modal-backdrop")) modal.innerHTML = "";
  });
}

/* ============================================================
   Radar SVG (réutilisé)
   ============================================================ */
function radarSVG(dimScores) {
  const size = 300, cx = size / 2, cy = size / 2, R = 110;
  const axes = [1, 2, 3, 4, 5, 6], n = axes.length;
  const angle = i => (-Math.PI / 2) + (i * 2 * Math.PI / n);
  let grid = "";
  for (let ring = 1; ring <= 5; ring++) {
    const r = (R * ring) / 5; let pts = [];
    for (let i = 0; i < n; i++) pts.push((cx + r * Math.cos(angle(i))) + "," + (cy + r * Math.sin(angle(i))));
    grid += '<polygon points="' + pts.join(" ") + '" class="radar-grid"/>';
  }
  let axesLines = "", labels = "";
  for (let i = 0; i < n; i++) {
    const x = cx + R * Math.cos(angle(i)), y = cy + R * Math.sin(angle(i));
    axesLines += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x + '" y2="' + y + '" class="radar-axis"/>';
    const lx = cx + (R + 20) * Math.cos(angle(i)), ly = cy + (R + 20) * Math.sin(angle(i));
    const anchor = Math.abs(Math.cos(angle(i))) < 0.3 ? "middle" : (Math.cos(angle(i)) > 0 ? "start" : "end");
    labels += '<text x="' + lx + '" y="' + ly + '" text-anchor="' + anchor + '" class="radar-label">' +
      DIMENSIONS[axes[i]].label + '</text>';
  }
  let dataPts = [];
  for (let i = 0; i < n; i++) {
    const val = dimScores[axes[i]] == null ? 0 : dimScores[axes[i]];
    const r = (R * val) / 5;
    dataPts.push((cx + r * Math.cos(angle(i))) + "," + (cy + r * Math.sin(angle(i))));
  }
  return '<svg viewBox="0 0 ' + size + ' ' + size + '" class="radar-svg" role="img" aria-label="Radar">' +
    grid + axesLines + '<polygon points="' + dataPts.join(" ") + '" class="radar-data"/>' + labels + '</svg>';
}

/* ============================================================
   Export
   ============================================================ */
function exportJSON() {
  download("neovibe_responses.json", JSON.stringify({ responses: DB_RESPONSES }, null, 2), "application/json");
}

function exportCSV() {
  const data = { responses: DB_RESPONSES };
  const rows = [];
  const header = ["id", "pseudo", "timestamp", "fingerprint", "networks",
    "ageRange", "gender", "screenTime", "email", "questionId", "scope", "dimension", "type", "value"];
  rows.push(header);

  data.responses.forEach(r => {
    const baseFor = (scope, a) => [
      r.id, r.pseudo, r.timestamp, r.fingerprint, r.networks.join("|"),
      r.demographics.ageRange || "", r.demographics.gender || "", r.demographics.screenTime || "",
      r.email || "", a.questionId, scope, a.dimension, a.type,
      Array.isArray(a.value) ? a.value.join("|") : a.value
    ];
    Object.keys(r.answers).forEach(net => r.answers[net].forEach(a => rows.push(baseFor(net, a))));
    r.generalAnswers.forEach(a => rows.push(baseFor("general", a)));
  });

  const csv = rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  download("neovibe_responses.csv", "﻿" + csv, "text/csv;charset=utf-8");
}
function csvCell(v) {
  const s = String(v == null ? "" : v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function download(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}

/* ============================================================
   Helpers
   ============================================================ */
function fmtDate(d) {
  if (!(d instanceof Date) || isNaN(d)) return "—";
  return d.toLocaleDateString("fr-FR") + " " +
    d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
