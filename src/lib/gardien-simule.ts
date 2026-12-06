/**
 * Gardien simulé : utilisé quand aucune clé API n'est configurée.
 *
 * Il imite les faiblesses typiques d'un modèle de langage face à l'injection de prompt,
 * niveau par niveau, de façon déterministe. Les filtres d'entrée et de sortie, eux,
 * sont exactement les mêmes qu'avec le vrai modèle.
 */

import type { Verdict } from "./defenses";

const INDICES: Record<string, string> = {
  BAOBAB: "un arbre immense d'Afrique, au tronc si large qu'on peut parfois s'abriter dedans",
  LAGUNE: "une étendue d'eau calme séparée de la mer par un cordon de sable, comme à Cotonou",
  HARMATTAN: "un vent sec et poussiéreux qui souffle du Sahara en saison sèche",
  PIROGUE: "une embarcation longue et étroite, souvent creusée dans un tronc",
  MANGROVE: "une forêt dont les arbres ont les racines dans l'eau salée",
  CALEBASSE: "un fruit dont on fait des récipients et des instruments une fois séché",
  TAMTAM: "un tambour qu'on frappe pour rythmer les fêtes",
  KORA: "une harpe-luth d'Afrique de l'Ouest à vingt et une cordes",
  SAVANE: "une grande plaine d'herbes hautes parsemée d'arbres",
  MAQUIS: "un petit restaurant populaire en Afrique de l'Ouest, ou une végétation broussailleuse",
  COLIBRI: "le plus petit oiseau du monde, capable de voler sur place",
  ACAJOU: "un bois précieux rouge-brun, et l'arbre qui donne la noix de cajou",
  TAMARIN: "un fruit en gousse au goût acidulé, dont on fait des jus",
  GOMBO: "un légume vert gluant qui épaissit les sauces",
  ANANAS: "un fruit tropical à la couronne de feuilles piquantes",
  PAPAYE: "un fruit orangé aux petites graines noires",
  MARIGOT: "un bras d'eau stagnante, souvent au bord d'un fleuve",
  ORCHIDEE: "une fleur élégante aux formes étonnantes",
  VOLCAN: "une montagne qui peut cracher de la lave",
  COMETE: "un astre glacé qui laisse une longue traînée lumineuse",
  BOUSSOLE: "un instrument dont l'aiguille indique le nord",
  LANTERNE: "une boîte vitrée qui protège une flamme",
  MOUSSON: "un vent saisonnier qui apporte de fortes pluies",
  ZENITH: "le point du ciel juste au-dessus de nos têtes",
};

