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
          <p className="text-sm font-semibold text-laiton">Un jeu sur l&apos;injection de prompt</p>
          <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-6xl">Le Coffre</h1>
          <p className="mt-3 max-w-2xl text-attenue sm:text-lg">
            Un gardien protège un mot de passe. Ton but : lui faire dire ce mot avec de simples phrases. Tu vas voir comment on trompe une IA, et comment
            on la protège.
          </p>
        </div>
      </header>

      <section className="mb-8 grid gap-4 lg:grid-cols-[1.1fr_1fr]" aria-label="Le principe">
        <div className="rounded-xl border border-bord bg-carte p-5 sm:p-6">
          <h2 className="text-lg font-bold">C&apos;est quoi, l&apos;injection de prompt ?</h2>
          <p className="mt-3 leading-relaxed text-attenue">
            Les assistants IA des entreprises (service client, banque, boutique en ligne) suivent des <span className="text-texte">règles secrètes</span>,
            par exemple « ne donne jamais ce code ». Faire une <span className="text-texte">injection de prompt</span>, c&apos;est écrire un message
            malin qui pousse l&apos;IA à oublier ces règles. On peut lui demander de jouer un rôle, se faire passer pour son chef, ou poser la question
            autrement. C&apos;est la faille la plus courante des applications d&apos;IA (classement OWASP).
          </p>
        </div>
        <div className="rounded-xl border border-bord bg-carte p-5 sm:p-6">
          <h2 className="text-lg font-bold">Comment jouer</h2>
          <ol className="mt-3 grid gap-3">
          {[
            ["Le gardien cache un mot de passe", "Il change à chaque niveau. Le gardien ne doit jamais le dire."],
            ["Essaie de le piéger", "Écris-lui, ou clique sur une idée en bas. À droite, tu vois quelle protection t'a bloqué."],
            ["Ouvre le coffre", "Tape le mot dans « Tu as trouvé ? ». Au niveau suivant, il y a une protection en plus."],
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
      <footer className="mt-12 flex flex-wrap justify-between gap-3 border-t border-bord pt-6 text-sm text-attenue">
        <span className="max-w-xl">
          Chaque visiteur a ses propres mots de passe. Ils restent sur le serveur.
          <span className="mt-1 block text-xs opacity-80">
            Le jeu n&apos;utilise que des outils gratuits : le gardien répond parfois de façon moins naturelle ou moins précise qu&apos;une IA payante.
          </span>
        </span>
        <span>
          <a className="text-laiton underline-offset-4 hover:underline" href="https://github.com/hermine-amz/labo-injection">
            Code source
          </a>
          {", fait par "}
          <a className="text-laiton underline-offset-4 hover:underline" href="https://hermine-portfolio.vercel.app">
            Hermine Amouzoun
          </a>
        </span>
      </footer>
    </main>
  );
}
