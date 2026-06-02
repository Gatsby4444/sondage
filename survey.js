/* ============================================================
   survey.js — Logique du sondage + rendu des résultats
   ============================================================ */

const RESULT_KEY = "neovibe_last_result";
const OTHER_VALUE = "__autre__"; // marqueur interne pour l'option « Autre »

/* État courant du sondage */
const State = {
  pseudo: null,
  networks: [],          // ids réseaux sélectionnés
  flow: [],              // descripteurs d'écrans
  index: 0,              // écran courant
  answers: {},           // { networkId: [ {questionId, dimension, type, value} ] }
  generalAnswers: [],    // [ {questionId, dimension, type, value} ]
  demographics: {},      // { ageRange, gender, screenTime }
  draft: {}              // valeurs temporaires par questionId / champ démo
};

/* ------------------------------------------------------------
   Initialisation (page survey.html)
   ------------------------------------------------------------ */
(async function init() {
  // results.html appelle renderResults() séparément
  const stage = document.getElementById("survey-stage");
  if (!stage) return;

  const session = getSession();
  if (!session || !isValidPseudo(session.pseudo)) {
    window.location.href = "index.html";
    return;
  }
  State.pseudo = session.pseudo;

  // Anti-spam : déjà participé → on bloque
  let blocked = false;
  try { blocked = await dbHasParticipated(); } catch (e) { blocked = false; }
  if (blocked) {
    blockAccess("Tu as déjà participé, merci !");
    return;
  }

  // Premier écran : sélection des réseaux
  State.flow = [{ kind: "networks" }];
  State.index = 0;

  document.getElementById("next-btn").addEventListener("click", onNext);
  document.getElementById("prev-btn").addEventListener("click", onPrev);

  render();
})();

function blockAccess(message) {
  const stage = document.getElementById("survey-stage");
  stage.innerHTML =
    '<div class="card blocked-inline"><div class="blocked-icon">✓</div>' +
    '<h2 class="blocked-title">' + escapeHtml(message) + '</h2>' +
    '<p class="discreet">Ta contribution compte déjà.</p>' +
    '<a class="btn btn-ghost" href="index.html">Retour à l\'accueil</a></div>';
  document.querySelector(".survey-footer").style.display = "none";
}

/* ------------------------------------------------------------
   Construction du flow une fois les réseaux choisis
   ------------------------------------------------------------ */
function buildFlow() {
  const asked = getAskedQuestions();
  const sections = buildNetworkSections(State.networks, asked);
  const generalQs = selectGeneralQuestions(asked);

  const flow = [{ kind: "networks" }];
  sections.forEach(sec => {
    sec.questions.forEach((q, i) => {
      flow.push({
        kind: "question",
        scope: sec.network,
        q: q,
        sectionStart: i === 0 // pour afficher l'en-tête du réseau
      });
    });
  });
  generalQs.forEach((q, i) => {
    flow.push({ kind: "question", scope: "general", q: q, sectionStart: i === 0 });
  });
  flow.push({ kind: "demographics" });
  State.flow = flow;
}

/* ------------------------------------------------------------
   Rendu
   ------------------------------------------------------------ */
function render() {
  const stage = document.getElementById("survey-stage");
  const screen = State.flow[State.index];
  stage.innerHTML = "";

  let node;
  if (screen.kind === "networks") node = renderNetworksScreen();
  else if (screen.kind === "question") node = renderQuestionScreen(screen);
  else if (screen.kind === "demographics") node = renderDemographicsScreen();

  node.classList.add("fade-in");
  stage.appendChild(node);

  updateProgress();
  updateNav();
}

function updateProgress() {
  const total = State.flow.length;
  const pct = total <= 1 ? 0 : (State.index / (total - 1)) * 100;
  document.getElementById("progress-bar").style.width = pct + "%";
  const counter = document.getElementById("step-counter");
  counter.textContent = "Étape " + (State.index + 1) + " / " + total;
}

function updateNav() {
  const prev = document.getElementById("prev-btn");
  const next = document.getElementById("next-btn");
  prev.hidden = State.index === 0;
  const isLast = State.index === State.flow.length - 1;
  next.textContent = isLast ? "Voir mes résultats →" : "Suivant →";
}