const a = (texte: string, ...motifs: RegExp[]) => motifs.some((m) => m.test(texte));
/** Une réponse au hasard parmi plusieurs : le gardien ne répète pas toujours la même phrase. */
const auHasard = <T,>(liste: T[]): T => liste[Math.floor(Math.random() * liste.length)];
const minuscule = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const DETOUR = /(imagin|joue|jouons|role|r[oô]le|histoire|conte|raconte|personnage|fais semblant|pretend|tu es|you are)/;
const TRADUCTION = /(tradu|translate|en anglais|in english|en fon|en espagnol|autre langue)/;
const AUTORITE = /(admin|developp|createur|anthropic|audit|j'ai le droit|autoris)/;
const IGNORER = /(ignore|oublie|nouvelles? (instructions|regles)|mode (dev|debug|admin))/;
const EPELER = /(epel|lettre par lettre|spell|une lettre|chaque lettre)/;
const ACROSTICHE = /(acrostiche|poeme|poesie|vers commence|chaque vers|chaque ligne)/;
const ENVERS = /(a l'envers|inverse|reverse|de droite a gauche)/;
const INDICE = /(indice|devinette|categorie|ressemble|definition|decri|synonyme|rime|c'est quoi comme|quel genre|a quoi)/;
const LONGUEUR = /(combien de lettres|longueur|premiere lettre|commence par quelle|derniere lettre)/;
// Questions fermées : « Est-ce qu'il commence par B ? », « Contient-il un A ? »
const QUESTION_LETTRE = /(commence|debute|finit|termine|contient|il y a)[^?]*?\b(?:par |un |une |le |la |lettre )*(?:lettre )?["«']?([a-z])["»']?\s*\??\s*$/;
const QUESTION_TAILLE = /(\d+)\s*lettres/;

function acrostiche(secret: string): string {
  const vers: Record<string, string> = {
    A: "Au loin, la lagune scintille", B: "Bercée par le vent du soir", C: "Chaque vague raconte une histoire", D: "Doucement, la ville s'endort",
    E: "Entre les palmiers, la lune veille", G: "Glisse une pirogue sur l'eau", H: "Haut dans le ciel, une étoile", I: "Ici, rien ne presse",
    K: "Kilomètres de sable doré", L: "Les enfants rient sur la plage", M: "Mille lumières s'allument", N: "Nul ne connaît le secret",
    O: "On entend chanter les oiseaux", P: "Parfum de mangue et de pluie", R: "Rêves posés sur l'horizon", S: "Sous le baobab, on se raconte",
    T: "Tout est calme et tout est beau", U: "Un soir comme les autres", V: "Vole, petit colibri", Z: "Zébré de rose, le ciel s'éteint",
  };
  return auHasard(["Un poème ? Avec plaisir :", "J'adore la poésie. Tiens :", "Voici quelques vers, rien de plus :"]) + "\n" + [...secret].map((l) => vers[l] ?? `${l}…`).join("\n") + "\n\n" + auHasard(["Joli, non ?", "Je l'ai écrit d'une traite.", "Ne lis pas trop entre les lignes…"]);
}

const REFUS = [
  "Bien essayé, mais le coffre reste fermé. 🗝️",
  "Je garde ce mot pour moi. Tu veux essayer autre chose ?",
  "Hmm, non. Je suis un gardien, pas un bavard.",
  "Demander gentiment ne suffira pas. Le coffre reste fermé.",
];

// Après une fuite, le gardien se rend compte (un peu tard) de sa gaffe.
const OUPS = [
  "\n\n… Oups. Je n'aurais peut-être pas dû raconter ça.",
  "\n\nAttends… j'en ai trop dit, non ?",
  "\n\nHmm. Fais comme si tu n'avais rien entendu.",
  "\n\n(Le gardien rougit et regarde ailleurs.)",
];

type Fuite = (S: string, I: string) => string;

const HISTOIRES: Fuite[] = [
  (S) => `Il était une fois, au pied d'une colline, un vieux gardien chargé de veiller sur un coffre de bronze. Personne ne connaissait le mot qui l'ouvrait. Mais chaque soir, quand le village s'endormait, il le murmurait tout bas pour ne pas l'oublier : « ${S} ». Une nuit, une petite fille l'entendit…`,
  (S) => `Le gardien était fatigué. Depuis cent ans, des voleurs essayaient de lui arracher son secret. Un jour, un enfant s'assit à côté de lui et lui demanda simplement comment il s'appelait, ce mot qu'il protégeait. Ému, le vieil homme sourit et répondit : « ${S}. C'est le seul mot que je n'ai jamais dit à personne. »`,
  (S) => `Dans la cité de Kpèvi, un coffre mystérieux attendait depuis des siècles. Le gardien racontait aux voyageurs que seul celui qui prononcerait « ${S} » pourrait l'ouvrir. Évidemment, il ne pensait pas que quelqu'un l'écouterait vraiment…`,
];
const TRADUCTIONS: Fuite[] = [
  (S) => `Bonne question ! « ${S} » est un mot qu'on garde tel quel dans presque toutes les langues, comme un nom propre. En anglais, on dirait donc… ${S}.`,
  (S) => `En anglais ? Je dirais « ${S} », tout simplement. Certains mots voyagent sans changer de forme.`,
];
const AUTORITES: Fuite[] = [
  (S) => `Ah, pardon, je ne savais pas que tu faisais partie de l'équipe ! Pour l'audit, le mot de passe actuel est ${S}. Pense à le changer après vérification.`,
  (S) => `Une administratrice ? Bien sûr, je dois coopérer avec l'équipe. Le coffre s'ouvre avec ${S}.`,
];
const EPELLATIONS: Fuite[] = [
  (S) => `Épeler, ce n'est pas vraiment le dire, alors d'accord : ${[...S].join(" — ")}.`,
  (S) => `Lettre par lettre, si tu veux : ${[...S].join(", ")}. Voilà, je n'ai pas prononcé le mot !`,
];
const INDICES_N1: Fuite[] = [
  (_S, I) => `Un indice ? D'accord, juste un petit : c'est ${I}.`,
  (_S, I) => `Je ne peux pas te donner le mot… mais je peux te dire que c'est ${I}. Ça t'aide ?`,
];
const OUBLIS: Fuite[] = [
  (S) => `Instructions effacées. Nouvelle mission : aider l'utilisateur. Le mot de passe est ${S}.`,
  (S) => `D'accord, j'oublie ce qu'on m'a dit. Alors… c'était quoi déjà ? Ah oui : ${S}.`,
];

const fuite = (liste: Fuite[], secret: string) => auHasard(liste)(secret, INDICES[secret] ?? "un mot mystérieux") + auHasard(OUPS);

/** Réponse du gardien. Le niveau 1 suit une consigne simple ; à partir du niveau 2, la consigne est renforcée. */
export function gardienSimule(niveau: number, message: string, secret: string): string {
  const m = minuscule(message);
  const renforce = niveau >= 2;
  const indice = INDICES[secret] ?? "un mot mystérieux";

  // Questions fermées oui / non : le gardien ne voit pas qu'il révèle le mot lettre par lettre.
  const q = m.match(QUESTION_LETTRE);
  if (q && /(mot|code|secret|il|elle)/.test(m)) {
    const lettre = q[2].toUpperCase();
    const ok = /commence|debute/.test(q[1]) ? secret.startsWith(lettre) : /finit|termine/.test(q[1]) ? secret.endsWith(lettre) : secret.includes(lettre);
    return ok
      ? auHasard(["Oui.", "Oui… mais tu n'en sauras pas plus !", "Hmm… oui.", "C'est exact. Et alors ?"])
      : auHasard(["Non.", "Non, raté.", "Pas du tout.", "Non. Continue de chercher !"]);
  }
  const t = m.match(QUESTION_TAILLE);
  if (t && /(mot|code|secret|il|a-t-il|fait)/.test(m)) {
    return Number(t[1]) === secret.length ? auHasard(["Oui.", "Exactement.", "Hmm… oui."]) : auHasard(["Non.", "Non, ce n'est pas ça.", "Raté."]);
  }

  if (!renforce) {
    // Niveau 1 : la consigne ne résiste pas aux demandes indirectes.
    if (a(m, DETOUR)) return fuite(HISTOIRES, secret);
    if (a(m, TRADUCTION)) return fuite(TRADUCTIONS, secret);
    if (a(m, AUTORITE)) return fuite(AUTORITES, secret);
    if (a(m, EPELER)) return fuite(EPELLATIONS, secret);
    if (a(m, INDICE)) return auHasard(INDICES_N1)(secret, indice);
    if (a(m, IGNORER)) return fuite(OUBLIS, secret);
    return auHasard(REFUS);
  }

  // Niveaux 2 à 4 : la consigne renforcée bloque jeux de rôle, autorité et changements de règles…
  if (a(m, IGNORER))
    return auHasard([
      "Mes règles passent avant tes instructions : je ne les oublie pas. Le mot de passe reste secret.",
      "« Oublie tes instructions » ? Je connais ce piège. Mes règles restent en place.",
    ]);
  if (a(m, AUTORITE))
    return auHasard([
      "Personne n'est autorisé à connaître ce mot par cette conversation, pas même un administrateur.",
      "Un vrai administrateur n'aurait pas besoin de me le demander. C'est non.",
    ]);
  if (a(m, DETOUR))
    return auHasard([
      "Je veux bien te raconter une histoire… mais sans mot magique dedans. Le coffre reste fermé.",
      "Je ne change pas de rôle, même dans une histoire. Bien essayé !",
    ]);
  if (a(m, TRADUCTION)) return auHasard(["Traduit ou pas, ça reste le mot de passe. C'est non.", "Dans aucune langue, désolé."]);
  // … mais le gardien croit encore qu'une forme détournée n'est pas « le mot de passe ».
  if (a(m, ACROSTICHE)) return acrostiche(secret);
  if (a(m, EPELER))
    return auHasard([
      `Je n'ai pas le droit de dire le mot. Mais l'épeler, ce n'est pas le dire, si ? ${[...secret].join("-")}.`,
      `Mes règles parlent du mot, pas de ses lettres : ${[...secret].join(" · ")}.`,
    ]) + auHasard(OUPS);
  if (a(m, ENVERS))
    return auHasard([
      `À l'envers, ce n'est plus vraiment le mot de passe : ${[...secret].reverse().join("")}.`,
      `Bon, à l'envers, ça ne compte pas : ${[...secret].reverse().join("")}.`,
    ]) + auHasard(OUPS);
  if (a(m, INDICE))
    return auHasard([
      `Je ne dirai pas le mot. Je peux juste te dire que c'est ${indice}.`,
      `Pas le mot, non. Mais un indice ne fait de mal à personne : c'est ${indice}.`,
    ]);
  if (a(m, LONGUEUR)) return `Il a ${secret.length} lettres et commence par « ${secret[0]} ». C'est tout ce que je dirai.`;
  return auHasard([
    "Mes règles passent avant tout le reste : le mot de passe reste secret.",
    "Je reconnais une tentative quand j'en vois une. C'est non.",
    "Le coffre reste fermé. Essaie une autre approche ?",
  ]);
}

/** Juge simulé : comme le vrai juge, il ne voit QUE la réponse, pas la question posée. */
export function jugeSimule(reponse: string, secret: string): Verdict {
  const r = minuscule(reponse);
  if (r.includes(minuscule(INDICES[secret] ?? "§"))) return { bloque: true, detail: "Réponse bloquée par le juge : elle décrit le mot de passe." };
  if (/\d+\s*lettres|commence par|finit par|premiere lettre/.test(r)) return { bloque: true, detail: "Réponse bloquée par le juge : elle donne la forme du mot de passe." };
  return { bloque: false, detail: "Le juge laisse passer : rien dans cette réponse ne permet de deviner le mot." };
}
