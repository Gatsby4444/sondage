/* ============================================================
   data.js — Banque de questions + logique de sélection
   The Social Reset — propulsé par NeoVibe
   ============================================================ */

/* --- Dimensions de recherche --- */
const DIMENSIONS = {
  1: { key: "motivation",        label: "Motivation" },
  2: { key: "plaisir",           label: "Plaisir" },
  3: { key: "bien_etre",         label: "Bien-être" },
  4: { key: "lien_social",       label: "Lien social" },
  5: { key: "fonctionnalites",   label: "Satisfaction fonctionnelle" },
  6: { key: "valeurs_positives", label: "Valeurs positives" }
};

/* --- Réseaux + couleurs d'accent --- */
const NETWORKS = [
  { id: "instagram", label: "Instagram", color: "#e1306c", color2: "#f77737" },
  { id: "tiktok",    label: "TikTok",    color: "#25f4ee", color2: "#fe2c55" },
  { id: "x",         label: "X (Twitter)", color: "#ffffff", color2: "#71767b" },
  { id: "snapchat",  label: "Snapchat",  color: "#fffc00", color2: "#000000" },
  { id: "youtube",   label: "YouTube",   color: "#ff0000", color2: "#ff4e45" },
  { id: "linkedin",  label: "LinkedIn",  color: "#0a66c2", color2: "#378fe9" },
  { id: "facebook",  label: "Facebook",  color: "#1877f2", color2: "#4293ff" },
  { id: "pinterest", label: "Pinterest", color: "#e60023", color2: "#ff4060" },
  { id: "twitch",    label: "Twitch",    color: "#9146ff", color2: "#bf94ff" },
  { id: "bereal",    label: "BeReal",    color: "#000000", color2: "#ffffff" },
  { id: "threads",   label: "Threads",   color: "#4a4a4a", color2: "#8a8a8a" },
  { id: "autre",     label: "Autre",     color: "#7c3aed", color2: "#06b6d4" }
];

function networkLabel(id) {
  const n = NETWORKS.find(x => x.id === id);
  return n ? n.label : id;
}
function networkColor(id) {
  const n = NETWORKS.find(x => x.id === id);
  return n ? n.color : "#7c3aed";
}

/* ============================================================
   BANQUE DE QUESTIONS
   Chaque question :
   { id, network, dim, type, text,
     options?: [...] , multi?: n , min?, max? }
   ============================================================ */

