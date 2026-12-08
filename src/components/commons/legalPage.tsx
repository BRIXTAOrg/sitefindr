export type LegalSection = { title: string; body?: string; items?: string[] };

export default function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: LegalSection[] }) {
  return (
    <div className="bg-space text-white">
      <section className="relative isolate overflow-hidden border-b border-white/10 py-16">
        <div className="sm-stars absolute inset-0 -z-20" />
        <div className="arch-grid absolute inset-0 -z-10 opacity-60" />
        <div className="mx-auto max-w-3xl px-6">
          <p className="text-sm font-semibold text-brixta-accent">Legal</p>
          <h1 className="mt-2 font-sans text-3xl font-semibold md:text-4xl">{title}</h1>
          <p className="mt-3 text-sm text-white/60">Last updated: {updated}</p>
        </div>
      </section>
      <article className="mx-auto max-w-3xl space-y-8 px-6 py-14">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="font-sans text-xl font-semibold">{s.title}</h2>
            {s.body && <p className="mt-2 leading-relaxed text-white/70">{s.body}</p>}
            {s.items && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-white/70">
                {s.items.map((i) => <li key={i}>{i}</li>)}
              </ul>
            )}
          </section>
        ))}
      </article>
    </div>
  );
}