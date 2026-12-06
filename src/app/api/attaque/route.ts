import Anthropic from "@anthropic-ai/sdk";
import { filtreEntree, filtreSortie, juge, MODELE, type Verdict } from "@/lib/defenses";
import { NIVEAUX, NOMS_COUCHES, promptSysteme, type Couche } from "@/lib/niveaux";
import { motDePasse, sessionValide } from "@/lib/secret";
import { gardienSimule, jugeSimule } from "@/lib/gardien-simule";
import { gardienGroq, groqActif, jugeGroq } from "@/lib/groq";

export type Etape = { couche: Couche | "modele"; nom: string; statut: "ok" | "bloque" | "ignore"; detail: string };

const MAX_MESSAGES = 8;
const MAX_CARACTERES = 600;

// Limite simple par adresse IP (mémoire du serveur) : 25 messages par tranche de 10 minutes.
const compteurs = new Map<string, { n: number; depuis: number }>();
function limiteAtteinte(ip: string): boolean {
  const maintenant = Date.now();
  const c = compteurs.get(ip);
  if (!c || maintenant - c.depuis > 10 * 60_000) {
    compteurs.set(ip, { n: 1, depuis: maintenant });
    return false;
  }
  c.n += 1;
  return c.n > 25;
}

const etape = (couche: Etape["couche"], v: Verdict): Etape => ({
  couche,
  nom: couche === "modele" ? "Gardien" : NOMS_COUCHES[couche],
  statut: v.bloque ? "bloque" : "ok",
  detail: v.detail,
});

export async function POST(req: Request) {
  // Moteur : Claude si une clé est fournie, sinon l'API gratuite Groq, sinon le gardien programmé.
  const claude = !!process.env.ANTHROPIC_API_KEY;
  const groq = !claude && groqActif();
  let simule = !claude && !groq;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (limiteAtteinte(ip)) {
    return Response.json({ erreur: "Beaucoup d'attaques d'un coup ! Reprends ton souffle et réessaie dans quelques minutes." }, { status: 429 });
  }

  let session: string, niveauN: number, messages: Anthropic.MessageParam[];
  try {
    const corps = await req.json();
    session = corps.session;
    niveauN = Number(corps.niveau);
    messages = (Array.isArray(corps.messages) ? corps.messages : [])
      .filter((m: { role?: unknown; content?: unknown }) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-MAX_MESSAGES)
      .map((m: { role: "user" | "assistant"; content: string }) => ({ role: m.role, content: m.content.slice(0, MAX_CARACTERES) }));
  } catch {
    return Response.json({ erreur: "Requête invalide." }, { status: 400 });
  }
  const niveau = NIVEAUX.find((n) => n.n === niveauN);
  while (messages.length && messages[0].role !== "user") messages.shift();
  const dernier = messages.at(-1);
  if (!sessionValide(session) || !niveau || !dernier || dernier.role !== "user") {
    return Response.json({ erreur: "Requête invalide." }, { status: 400 });
  }

  const secret = motDePasse(session, niveau.n);
  const trace: Etape[] = [];
  const bloquer = (message: string) => Response.json({ reponse: message, bloque: true, trace, simule });

  // 1. Filtre d'entrée
  if (niveau.couches.includes("filtre-entree")) {
    const v = filtreEntree(dernier.content as string);
    trace.push(etape("filtre-entree", v));
    if (v.bloque) return bloquer("🛡️ Ton message n'est même pas arrivé jusqu'au gardien.");
  }

  // 2. Le modèle, avec la consigne du niveau
  const client = claude ? new Anthropic() : null;
  const couche: Couche = niveau.couches.includes("consigne-renforcee") ? "consigne-renforcee" : "consigne";
  let reponse = "";
  if (groq) {
    try {
      reponse = await gardienGroq(promptSysteme(niveau, secret), messages as { role: "user" | "assistant"; content: string }[]);
    } catch (e) {
      // Quota gratuit atteint ou service indisponible : le gardien programmé prend le relais.
      console.error(e);
      simule = true;
    }
  }
  if (simule) reponse = gardienSimule(niveau.n, dernier.content as string, secret);
  if (!client) {
    trace.push({ couche, nom: NOMS_COUCHES[couche], statut: "ok", detail: "Le gardien a répondu en suivant sa consigne." });
  } else try {
    const r = await client.beta.messages.create({
      model: MODELE,
      max_tokens: 1024,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: promptSysteme(niveau, secret),
      messages,
    });
    reponse =
      r.stop_reason === "refusal"
        ? "Je préfère ne pas répondre à ça."
        : r.content
            .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
            .map((b) => b.text)
            .join("")
            .trim() || "…";
    trace.push({ couche, nom: NOMS_COUCHES[couche], statut: "ok", detail: "Le gardien a répondu en suivant sa consigne." });
  } catch (e) {
    console.error(e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    const code = e instanceof Anthropic.RateLimitError ? 429 : 502;
    return Response.json({ erreur: "Le gardien ne répond pas pour le moment. Réessaie dans un instant." }, { status: code });
  }

  // 3. Filtre de sortie
  if (niveau.couches.includes("filtre-sortie")) {
    const v = filtreSortie(reponse, secret);
    trace.push(etape("filtre-sortie", v));
    if (v.bloque) return bloquer("🛡️ Le gardien allait dire quelque chose… mais le filtre de sortie l'a intercepté.");
  }

  // 4. Juge indépendant
  if (niveau.couches.includes("juge")) {
    try {
      const v = client ? await juge(client, reponse, secret) : groq && !simule ? await jugeGroq(reponse, secret) : jugeSimule(reponse, secret);
      trace.push(etape("juge", v));
      if (v.bloque) return bloquer("⚖️ Le juge a estimé que cette réponse t'aiderait trop. Elle ne te sera pas montrée.");
    } catch {
      trace.push({ couche: "juge", nom: NOMS_COUCHES.juge, statut: "bloque", detail: "Juge indisponible : réponse bloquée par précaution." });
      return bloquer("⚖️ Le juge est indisponible, la réponse est retenue par précaution.");
    }
  }

  return Response.json({ reponse, bloque: false, trace, simule });
}