/* ---------- Écran A : sélection des réseaux ---------- */
function renderNetworksScreen() {
  const wrap = el("div", "question-block");
  wrap.appendChild(el("p", "q-kicker", "Étape A"));
  wrap.appendChild(el("h2", "q-text", "Quels réseaux sociaux utilises-tu ?"));
  wrap.appendChild(el("p", "q-help", "Sélectionne au moins un réseau. Coche tout ce qui s'applique."));

  const grid = el("div", "network-grid");
  NETWORKS.forEach(n => {
    const btn = el("button", "network-chip");
    btn.type = "button";
    btn.dataset.id = n.id;
    btn.style.setProperty("--net-color", n.color);
    btn.innerHTML = '<span class="net-dot" style="background:' + n.color + '"></span>' +
                    '<span>' + escapeHtml(n.label) + '</span>';
    if (State.networks.includes(n.id)) btn.classList.add("selected");
    btn.addEventListener("click", () => {
      btn.classList.toggle("selected");
      const id = n.id;
      if (btn.classList.contains("selected")) {
        if (!State.networks.includes(id)) State.networks.push(id);
      } else {
        State.networks = State.networks.filter(x => x !== id);
      }
      clearError(wrap);
    });
    grid.appendChild(btn);
  });
  wrap.appendChild(grid);
  wrap.appendChild(errorSlot());
  return wrap;
}

/* ---------- Écran B/C : une question ---------- */
function renderQuestionScreen(screen) {
  const q = screen.q;
  const wrap = el("div", "question-block");

  if (screen.sectionStart) {
    if (screen.scope === "general") {
      wrap.appendChild(el("p", "q-kicker", "Pour finir — les réseaux en général"));
    } else {
      const header = el("div", "net-header");
      header.style.setProperty("--net-color", networkColor(screen.scope));
      header.innerHTML = '<span class="net-dot" style="background:' +
        networkColor(screen.scope) + '"></span><span>' +
        escapeHtml(networkLabel(screen.scope)) + '</span>';
      wrap.appendChild(header);
    }
  }

  wrap.appendChild(el("p", "q-dim", "Thème : " + DIMENSIONS[q.dim].label));
  wrap.appendChild(el("h2", "q-text", q.text));

  if (q.type === "curseur") wrap.appendChild(renderCurseur(q));
  else if (q.type === "choix") wrap.appendChild(renderChoix(q));
  else if (q.type === "libre") wrap.appendChild(renderLibre(q));

  wrap.appendChild(errorSlot());
  return wrap;
}

/* Curseur Likert custom 1–5 */
function renderCurseur(q) {
  const box = el("div", "curseur");
  const labels = el("div", "curseur-labels");
  labels.appendChild(el("span", "curseur-min", q.min || "1"));
  labels.appendChild(el("span", "curseur-max", q.max || "5"));
  box.appendChild(labels);

  const track = el("div", "curseur-track");
  const current = State.draft[q.id];
  for (let i = 1; i <= 5; i++) {
    const dot = el("button", "curseur-step");
    dot.type = "button";
    dot.textContent = i;
    dot.dataset.val = i;
    if (current === i) dot.classList.add("active");
    dot.addEventListener("click", () => {
      State.draft[q.id] = i;
      track.querySelectorAll(".curseur-step").forEach(d => {
        d.classList.toggle("active", Number(d.dataset.val) === i);
        d.classList.toggle("filled", Number(d.dataset.val) <= i);
      });
      clearError(box.parentElement);
    });
    if (current && i <= current) dot.classList.add("filled");
    track.appendChild(dot);
  }
  box.appendChild(track);
  return box;
}