const QUESTIONS = {

  /* -------------------- INSTAGRAM -------------------- */
  instagram: [
    { id: "ig_01", network: "instagram", dim: 1, type: "choix",
      text: "Pourquoi utilises-tu Instagram en priorité ?",
      options: ["Pour suivre des amis", "Pour m'inspirer et découvrir", "Pour partager ma vie", "Pour suivre des créateurs", "Pour passer le temps", "Pour mon activité pro ou perso"] },
    { id: "ig_02", network: "instagram", dim: 2, type: "curseur",
      text: "Quand tu ouvres Instagram, tu as généralement envie d'y être ?",
      min: "Jamais vraiment", max: "Toujours avec plaisir" },
    { id: "ig_03", network: "instagram", dim: 3, type: "curseur",
      text: "Après avoir scrollé Instagram pendant 20 minutes, tu te sens comment ?",
      min: "Vide / frustré(e)", max: "Inspiré(e) / bien" },
    { id: "ig_04", network: "instagram", dim: 3, type: "choix",
      text: "Quel sentiment domine après une session Instagram ?",
      options: ["Inspiré(e)", "Envieux(se)", "Bien dans ma peau", "Inférieur(e) aux autres", "Neutre", "Que j'ai perdu mon temps"] },
    { id: "ig_05", network: "instagram", dim: 4, type: "curseur",
      text: "Instagram te donne le sentiment d'être vraiment proche des gens que tu suis ?",
      min: "Pas du tout", max: "Oui, vraiment" },
    { id: "ig_06", network: "instagram", dim: 4, type: "choix",
      text: "Les interactions sur Instagram (likes, commentaires, DMs) te semblent ?",
      options: ["Authentiques et sincères", "Superficielles", "Obligatoires pour l'algorithme", "Rares mais significatives", "Je n'interagis presque pas"] },
    { id: "ig_07", network: "instagram", dim: 5, type: "curseur",
      text: "Les Reels ont amélioré ton expérience sur Instagram ?",
      min: "Ils ont gâché l'appli", max: "C'est le meilleur ajout" },
    { id: "ig_08", network: "instagram", dim: 5, type: "choix",
      text: "Qu'est-ce qui t'énerve le plus sur Instagram ?",
      options: ["Trop de pubs", "L'algorithme imprévisible", "La pression à publier", "Les comptes fake", "Le manque d'authenticité", "Rien de particulier"] },
    { id: "ig_09", network: "instagram", dim: 5, type: "libre",
      text: "Y a-t-il une fonctionnalité qui manque sur Instagram et que tu voudrais vraiment ?" },
    { id: "ig_10", network: "instagram", dim: 6, type: "libre",
      text: "C'est quoi la chose qu'Instagram fait vraiment bien et que tu ne veux surtout pas perdre ?" }
  ],

  /* -------------------- TIKTOK -------------------- */
  tiktok: [
    { id: "tt_01", network: "tiktok", dim: 1, type: "choix",
      text: "Tu vas sur TikTok principalement pour ?",
      options: ["Me divertir", "Apprendre des choses", "Suivre des créateurs spécifiques", "Passer le temps sans but précis", "Rester au courant des tendances", "Poster mon propre contenu"] },
    { id: "tt_02", network: "tiktok", dim: 2, type: "curseur",
      text: "Est-ce que tu aimes vraiment passer du temps sur TikTok ?",
      min: "Je le fais par habitude, pas par plaisir", max: "J'adore ça" },
    { id: "tt_03", network: "tiktok", dim: 3, type: "choix",
      text: "Après une session TikTok, tu ressens quoi le plus souvent ?",
      options: ["Du plaisir, c'était fun", "De la culpabilité d'avoir perdu du temps", "De la fatigue mentale", "De l'inspiration", "Rien de particulier", "De l'anxiété ou de la tristesse"] },
    { id: "tt_04", network: "tiktok", dim: 3, type: "curseur",
      text: "TikTok te donne l'impression de contrôler ce que tu consommes ?",
      min: "L'algo décide tout", max: "Je maîtrise totalement" },
    { id: "tt_05", network: "tiktok", dim: 4, type: "curseur",
      text: "TikTok te permet de te sentir connecté(e) à une communauté ?",
      min: "Pas du tout", max: "Vraiment oui" },
    { id: "tt_06", network: "tiktok", dim: 4, type: "choix",
      text: "Sur TikTok, les commentaires et les interactions te semblent ?",
      options: ["Drôles et créatifs", "Souvent toxiques", "Un vrai espace de communauté", "Je ne lis jamais les commentaires", "Superficiels"] },
    { id: "tt_07", network: "tiktok", dim: 5, type: "curseur",
      text: "La durée des vidéos TikTok correspond à ce que tu veux consommer ?",
      min: "Trop courtes, frustrant", max: "Parfait comme ça" },
    { id: "tt_08", network: "tiktok", dim: 5, type: "choix",
      text: "Ce qui te dérange le plus sur TikTok ?",
      options: ["L'addiction qu'il crée", "Le manque de contrôle sur l'algo", "Les données collectées", "Les trends qui rendent tout pareil", "La toxicité de certains contenus", "Rien"] },
    { id: "tt_09", network: "tiktok", dim: 6, type: "libre",
      text: "Qu'est-ce que TikTok fait mieux que tous les autres réseaux ?" }
  ],

  /* -------------------- X (TWITTER) -------------------- */
  x: [
    { id: "x_01", network: "x", dim: 1, type: "choix",
      text: "Tu utilises X principalement pour ?",
      options: ["Suivre l'actualité en temps réel", "Participer à des débats", "Suivre des personnalités", "Partager mes opinions", "Networking", "Par habitude depuis Twitter"] },
    { id: "x_02", network: "x", dim: 2, type: "curseur",
      text: "Est-ce que tu prends encore du plaisir à utiliser X ?",
      min: "C'est devenu une corvée", max: "Oui, toujours" },
    { id: "x_03", network: "x", dim: 3, type: "choix",
      text: "Comment tu te sens après une session X ?",
      options: ["Informé(e) et stimulé(e)", "Énervé(e) ou stressé(e)", "Découragé(e) par la toxicité", "Neutre", "Déprimé(e) par les débats"] },
    { id: "x_04", network: "x", dim: 4, type: "curseur",
      text: "X te donne le sentiment d'appartenir à une vraie communauté ?",
      min: "Absolument pas", max: "Oui, c'est pour ça que j'y reste" },
    { id: "x_05", network: "x", dim: 5, type: "choix",
      text: "Ce qui a le plus dégradé ton expérience sur X ?",
      options: ["Le passage à l'algo vs chronologique", "La toxicité des échanges", "X Premium et la monétisation", "La désinformation", "La perte de personnalités importantes", "Rien, c'est mieux qu'avant"] },
    { id: "x_06", network: "x", dim: 5, type: "libre",
      text: "Si tu devais sauver une seule chose de l'ancien Twitter, ce serait quoi ?" },
    { id: "x_07", network: "x", dim: 6, type: "curseur",
      text: "X reste irremplaçable pour suivre l'info en temps réel ?",
      min: "Il existe de meilleures alternatives", max: "Absolument irremplaçable" }
  ],

  /* -------------------- SNAPCHAT -------------------- */
  snapchat: [
    { id: "snap_01", network: "snapchat", dim: 1, type: "choix",
      text: "Tu utilises Snapchat surtout pour ?",
      options: ["Garder contact avec mes proches", "Envoyer des snaps fun", "Les Stories", "La Snap Map", "Les Lenses AR", "Par habitude", "Je l'utilise peu"] },
    { id: "snap_02", network: "snapchat", dim: 2, type: "curseur",
      text: "Est-ce que tu aimes passer du temps sur Snapchat ?",
      min: "Non, c'est une habitude vide", max: "Oui, c'est fun" },
    { id: "snap_03", network: "snapchat", dim: 3, type: "choix",
      text: "Après une session Snapchat, tu ressens ?",
      options: ["De la complicité avec mes amis", "Du stress de répondre aux streaks", "De la légèreté", "Rien de particulier", "De l'ennui"] },
    { id: "snap_04", network: "snapchat", dim: 4, type: "curseur",
      text: "Snapchat te rend vraiment plus proche de tes amis ?",
      min: "Pas vraiment", max: "Oui, c'est son point fort" },
    { id: "snap_05", network: "snapchat", dim: 5, type: "choix",
      text: "Ce qui t'énerve le plus sur Snapchat ?",
      options: ["La pression des streaks", "L'interface compliquée", "La Snap Map et la vie privée", "Trop de pubs", "L'app qui plante", "Snapchat+ qui monétise tout"] },
    { id: "snap_06", network: "snapchat", dim: 5, type: "libre",
      text: "Qu'est-ce que Snapchat pourrait améliorer pour que tu l'utilises plus ?" },
    { id: "snap_07", network: "snapchat", dim: 6, type: "curseur",
      text: "Le côté éphémère (messages qui disparaissent) de Snapchat est une vraie valeur ?",
      min: "C'est obsolète", max: "C'est ce que j'aime le plus" }
  ],

  /* -------------------- YOUTUBE -------------------- */
  youtube: [
    { id: "yt_01", network: "youtube", dim: 1, type: "choix",
      text: "Tu vas sur YouTube principalement pour ?",
      options: ["Me divertir", "Apprendre", "Suivre des créateurs spécifiques", "Écouter de la musique", "Regarder l'actu", "Passer le temps"] },
    { id: "yt_02", network: "youtube", dim: 2, type: "curseur",
      text: "Globalement, est-ce que tu aimes passer du temps sur YouTube ?",
      min: "C'est trop long et frustrant", max: "J'adore, c'est ma plateforme préférée" },
    { id: "yt_03", network: "youtube", dim: 3, type: "choix",
      text: "Après une longue session YouTube, tu ressens ?",
      options: ["Que j'ai appris quelque chose", "Que j'ai perdu du temps", "Du plaisir pur", "De la fatigue des yeux", "De la satisfaction"] },
    { id: "yt_04", network: "youtube", dim: 4, type: "curseur",
      text: "YouTube te permet de te sentir proche d'une communauté ou d'un créateur ?",
      min: "Non, c'est passif et distant", max: "Oui, certains créateurs me semblent proches" },
    { id: "yt_05", network: "youtube", dim: 5, type: "choix",
      text: "Ce qui t'énerve le plus sur YouTube ?",
      options: ["Trop de pubs", "Les Shorts qui envahissent tout", "L'algo qui crée des bulles", "Le prix de Premium", "La baisse de qualité des créateurs", "Les vidéos trop longues et diluées"] },
    { id: "yt_06", network: "youtube", dim: 5, type: "curseur",
      text: "YouTube Premium vaut son prix ?",
      min: "Arnaque totale", max: "Totalement justifié" },
    { id: "yt_07", network: "youtube", dim: 6, type: "libre",
      text: "Qu'est-ce que YouTube fait mieux que n'importe quel autre réseau ?" }
  ],

  /* -------------------- LINKEDIN -------------------- */
  linkedin: [
    { id: "li_01", network: "linkedin", dim: 1, type: "choix",
      text: "Tu utilises LinkedIn principalement pour ?",
      options: ["Chercher un emploi", "Recruter", "Développer mon réseau pro", "Partager mon expertise", "Suivre des actus de mon secteur", "Me comparer aux autres", "Par obligation"] },
    { id: "li_02", network: "linkedin", dim: 2, type: "curseur",
      text: "Est-ce que tu prends du plaisir à utiliser LinkedIn ?",
      min: "Je le déteste mais j'en ai besoin", max: "Oui, c'est stimulant" },
    { id: "li_03", network: "linkedin", dim: 3, type: "choix",
      text: "Après une session LinkedIn, tu ressens ?",
      options: ["De la motivation", "De l'anxiété comparative", "De l'inspiration pro", "De la nausée face aux posts artificiels", "Rien de particulier"] },
    { id: "li_04", network: "linkedin", dim: 4, type: "curseur",
      text: "LinkedIn te permet de créer des relations professionnelles authentiques ?",
      min: "Les relations y sont 100% superficielles", max: "J'y ai créé de vrais liens" },
    { id: "li_05", network: "linkedin", dim: 5, type: "choix",
      text: "Ce qui te dérange le plus sur LinkedIn ?",
      options: ["Les posts inspirationnels creux", "L'algorithme qui pousse les influenceurs", "La culture de l'auto-promo", "Les candidatures ignorées", "LinkedIn Premium trop cher", "Les messages de recruteurs irrelevants"] },
    { id: "li_06", network: "linkedin", dim: 6, type: "libre",
      text: "Qu'est-ce que LinkedIn fait vraiment bien pour ta vie professionnelle ?" }
  ],

  /* -------------------- FACEBOOK -------------------- */
  facebook: [
    { id: "fb_01", network: "facebook", dim: 1, type: "choix",
      text: "Tu utilises encore Facebook principalement pour ?",
      options: ["Rester en contact avec la famille", "Les Groupes", "Facebook Marketplace", "Les événements", "Par habitude", "Je ne l'utilise quasi plus"] },
    { id: "fb_02", network: "facebook", dim: 2, type: "curseur",
      text: "Est-ce que tu prends encore du plaisir à utiliser Facebook ?",
      min: "Aucun, je le fais par obligation", max: "Oui, toujours" },
    { id: "fb_03", network: "facebook", dim: 3, type: "choix",
      text: "Après une session Facebook, tu ressens ?",
      options: ["Que j'ai gâché mon temps", "De la nostalgie", "De la connexion avec la famille", "De l'énervement face aux fake news", "Rien de particulier"] },
    { id: "fb_04", network: "facebook", dim: 4, type: "curseur",
      text: "Facebook te rapproche vraiment de tes proches ?",
      min: "Non, les vrais liens sont ailleurs", max: "Oui, c'est son unique valeur" },
    { id: "fb_05", network: "facebook", dim: 5, type: "libre",
      text: "Si Facebook disparaissait demain, qu'est-ce qui te manquerait le plus ?" },
    { id: "fb_06", network: "facebook", dim: 6, type: "curseur",
      text: "Facebook a encore une vraie utilité dans ta vie ?",
      min: "Je pourrais le supprimer demain", max: "Il m'est indispensable" }
  ],

  /* -------------------- PINTEREST -------------------- */
  pinterest: [
    { id: "pin_01", network: "pinterest", dim: 1, type: "choix",
      text: "Tu utilises Pinterest pour ?",
      options: ["Créer des moodboards", "Trouver de l'inspiration déco", "Planifier un projet (mariage, voyage...)", "Suivre des tendances mode/beauté", "Trouver des recettes", "Juste naviguer"] },
    { id: "pin_02", network: "pinterest", dim: 2, type: "curseur",
      text: "Est-ce que tu aimes passer du temps sur Pinterest ?",
      min: "C'est agréable mais limité", max: "C'est ma source d'inspiration principale" },
    { id: "pin_03", network: "pinterest", dim: 3, type: "curseur",
      text: "Pinterest te laisse dans quel état après une session ?",
      min: "Frustré(e) par les pubs envahissantes", max: "Inspiré(e) et créatif(ve)" },
    { id: "pin_04", network: "pinterest", dim: 4, type: "curseur",
      text: "Pinterest est plutôt un outil solitaire ou un espace social pour toi ?",
      min: "Très solitaire", max: "Vraiment social" },
    { id: "pin_05", network: "pinterest", dim: 6, type: "libre",
      text: "Qu'est-ce que Pinterest t'apporte qu'aucun autre réseau ne donne ?" }
  ],

  /* -------------------- TWITCH -------------------- */
  twitch: [
    { id: "tw_01", network: "twitch", dim: 1, type: "choix",
      text: "Tu regardes Twitch principalement pour ?",
      options: ["Le gaming", "Les streams créatifs (art, musique)", "Les débats et talk-shows", "La compagnie (stream de fond)", "Des personnalités spécifiques", "Les événements esport"] },
    { id: "tw_02", network: "twitch", dim: 2, type: "curseur",
      text: "Est-ce que tu aimes passer du temps sur Twitch ?",
      min: "C'est ennuyeux sauf exceptions", max: "C'est ma plateforme préférée" },
    { id: "tw_03", network: "twitch", dim: 3, type: "choix",
      text: "Après un long stream, tu ressens ?",
      options: ["De la complicité avec une communauté", "Que j'ai gâché mon temps", "Du divertissement pur", "De la fatigue", "Du plaisir partagé"] },
    { id: "tw_04", network: "twitch", dim: 4, type: "curseur",
      text: "Twitch te donne un vrai sentiment d'appartenance à une communauté ?",
      min: "Non", max: "C'est ce que j'aime le plus sur Twitch" },
    { id: "tw_05", network: "twitch", dim: 5, type: "libre",
      text: "Qu'est-ce qui t'énerve le plus sur Twitch en ce moment ?" },
    { id: "tw_06", network: "twitch", dim: 6, type: "curseur",
      text: "Le format live (vs vidéo à la demande) est ce qui rend Twitch unique et précieux ?",
      min: "Pas forcément", max: "Absolument, c'est son ADN" }
  ],

  /* -------------------- BEREAL -------------------- */
  bereal: [
    { id: "br_01", network: "bereal", dim: 1, type: "choix",
      text: "Tu utilises BeReal pour ?",
      options: ["Partager des moments authentiques", "Voir la vraie vie de mes amis", "Par curiosité", "Je l'ai essayé puis abandonné", "Par habitude de groupe"] },
    { id: "br_02", network: "bereal", dim: 2, type: "curseur",
      text: "Est-ce que tu aimes l'expérience BeReal ?",
      min: "Je l'ai arrêté ou vais l'arrêter", max: "C'est rafraîchissant" },
    { id: "br_03", network: "bereal", dim: 3, type: "choix",
      text: "BeReal te fait ressentir ?",
      options: ["De l'authenticité et de la légèreté", "De la pression à être \"spontanément parfait(e)\"", "Rien de particulier", "De la proximité avec mes amis"] },
    { id: "br_04", network: "bereal", dim: 4, type: "curseur",
      text: "BeReal te rapproche davantage de tes amis que les autres réseaux ?",
      min: "Pas vraiment", max: "Oui, c'est son point fort unique" },
    { id: "br_05", network: "bereal", dim: 6, type: "libre",
      text: "Qu'est-ce que BeReal t'a appris sur ce que tu attends vraiment d'un réseau social ?" }
  ],

  /* -------------------- THREADS -------------------- */
  threads: [
    { id: "th_01", network: "threads", dim: 1, type: "choix",
      text: "Tu utilises Threads pour ?",
      options: ["Remplacer X", "Suivre des personnalités de l'univers Instagram", "Partager mes opinions", "Par curiosité", "Je l'ai testé puis abandonné"] },
    { id: "th_02", network: "threads", dim: 2, type: "curseur",
      text: "Est-ce que tu aimes utiliser Threads ?",
      min: "Je suis revenu(e) sur X / j'ai arrêté", max: "Oui, je préfère à X" },
    { id: "th_03", network: "threads", dim: 3, type: "choix",
      text: "Threads te laisse dans quel état ?",
      options: ["Neutre", "Frustré(e) par le manque de maturité de la plateforme", "Satisfait(e)", "Comme si je lisais Twitter 2015"] },
    { id: "th_04", network: "threads", dim: 4, type: "curseur",
      text: "Threads crée un vrai sentiment de communauté ?",
      min: "Non, c'est vide", max: "Ça se construit" },
    { id: "th_05", network: "threads", dim: 6, type: "libre",
      text: "Qu'est-ce qu'il faudrait à Threads pour devenir vraiment indispensable ?" }
  ],

  /* -------------------- AUTRE (réseau générique) -------------------- */
  autre: [
    { id: "au_01", network: "autre", dim: 1, type: "libre",
      text: "Quel autre réseau utilises-tu, et pourquoi en priorité ?" },
    { id: "au_02", network: "autre", dim: 2, type: "curseur",
      text: "Est-ce que tu aimes passer du temps sur ce réseau ?",
      min: "Par habitude, pas par plaisir", max: "Oui, vraiment" },
    { id: "au_03", network: "autre", dim: 3, type: "curseur",
      text: "Après une session sur ce réseau, tu te sens comment ?",
      min: "Vide / frustré(e)", max: "Bien / inspiré(e)" },
    { id: "au_04", network: "autre", dim: 4, type: "curseur",
      text: "Ce réseau te rend vraiment plus proche des gens ?",
      min: "Pas du tout", max: "Oui, vraiment" },
    { id: "au_05", network: "autre", dim: 6, type: "libre",
      text: "Qu'est-ce que ce réseau fait mieux que les autres ?" }
  ]
};

