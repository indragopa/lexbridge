import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About the practice',
};

export default function AboutPage() {
  return (
    <div>
      <section className="border-b border-navy-100 bg-white">
        <div className="container-page py-14">
          <p className="eyebrow">About</p>
          <h1 className="h-serif mt-3 max-w-3xl text-4xl leading-tight">
            A legal professional dedicated to careful research and clear writing.
          </h1>
        </div>
      </section>

      <section className="container-page grid gap-12 py-16 lg:grid-cols-[1.4fr_1fr]">
        <div className="prose-legal">
          <h2>Background and approach</h2>
          <p>
            LexBridge Legal Services is the independent practice of Arjun Mehta, a legal
            professional with over a decade of experience across litigation support, academic
            legal writing and research consultancy. The practice was built around a simple
            observation: clients rarely need a law firm for research and drafting work. They
            need one careful, experienced professional who answers messages, meets deadlines and
            writes well.
          </p>
          <p>
            The practice serves law students preparing for moot court competitions, scholars
            writing dissertations and papers, authors working on legal books, and practitioners
            who need a second pair of hands for research memos and drafting. Work is undertaken
            only after the brief is clear, and every engagement is handled in confidence.
          </p>
          <h2>How the work is done</h2>
          <ul>
            <li>
              <strong>Briefing.</strong> Every engagement starts with a written brief and, where
              useful, the documents you already have. Unclear briefs get clarifying questions,
              not assumptions.
            </li>
            <li>
              <strong>Research.</strong> Sources are drawn from statutes, case law, journals and
              commentaries, and every proposition is supported by an authority you can verify.
            </li>
            <li>
              <strong>Drafting.</strong> Structure comes first, then language. Drafts are
              delivered for review before anything is finalised.
            </li>
            <li>
              <strong>Revision.</strong> Reasonable revision rounds are part of every
              engagement, tracked through the platform so nothing is lost.
            </li>
          </ul>
          <h2>Values</h2>
          <p>
            Confidentiality, accuracy and deadlines. Client documents are accessible only to the
            client and the practice, files are versioned, and every payment is invoiced and
            receipted. If a deadline cannot be met to the required standard, you will hear it
            early, not the day before.
          </p>
        </div>

        <aside className="space-y-6">
          <div className="card card-pad">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/about-columns.jpg"
              alt="Classical courthouse columns in morning light"
              className="mb-5 w-full rounded-md"
            />
            <h2 className="h-serif text-lg">Arjun Mehta</h2>
            <p className="mt-1 text-sm text-navy-500">
              Legal researcher, drafter and academic writer. Bengaluru, India.
            </p>
            <p className="mt-3 text-sm leading-6 text-navy-700">
              Ten plus years of experience supporting litigation teams, moot court squads and
              academic authors. Comfortable with Indian and comparative sources, and with
              citation styles including ILI, Bluebook and OSCOLA.
            </p>
          </div>
          <div className="card card-pad bg-navy-950 border-navy-900">
            <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-gold-500">
              Ready to work together?
            </h3>
            <p className="mt-3 text-sm leading-6 text-navy-200">
              Create an account, send your brief and receive a confirmation with a plan and a
              quote.
            </p>
            <a href="/signup" className="btn-gold mt-5 w-full">
              Create an account
            </a>
          </div>
        </aside>
      </section>
    </div>
  );
}