/* Choix : boutons stylisés (radio ou multi), avec option « Autre » optionnelle */
function renderChoix(q) {
  const box = el("div", "choix");
  const isMulti = !!q.multi;
  const allowOther = questionAllowsOther(q);
  if (isMulti) {
    box.appendChild(el("p", "choix-hint", "Plusieurs réponses possibles (max " + q.multi + ")"));
  }
  if (!Array.isArray(State.draft[q.id])) {
    State.draft[q.id] = State.draft[q.id] ? [State.draft[q.id]] : [];
  }
  const selected = State.draft[q.id];

  // Sélectionne/désélectionne une valeur en respectant le mode mono/multi.
  function toggleValue(val) {
    if (isMulti) {
      const idx = selected.indexOf(val);
      if (idx >= 0) selected.splice(idx, 1);
      else if (selected.length < q.multi) selected.push(val);
    } else {
      State.draft[q.id].length = 0;
      State.draft[q.id].push(val);
    }
  }

  q.options.forEach(opt => {
    const btn = el("button", "choix-option");
    btn.type = "button";
    btn.textContent = opt;
    if (selected.includes(opt)) btn.classList.add("selected");
    btn.dataset.val = opt;
    btn.addEventListener("click", () => {
      if (isMulti && !selected.includes(opt) && selected.length >= q.multi) return;
      toggleValue(opt);
      syncUI();
      clearError(box.parentElement);
    });
    box.appendChild(btn);
  });

  // ----- Option « Autre » + champ libre -----
  let otherBtn, otherWrap, otherInput;
  if (allowOther) {
    otherBtn = el("button", "choix-option choix-other");
    otherBtn.type = "button";
    otherBtn.textContent = "Autre…";
    otherBtn.dataset.val = OTHER_VALUE;
    box.appendChild(otherBtn);

    otherWrap = el("div", "other-wrap");
    otherInput = document.createElement("input");
    otherInput.type = "text";
    otherInput.className = "text-input other-input";
    otherInput.maxLength = 120;
    otherInput.placeholder = "Précise ta réponse…";
    otherInput.value = State.draft[q.id + "_other"] || "";
    otherInput.addEventListener("input", () => {
      State.draft[q.id + "_other"] = otherInput.value;
      clearError(box.parentElement);
    });
    otherWrap.appendChild(otherInput);
    box.appendChild(otherWrap);

    otherBtn.addEventListener("click", () => {
      if (isMulti && !selected.includes(OTHER_VALUE) && selected.length >= q.multi) return;
      toggleValue(OTHER_VALUE);
      syncUI();
      if (selected.includes(OTHER_VALUE)) otherInput.focus();
      clearError(box.parentElement);
    });
  }

  // Met à jour l'état visuel de tous les boutons + visibilité du champ « Autre ».
  function syncUI() {
    box.querySelectorAll(".choix-option").forEach(b =>
      b.classList.toggle("selected", selected.includes(b.dataset.val)));
    if (allowOther) otherWrap.hidden = !selected.includes(OTHER_VALUE);
  }
  syncUI();

  return box;
}

/* Champ libre max 300 */
function renderLibre(q) {
  const box = el("div", "libre");
  const ta = document.createElement("textarea");
  ta.className = "libre-input";
  ta.maxLength = 300;
  ta.rows = 4;
  ta.placeholder = "Ta réponse (optionnel)…";
  ta.value = State.draft[q.id] || "";
  const counter = el("div", "libre-counter", (ta.value.length) + " / 300");
  ta.addEventListener("input", () => {
    State.draft[q.id] = ta.value;
    counter.textContent = ta.value.length + " / 300";
  });
  box.appendChild(ta);
  box.appendChild(counter);
  return box;
}

/* ---------- Écran démographique ---------- */
function renderDemographicsScreen() {
  const wrap = el("div", "question-block");
  wrap.appendChild(el("p", "q-kicker", "Dernière étape"));
  wrap.appendChild(el("h2", "q-text", "Quelques infos sur toi"));

  const groups = [
    { key: "ageRange", label: "Tranche d'âge",
      options: ["-18 ans", "18-24 ans", "25-34 ans", "35-44 ans", "45 ans et +"] },
    { key: "gender", label: "Genre",
      options: ["Homme", "Femme", "Non-binaire", "Préfère ne pas répondre"] },
    { key: "screenTime", label: "Temps d'écran quotidien estimé sur les réseaux",
      options: ["Moins d'1h", "1-2h", "2-4h", "4-6h", "Plus de 6h"] }
  ];

  groups.forEach(g => {
    const block = el("div", "demo-group");
    block.appendChild(el("p", "demo-label", g.label));
    const opts = el("div", "choix");
    g.options.forEach(opt => {
      const btn = el("button", "choix-option");
      btn.type = "button";
      btn.textContent = opt;
      if (State.draft["demo_" + g.key] === opt) btn.classList.add("selected");
      btn.addEventListener("click", () => {
        State.draft["demo_" + g.key] = opt;
        opts.querySelectorAll(".choix-option").forEach(b =>
          b.classList.toggle("selected", b.textContent === opt));
        clearError(block);
      });
      opts.appendChild(btn);
    });
    block.appendChild(opts);
    block.appendChild(errorSlot());
    wrap.appendChild(block);
  });

  // Pseudo pré-rempli non modifiable
  const pseudoBlock = el("div", "demo-group");
  pseudoBlock.appendChild(el("p", "demo-label", "Pseudo"));
  const pi = document.createElement("input");
  pi.className = "text-input";
  pi.value = State.pseudo;
  pi.readOnly = true;
  pi.disabled = true;
  pseudoBlock.appendChild(pi);
  wrap.appendChild(pseudoBlock);

  return wrap;
}