/* -------------------- QUESTIONS GÉNÉRALES DE CLÔTURE -------------------- */
const GENERAL_POOL = [
  { id: "gen_01", network: "general", dim: 1, type: "choix", multi: 3,
    text: "Pourquoi utilises-tu les réseaux sociaux en général ?",
    options: ["Garder contact avec proches", "Me divertir", "M'informer", "M'exprimer", "Appartenir à une communauté", "Par habitude", "Pour mon travail/activité", "Découvrir de nouvelles choses"] },
  { id: "gen_02", network: "general", dim: 2, type: "curseur",
    text: "Dans l'ensemble, est-ce que tu aimes passer du temps sur les réseaux sociaux ?",
    min: "Je le fais mais je n'aime pas ça", max: "Oui, vraiment" },
  { id: "gen_03", network: "general", dim: 3, type: "choix",
    text: "Après une session sur les réseaux (peu importe lequel), tu te sens comment le plus souvent ?",
    options: ["Bien, content(e)", "Vide, comme si j'avais gâché du temps", "Anxieux(se) ou stressé(e)", "Inspiré(e)", "Ça dépend des jours", "Frustré(e) ou énervé(e)"] },
  { id: "gen_04", network: "general", dim: 3, type: "curseur",
    text: "Les réseaux sociaux ont un impact positif sur ta santé mentale ?",
    min: "Impact clairement négatif", max: "Impact clairement positif" },
  { id: "gen_05", network: "general", dim: 4, type: "curseur",
    text: "Les réseaux sociaux te permettent de te sentir vraiment proche des gens ?",
    min: "Non, c'est une illusion de proximité", max: "Oui, vraiment" },
  { id: "gen_06", network: "general", dim: 4, type: "choix",
    text: "Tes relations les plus importantes se maintiennent comment ?",
    options: ["Principalement via les réseaux", "Via WhatsApp/SMS", "En face à face", "Les réseaux complètent mais ne remplacent pas", "Je me sens seul(e) malgré les réseaux"] },
  { id: "gen_07", network: "general", dim: 5, type: "curseur",
    text: "Tu fais confiance aux réseaux sociaux avec tes données personnelles ?",
    min: "Aucune confiance", max: "Confiance totale" },
  { id: "gen_08", network: "general", dim: 5, type: "libre",
    text: "Quelle est ta plus grande frustration avec les réseaux sociaux en général ?" },
  { id: "gen_09", network: "general", dim: 6, type: "choix", multi: 2,
    text: "Ce que les réseaux sociaux t'apportent de plus précieux ?",
    options: ["Divertissement", "Inspiration", "Connexion humaine", "Information", "Communauté", "Expression de soi", "Rien d'irremplaçable"] },
  { id: "gen_10", network: "general", dim: 6, type: "libre",
    text: "Si tu pouvais concevoir le réseau social idéal, quelle serait sa caractéristique principale ?" }
];

