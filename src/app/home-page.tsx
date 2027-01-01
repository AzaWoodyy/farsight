import { chatConfigured } from "@/lib/auth/chat-config";
import { AgentConsole, type InitialAnswer } from "./agent-console";
import { jsonLdScript } from "./brand/json-ld";
import { HomeCompetitionHubs } from "./home-competition-hubs";
import { HomeCoverage } from "./home-coverage";
import { HomeExamples } from "./home-examples";
import { HomeProofsView } from "./home-proofs";
import { readProofs } from "./home-proofs-data";
import { HomeStudy } from "./home-study";
import { readFacts } from "./how/facts";
import type { Locale } from "./i18n/locales";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export function HomePage({ locale, initial }: { locale: Locale; initial?: InitialAnswer }) {
  const proofs = readProofs();
  const facts = process.env.HOW_FACTS ? readFacts() : null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(locale) }} />
      <SiteHeader locale={locale} page="home" trail="" chat={chatConfigured()} />
      <main id="main" tabIndex={-1} className="pb-14 outline-none sm:pb-20">
        <AgentConsole
          locale={locale}
          initial={initial}
          proof={proofs && <HomeProofsView locale={locale} proofs={proofs} />}
          coverage={facts && <HomeCoverage locale={locale} facts={facts} />}
          below={
            <>
              <HomeExamples />
              <HomeCompetitionHubs locale={locale} facts={facts} />
              <HomeStudy locale={locale} />
            </>
          }
        />
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