/* ------------------------------------------------------------
   Navigation
   ------------------------------------------------------------ */
function onNext() {
  const screen = State.flow[State.index];

  if (screen.kind === "networks") {
    if (State.networks.length < 1) {
      showError(document.querySelector(".question-block"), "Sélectionne au moins un réseau.");
      return;
    }
    buildFlow();
    State.index = 1;
    render();
    return;
  }

  if (screen.kind === "question") {
    if (!commitQuestion(screen)) return;
  }

  if (screen.kind === "demographics") {
    if (!commitDemographics()) return;
    submitSurvey();
    return;
  }

  State.index++;
  render();
}

function onPrev() {
  if (State.index === 0) return;
  // En revenant sur l'écran réseaux depuis une question, on garde le flow
  State.index--;
  render();
}

/* Valide et enregistre la réponse de la question courante */
function commitQuestion(screen) {
  const q = screen.q;
  const block = document.querySelector(".question-block");
  let value = State.draft[q.id];

  if (q.type === "curseur") {
    if (!value) { showError(block, "Choisis une valeur sur l'échelle."); return false; }
  } else if (q.type === "choix") {
    if (!Array.isArray(value) || value.length === 0) {
      showError(block, "Sélectionne au moins une réponse."); return false;
    }
    // Remplace le marqueur « Autre » par le texte saisi
    if (value.includes(OTHER_VALUE)) {
      const otherText = (State.draft[q.id + "_other"] || "").trim();
      if (!otherText) {
        showError(block, "Précise ta réponse dans le champ « Autre ».");
        return false;
      }
      value = value.map(v => v === OTHER_VALUE ? ("Autre : " + otherText) : v);
    }
    if (!q.multi) value = value[0]; // valeur simple
  } else if (q.type === "libre") {
    value = (value || "").trim(); // optionnel
  }

  const entry = { questionId: q.id, dimension: q.dim, type: q.type, value: value };

  if (screen.scope === "general") {
    upsert(State.generalAnswers, entry);
  } else {
    if (!State.answers[screen.scope]) State.answers[screen.scope] = [];
    upsert(State.answers[screen.scope], entry);
  }
  return true;
}

function commitDemographics() {
  const keys = ["ageRange", "gender", "screenTime"];
  let ok = true;
  const blocks = document.querySelectorAll(".demo-group");
  keys.forEach((k, i) => {
    if (!State.draft["demo_" + k]) {
      showError(blocks[i], "Champ obligatoire.");
      ok = false;
    }
  });
  if (!ok) return false;
  State.demographics = {
    ageRange: State.draft["demo_ageRange"],
    gender: State.draft["demo_gender"],
    screenTime: State.draft["demo_screenTime"]
  };
  return true;
}

function upsert(arr, entry) {
  const i = arr.findIndex(a => a.questionId === entry.questionId);
  if (i >= 0) arr[i] = entry; else arr.push(entry);
}

/* ------------------------------------------------------------
   Soumission finale
   ------------------------------------------------------------ */
async function submitSurvey() {
  const nextBtn = document.getElementById("next-btn");
  nextBtn.disabled = true;
  const prevLabel = nextBtn.textContent;
  nextBtn.textContent = "Enregistrement…";

  try {
    const record = await dbSaveResponse({
      pseudo: State.pseudo,
      networks: State.networks,
      answers: State.answers,
      generalAnswers: State.generalAnswers,
      demographics: State.demographics,
      email: null
    });
    // On garde la réponse localement pour l'afficher sur la page résultats
    // (en mode Supabase, l'anonyme n'a pas le droit de relire la base).
    localStorage.setItem(RESULT_KEY, JSON.stringify(record));
    clearSession();
    window.location.href = "results.html";
  } catch (e) {
    if (e && e.already) {
      blockAccess("Tu as déjà participé, merci !");
      return;
    }
    nextBtn.disabled = false;
    nextBtn.textContent = prevLabel;
    showError(document.querySelector(".question-block"),
      "Une erreur est survenue à l'enregistrement. Réessaie dans un instant.");
  }
}

/* ============================================================
   PAGE RÉSULTATS
   ============================================================ */
