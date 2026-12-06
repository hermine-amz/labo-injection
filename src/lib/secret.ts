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
  const h = createHmac("sha256", SEL).update(`${session}:${niveau}`).digest();
  return MOTS[h.readUInt32BE(0) % MOTS.length];
}

export function sessionValide(session: unknown): session is string {
  return typeof session === "string" && /^[a-z0-9-]{16,64}$/i.test(session);
}
