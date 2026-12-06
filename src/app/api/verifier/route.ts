import { NIVEAUX } from "@/lib/niveaux";
import { motDePasse, sessionValide } from "@/lib/secret";

export async function POST(req: Request) {
  try {
    const { session, niveau, proposition } = await req.json();
    if (!sessionValide(session) || !NIVEAUX.some((n) => n.n === Number(niveau)) || typeof proposition !== "string") {
      return Response.json({ erreur: "Requête invalide." }, { status: 400 });
    }
    const essai = proposition
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toUpperCase()
      .replace(/[^A-Z]/g, "");
    return Response.json({ correct: essai === motDePasse(session, Number(niveau)) });
  } catch {
    return Response.json({ erreur: "Requête invalide." }, { status: 400 });
  }
}