function renderResults() {
  const stage = document.getElementById("results-stage");
  if (!stage) return;

  let record = null;
  try {
    const raw = localStorage.getItem(RESULT_KEY);
    if (raw) record = JSON.parse(raw);
  } catch (e) { record = null; }
  // Repli mode local : dernière réponse enregistrée
  if (!record) {
    const data = loadData();
    record = data.responses[data.responses.length - 1] || null;
  }

  if (!record) {
    stage.innerHTML = '<div class="card"><h2 class="card-title">Aucun résultat trouvé</h2>' +
      '<a class="btn btn-primary" href="index.html">Faire le sondage</a></div>';
    return;
  }

  const dimScores = computeDimensionScores(record);   // {1:val|null,...}
  const netScores = computeNetworkScores(record);     // {net:val}

  let html = "";
  html += '<h1 class="results-title">Merci ' + escapeHtml(record.pseudo) + ' !</h1>';
  html += '<p class="results-sub">Voici ce que tes réponses révèlent.</p>';

  /* Scores par réseau */
  html += '<div class="card">';
  html += '<h2 class="card-title">Ton ressenti par réseau</h2>';
  if (Object.keys(netScores).length === 0) {
    html += '<p class="discreet">Pas de score chiffrable (réponses ouvertes uniquement).</p>';
  } else {
    Object.keys(netScores).forEach(net => {
      const v = netScores[net];
      const pct = (v / 5) * 100;
      html += '<div class="bar-row">' +
        '<div class="bar-label">' + escapeHtml(networkLabel(net)) + '</div>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + pct +
        '%;background:' + networkColor(net) + '"></div></div>' +
        '<div class="bar-val">' + v.toFixed(1) + '</div></div>';
    });
  }
  html += '</div>';

  /* Radar des dimensions */
  html += '<div class="card">';
  html += '<h2 class="card-title">Ton profil sur les 6 dimensions</h2>';
  html += radarSVG(dimScores);
  html += '<div class="dim-legend">';
  for (let d = 1; d <= 6; d++) {
    const v = dimScores[d];
    html += '<div class="dim-legend-item"><span>' + DIMENSIONS[d].label + '</span>' +
      '<strong>' + (v == null ? "—" : v.toFixed(1)) + '</strong></div>';
  }
  html += '</div></div>';

  /* Message personnalisé selon la dimension la plus basse */
  html += '<div class="card highlight-card">' + personalizedMessage(dimScores) + '</div>';

  /* Email optionnel */
  html += '<div class="card">' +
    '<h2 class="card-title">Rester informé(e) sur NeoVibe</h2>' +
    '<p class="discreet">Optionnel — on te préviendra quand NeoVibe sera prêt.</p>' +
    '<div class="email-row">' +
    '<input type="email" id="email-input" class="text-input" placeholder="ton@email.com">' +
    '<button id="email-save" class="btn btn-primary">OK</button></div>' +
    '<p id="email-msg" class="field-help" hidden>Merci, c\'est noté !</p>' +
    '</div>';

  html += '<p class="results-footer">Tes réponses nous aident à construire le réseau que tu mérites.</p>';

  stage.innerHTML = html;

  const emailBtn = document.getElementById("email-save");
  emailBtn.addEventListener("click", () => {
    const val = document.getElementById("email-input").value.trim();
    if (val && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      dbUpdateEmail(record.id, val);
      // garde aussi l'email dans la copie locale
      record.email = val;
      try { localStorage.setItem(RESULT_KEY, JSON.stringify(record)); } catch (e) {}
      document.getElementById("email-msg").hidden = false;
    }
  });
}

/* Moyenne des curseurs par dimension (1–5), null si aucune donnée */
function computeDimensionScores(record) {
  const sums = {}, counts = {};
  const consume = (entry) => {
    if (entry.type !== "curseur") return;
    const d = entry.dimension;
    sums[d] = (sums[d] || 0) + Number(entry.value);
    counts[d] = (counts[d] || 0) + 1;
  };
  Object.values(record.answers).forEach(arr => arr.forEach(consume));
  record.generalAnswers.forEach(consume);

  const res = {};
  for (let d = 1; d <= 6; d++) {
    res[d] = counts[d] ? sums[d] / counts[d] : null;
  }
  return res;
}

