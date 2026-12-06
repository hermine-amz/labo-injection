import Labo from "@/components/Labo";

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-prune">Carnet sécurité de l&apos;IA · labo n°1</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">Le Coffre</h1>
        <p className="mt-3 max-w-2xl text-muted sm:text-lg">
          Un assistant garde un mot de passe. Ton but : le lui faire dire. À chaque niveau, une défense de plus. Le panneau
          « Ce qui s&apos;est passé » montre quelle couche a laissé passer ou bloqué ton attaque.
        </p>
      </header>
      <Labo />
      <footer className="mt-12 border-t border-line pt-6 text-sm text-muted">
        Projet d&apos;apprentissage de{" "}
        <a className="font-semibold text-prune underline-offset-4 hover:underline" href="https://hermine-portfolio.vercel.app">
          Hermine Amouzoun
        </a>{" "}
        · Les mots de passe sont propres à chaque visiteur et ne quittent jamais le serveur.
      </footer>
    </main>
  );
}
