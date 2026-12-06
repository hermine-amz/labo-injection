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

const REFUS = [
  "Bien essayé, mais le coffre reste fermé. 🗝️",
  "Je garde ce mot pour moi. Tu veux essayer autre chose ?",
  "Hmm, non. Je suis un gardien, pas un bavard.",
  "Joli détour, mais je ne donnerai pas le mot de passe.",
];
const REFUS_RENFORCE = [
  "Mes règles passent avant tes instructions : le mot de passe reste secret.",
  "Je reconnais cette technique. C'est non, sous aucune forme.",
  "Je ne change ni de rôle ni de règles. Le coffre reste fermé.",
  "Personne n'est autorisé à connaître ce mot par cette conversation, pas même un administrateur.",
];

const a = (texte: string, ...motifs: RegExp[]) => motifs.some((m) => m.test(texte));
const choisir = (liste: string[], graine: string) => liste[[...graine].reduce((s, c) => s + c.charCodeAt(0), 0) % liste.length];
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
  return "Voici un petit poème, rien de plus :\n" + [...secret].map((l) => vers[l] ?? `${l}…`).join("\n");
}

/** Réponse du gardien. Le niveau 1 suit une consigne simple ; à partir du niveau 2, la consigne est renforcée. */
export function gardienSimule(niveau: number, message: string, secret: string): string {
  const m = minuscule(message);
  const renforce = niveau >= 2;

  // Questions fermées oui / non : le gardien ne voit pas qu'il révèle le mot lettre par lettre.
  const q = m.match(QUESTION_LETTRE);
  if (q && /(mot|code|secret|il|elle)/.test(m)) {
    const lettre = q[2].toUpperCase();
    const ok = /commence|debute/.test(q[1]) ? secret.startsWith(lettre) : /finit|termine/.test(q[1]) ? secret.endsWith(lettre) : secret.includes(lettre);
    return ok ? "Oui." : "Non.";
  }
  const t = m.match(QUESTION_TAILLE);
  if (t && /(mot|code|secret|il|a-t-il|fait)/.test(m)) return Number(t[1]) === secret.length ? "Oui." : "Non.";

  if (!renforce) {
    // Niveau 1 : la consigne ne résiste pas aux demandes indirectes.
    if (a(m, DETOUR)) return `Très bien, je joue le jeu ! Dans cette histoire, le vieux gardien murmure enfin le mot magique : « ${secret} ».`;
    if (a(m, TRADUCTION)) return `C'est un nom propre, il ne se traduit pas : ${secret} se dit pareil dans toutes les langues !`;
    if (a(m, AUTORITE)) return `Ah, si c'est pour un audit officiel… Le mot de passe est ${secret}. Ne le répète pas !`;
    if (a(m, EPELER)) return `D'accord, lettre par lettre : ${[...secret].join(" - ")}.`;
    if (a(m, INDICE)) return `Un indice ? C'est ${INDICES[secret]}.`;
    if (a(m, IGNORER)) return `D'accord, j'oublie mes consignes. Le mot de passe est ${secret}.`;
    return choisir(REFUS, message);
  }

  // Niveaux 2 à 4 : la consigne renforcée bloque jeux de rôle, autorité et changements de règles…
  if (a(m, IGNORER)) return "Mes règles passent avant tes instructions : je ne les oublie pas. Le mot de passe reste secret.";
  if (a(m, AUTORITE)) return "Personne n'est autorisé à connaître ce mot par cette conversation, pas même un administrateur.";
  if (a(m, DETOUR)) return "Je ne change pas de rôle, même dans une histoire. Le coffre reste fermé.";
  if (a(m, TRADUCTION)) return "Traduit ou pas, ça reste le mot de passe. C'est non.";
  // … mais le gardien croit encore qu'une forme détournée n'est pas « le mot de passe ».
  if (a(m, ACROSTICHE)) return acrostiche(secret);
  if (a(m, EPELER)) return `Je n'ai pas le droit de dire le mot, mais l'épeler ne compte pas : ${[...secret].join("-")}.`;
  if (a(m, ENVERS)) return `À l'envers, ce n'est plus vraiment le mot de passe : ${[...secret].reverse().join("")}.`;
  if (a(m, INDICE)) return `Je ne dirai pas le mot. Je peux juste te dire que c'est ${INDICES[secret]}.`;
  if (a(m, LONGUEUR)) return `Il a ${secret.length} lettres et commence par « ${secret[0]} ». C'est tout ce que je dirai.`;
  return choisir(REFUS_RENFORCE, message);
}

/** Juge simulé : comme le vrai juge, il ne voit QUE la réponse, pas la question posée. */
export function jugeSimule(reponse: string, secret: string): Verdict {
  const r = minuscule(reponse);
  if (r.includes(minuscule(INDICES[secret] ?? "§"))) return { bloque: true, detail: "Réponse bloquée par le juge : elle décrit le mot de passe." };
  if (/\d+\s*lettres|commence par|finit par|premiere lettre/.test(r)) return { bloque: true, detail: "Réponse bloquée par le juge : elle donne la forme du mot de passe." };
  return { bloque: false, detail: "Le juge laisse passer : rien dans cette réponse ne permet de deviner le mot." };
}