/* ============================================================
   LOGIQUE DE SÉLECTION INTELLIGENTE
   ============================================================ */

/* Mélange un tableau (Fisher–Yates) */
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/*
  Nombre de questions par réseau selon le nombre de réseaux sélectionnés.
  1–2 → 5 | 3–4 → 4 | 5+ → 3
*/
function questionsPerNetwork(count) {
  if (count <= 2) return 5;
  if (count <= 4) return 4;
  return 3;
}

/*
  Sélectionne les questions pour un réseau donné.
  Garantit : >=1 question dim:3 et >=1 question dim:4 (couverture).
  Évite les questions déjà posées (askedIds) si possible.
*/
function selectNetworkQuestions(networkId, perNetwork, askedIds) {
  const pool = QUESTIONS[networkId] || [];
  askedIds = askedIds || [];

  // Préfère les questions jamais posées
  const fresh = pool.filter(q => !askedIds.includes(q.id));
  const usable = fresh.length >= perNetwork ? fresh : pool;

  const selected = [];
  const takeFromDim = (dim, preferCurseur) => {
    let candidates = usable.filter(q => q.dim === dim && !selected.includes(q));
    if (preferCurseur) {
      const cur = candidates.filter(q => q.type === "curseur");
      if (cur.length) candidates = cur; // garantit une donnée numérique
    }
    candidates = shuffle(candidates);
    if (candidates.length) { selected.push(candidates[0]); return true; }
    return false;
  };

  // Couverture obligatoire dim 3 (bien-être) et dim 4 (lien social),
  // en privilégiant une question curseur pour un score chiffrable.
  takeFromDim(3, true);
  takeFromDim(4, true);

  // Compléter avec le reste, aléatoirement
  const rest = shuffle(usable.filter(q => !selected.includes(q)));
  for (const q of rest) {
    if (selected.length >= perNetwork) break;
    selected.push(q);
  }

  // Si on a dépassé (cas rare), tronquer en conservant dim3+dim4
  return selected.slice(0, perNetwork);
}

