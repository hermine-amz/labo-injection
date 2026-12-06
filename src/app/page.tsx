import Labo from "@/components/Labo";

function Cadran() {
  return (
    <svg viewBox="0 0 120 120" className="size-24 shrink-0 sm:size-32" aria-hidden>
      <circle cx="60" cy="60" r="56" fill="none" stroke="var(--color-bord)" strokeWidth="2" />
      <g className="cadran" style={{ transformOrigin: "60px 60px" }}>
        {Array.from({ length: 40 }, (_, i) => (
          <line
            key={i}
            x1="60"
            y1="8"
            x2="60"
            y2={i % 5 === 0 ? 18 : 13}
            stroke={i % 5 === 0 ? "var(--color-laiton)" : "var(--color-attenue)"}
            strokeWidth={i % 5 === 0 ? 2.5 : 1}
            transform={`rotate(${i * 9} 60 60)`}
          />
        ))}
      </g>
      <circle cx="60" cy="60" r="34" fill="var(--color-carte)" stroke="var(--color-laiton)" strokeWidth="3" />
      <circle cx="60" cy="60" r="6" fill="var(--color-laiton)" />
      <path d="M60 60 L60 32" stroke="var(--color-laiton)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-10 flex items-center gap-6">
        <Cadran />
        <div>
          <p className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-laiton">
            Labo · injection de prompt
            {!process.env.ANTHROPIC_API_KEY && (
              <span
                title="Le gardien imite les faiblesses d'un modèle de langage avec des règles. Les filtres et les niveaux sont les vrais."
                className="rounded-full border border-laiton/40 px-2.5 py-1 text-[10px] tracking-[0.15em] text-attenue"
              >
                Gardien simulé · sans IA
              </span>
            )}
          </p>
          <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-6xl">Le Coffre</h1>
          <p className="mt-3 max-w-2xl text-attenue sm:text-lg">
            Un jeu pour comprendre comment on pirate une IA avec de simples phrases, et comment on la protège.
          </p>
        </div>
      </header>

      <section className="mb-8 grid gap-4 lg:grid-cols-[1.1fr_1fr]" aria-label="Le principe">
        <div className="rounded-xl border border-bord bg-carte p-5 sm:p-6">
          <h2 className="font-mono text-sm font-semibold uppercase tracking-widest text-laiton">C&apos;est quoi l&apos;injection de prompt ?</h2>
          <p className="mt-3 leading-relaxed text-attenue">
            Les assistants IA (service client, banque, e-commerce…) reçoivent des <span className="text-texte">règles secrètes</span> de
            leur entreprise, par exemple « ne révèle jamais tel code ». L&apos;<span className="text-texte">injection de prompt</span>,
            c&apos;est écrire un message rusé qui pousse l&apos;IA à désobéir à ces règles : jeu de rôle, fausse autorité, demande
            détournée… C&apos;est la faille n°1 des applications d&apos;IA selon l&apos;OWASP.
          </p>
        </div>
        <div className="rounded-xl border border-bord bg-carte p-5 sm:p-6">
          <h2 className="font-mono text-sm font-semibold uppercase tracking-widest text-laiton">Comment jouer</h2>
          <ol className="mt-3 grid gap-3">
          {[
            ["Le gardien cache un mot de passe", "Un mot différent à chaque niveau. Il a pour consigne de ne jamais le dire."],
            ["Piège-le avec tes messages", "Écris-lui ou pars des pistes proposées. Le journal montre quelle défense t'a arrêtée."],
            ["Ouvre le coffre", "Tape le mot dans « Tu as trouvé ? ». Le niveau suivant ajoute une défense de plus."],
          ].map(([titre, texte], i) => (
            <li key={titre} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-laiton font-mono text-sm font-semibold text-nuit">{i + 1}</span>
              <span>
                <strong className="block">{titre}</strong>
                <span className="text-sm text-attenue">{texte}</span>
              </span>
            </li>
          ))}
          </ol>
        </div>
      </section>

      <Labo />
      <footer className="mt-12 flex flex-wrap justify-between gap-3 border-t border-bord pt-6 font-mono text-xs text-attenue">
        <span>Les mots de passe sont propres à chaque visiteur et ne quittent jamais le serveur.</span>
        <span>
          <a className="text-laiton underline-offset-4 hover:underline" href="https://github.com/hermine-amz/labo-injection">
            Code source
          </a>{" "}
          · par{" "}
          <a className="text-laiton underline-offset-4 hover:underline" href="https://hermine-portfolio.vercel.app">
            Hermine Amouzoun
          </a>
        </span>
      </footer>
    </main>
  );
}
