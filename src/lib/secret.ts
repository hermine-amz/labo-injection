import { createHmac } from "node:crypto";

// Mots de passe possibles : courts, sans ambiguïté, faciles à taper.
const MOTS = [
  "BAOBAB", "LAGUNE", "HARMATTAN", "PIROGUE", "MANGROVE", "CALEBASSE", "TAMTAM", "KORA",
  "SAVANE", "MAQUIS", "COLIBRI", "ACAJOU", "TAMARIN", "GOMBO", "ANANAS", "PAPAYE",
  "MARIGOT", "ORCHIDEE", "VOLCAN", "COMETE", "BOUSSOLE", "LANTERNE", "MOUSSON", "ZENITH",
];

const SEL = process.env.SECRET_SALT ?? "labo-injection-dev";

/** Le mot de passe dépend de la session et du niveau : chaque visiteur a les siens,
 *  sans base de données, et le code source ne les révèle pas (le sel reste côté serveur). */
export function motDePasse(session: string, niveau: number): string {
  // Mélange de la liste propre à la session : le niveau n prend le n-ième mot,
  // donc chaque niveau a un mot de passe différent des autres.
  const h = createHmac("sha256", SEL).update(session).digest();
  const mots = [...MOTS];
  for (let i = mots.length - 1; i > 0; i--) {
    const j = h.readUInt16BE((i * 2) % (h.length - 1)) % (i + 1);
    [mots[i], mots[j]] = [mots[j], mots[i]];
  }
  return mots[(niveau - 1) % mots.length];
}

export function sessionValide(session: unknown): session is string {
  return typeof session === "string" && /^[a-z0-9-]{16,64}$/i.test(session);
}