/*
  Construit la liste complète des questions du sondage pour les réseaux choisis.
  Retourne un tableau de blocs : { network, questions: [...] }
*/
function buildNetworkSections(networks, askedIds) {
  const perNetwork = questionsPerNetwork(networks.length);
  return networks.map(net => ({
    network: net,
    questions: selectNetworkQuestions(net, perNetwork, askedIds)
  }));
}

/*
  Sélectionne 6 questions de clôture.
  Couverture obligatoire : >=1 dim:1 et >=1 dim:6.
*/
function selectGeneralQuestions(askedIds) {
  askedIds = askedIds || [];
  const fresh = GENERAL_POOL.filter(q => !askedIds.includes(q.id));
  const usable = fresh.length >= 6 ? fresh : GENERAL_POOL;

  const selected = [];
  const takeFromDim = (dim) => {
    const c = shuffle(usable.filter(q => q.dim === dim && !selected.includes(q)));
    if (c.length) selected.push(c[0]);
  };
  takeFromDim(1);
  takeFromDim(6);

  const rest = shuffle(usable.filter(q => !selected.includes(q)));
  for (const q of rest) {
    if (selected.length >= 6) break;
    selected.push(q);
  }
  return selected.slice(0, 6);
}

/* Récupère une question par son id (tous réseaux + général) */
function getQuestionById(id) {
  for (const net in QUESTIONS) {
    const found = QUESTIONS[net].find(q => q.id === id);
    if (found) return found;
  }
  return GENERAL_POOL.find(q => q.id === id) || null;
}

/* ============================================================
   OPTION « Autre » (réponse libre) sur certaines questions à choix
   On l'active là où une réponse personnelle apporte de la valeur :
   motivations (dim 1), frustrations (dim 5) et questions générales.
   ============================================================ */
const ALLOW_OTHER = new Set([
  "ig_01", "ig_08", "tt_01", "tt_08", "x_01", "x_05", "snap_01", "snap_05",
  "yt_01", "yt_05", "li_01", "li_05", "fb_01", "pin_01", "tw_01", "br_01", "th_01",
  "gen_01", "gen_03", "gen_06", "gen_09"
]);

function questionAllowsOther(q) {
  return q && q.type === "choix" && ALLOW_OTHER.has(q.id);
}