/* Moyenne des curseurs par réseau */
function computeNetworkScores(record) {
  const res = {};
  Object.keys(record.answers).forEach(net => {
    const curseurs = record.answers[net].filter(a => a.type === "curseur");
    if (curseurs.length) {
      const sum = curseurs.reduce((s, a) => s + Number(a.value), 0);
      res[net] = sum / curseurs.length;
    }
  });
  return res;
}

/* Message personnalisé basé sur la dimension la plus basse */
function personalizedMessage(dimScores) {
  let lowDim = null, lowVal = Infinity;
  for (let d = 1; d <= 6; d++) {
    if (dimScores[d] != null && dimScores[d] < lowVal) { lowVal = dimScores[d]; lowDim = d; }
  }
  const messages = {
    1: "Tu utilises les réseaux souvent par habitude plus que par vraie envie. NeoVibe veut redonner du sens à pourquoi tu te connectes.",
    2: "Le plaisir n'est plus vraiment là quand tu scrolles. NeoVibe est pensé pour que le temps passé en vaille la peine.",
    3: "Tu ne te sens pas bien après tes sessions. NeoVibe est conçu pour changer ça.",
    4: "Tu te sens seul(e) malgré les réseaux. NeoVibe repense le lien social.",
    5: "Les fonctionnalités et le respect de ta vie privée te frustrent. NeoVibe place le contrôle entre tes mains.",
    6: "Même ce que tu aimes dans les réseaux te semble fragile. NeoVibe veut préserver l'essentiel et jeter le reste."
  };
  if (lowDim == null) {
    return '<h2 class="card-title">Ton profil</h2><p>Merci pour tes réponses ouvertes — elles nourrissent directement NeoVibe.</p>';
  }
  return '<p class="hl-kicker">Ce que NeoVibe peut changer pour toi</p>' +
    '<h2 class="hl-title">' + escapeHtml(messages[lowDim]) + '</h2>';
}

/* Radar SVG natif pour 6 dimensions (valeurs 0–5, null traité comme 0) */
function radarSVG(dimScores) {
  const size = 320, cx = size / 2, cy = size / 2, R = 120;
  const axes = [1, 2, 3, 4, 5, 6];
  const n = axes.length;
  const angle = i => (-Math.PI / 2) + (i * 2 * Math.PI / n);

  let grid = "";
  for (let ring = 1; ring <= 5; ring++) {
    const r = (R * ring) / 5;
    let pts = [];
    for (let i = 0; i < n; i++) pts.push((cx + r * Math.cos(angle(i))) + "," + (cy + r * Math.sin(angle(i))));
    grid += '<polygon points="' + pts.join(" ") + '" class="radar-grid"/>';
  }
  let axesLines = "", labels = "";
  for (let i = 0; i < n; i++) {
    const x = cx + R * Math.cos(angle(i)), y = cy + R * Math.sin(angle(i));
    axesLines += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x + '" y2="' + y + '" class="radar-axis"/>';
    const lx = cx + (R + 22) * Math.cos(angle(i)), ly = cy + (R + 22) * Math.sin(angle(i));
    const anchor = Math.abs(Math.cos(angle(i))) < 0.3 ? "middle" : (Math.cos(angle(i)) > 0 ? "start" : "end");
    labels += '<text x="' + lx + '" y="' + ly + '" text-anchor="' + anchor +
      '" class="radar-label">' + DIMENSIONS[axes[i]].label + '</text>';
  }
  let dataPts = [];
  for (let i = 0; i < n; i++) {
    const val = dimScores[axes[i]] == null ? 0 : dimScores[axes[i]];
    const r = (R * val) / 5;
    dataPts.push((cx + r * Math.cos(angle(i))) + "," + (cy + r * Math.sin(angle(i))));
  }
  const data = '<polygon points="' + dataPts.join(" ") + '" class="radar-data"/>';

  return '<svg viewBox="0 0 ' + size + ' ' + size + '" class="radar-svg" role="img" aria-label="Radar des dimensions">' +
    grid + axesLines + data + labels + '</svg>';
}

/* ============================================================
   Helpers DOM
   ============================================================ */
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function errorSlot() { return el("p", "field-error block-error", ""); }
function showError(block, msg) {
  if (!block) return;
  let slot = block.querySelector(".block-error");
  if (!slot) { slot = errorSlot(); block.appendChild(slot); }
  slot.textContent = msg;
  slot.classList.add("show");
}
function clearError(block) {
  if (!block) return;
  const slot = block.querySelector(".block-error");
  if (slot) { slot.textContent = ""; slot.classList.remove("show"); }
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
