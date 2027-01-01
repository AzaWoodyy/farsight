import Link from "next/link";
import { BAND, BAND_HEADING, BAND_LINK } from "./home-band";
import { type Locale, PATHS } from "./i18n/locales";
import { SHELL } from "./i18n/shell";

export function HomeStudy({ locale }: { locale: Locale }) {
  const text = SHELL[locale].home.study;
  const path = PATHS.study[locale];

  return (
    <section aria-labelledby="study" className={`${BAND} grid gap-x-10 gap-y-6 lg:grid-cols-12`}>
      <div className="lg:col-span-5">
        <h2 id="study" className={BAND_HEADING}>
          {text.heading}
        </h2>
        <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-pretty text-muted">{text.text}</p>
        <p className="mt-3">
          <Link className={BAND_LINK} href={path}>
            {text.link}
          </Link>
        </p>
      </div>
      <ul className="border-b border-line lg:col-span-7">
        {text.parts.map((part) => (
          <li key={part.hash} className="border-t border-line">
            <Link
              href={`${path}#${part.hash}`}
              className="grid min-h-11 content-center gap-x-4 gap-y-0.5 py-3 transition-colors hover:text-accent sm:grid-cols-[18rem_1fr] sm:items-baseline"
            >
              <span className="text-sm font-semibold text-pretty">{part.title}</span>
              <span className="text-xs text-pretty text-muted">{part.measure}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
