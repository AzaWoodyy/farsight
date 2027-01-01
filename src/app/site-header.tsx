import Link from "next/link";
import { HomeLink } from "./home-link";
import { LANG_SWITCH_ATTR } from "./i18n/arrival";
import { LocaleLink } from "./i18n/locale-link";
import { CHAT_PATHS, isPublic, LOCALE_NAME, LOCALES, type Locale, type PageKey, PATHS } from "./i18n/locales";
import { SHELL } from "./i18n/shell";
import { ThemeToggle } from "./theme-toggle";

const NAV_PAGES = ["competitions", "study", "compare", "how"] as const;

const NAV_LINK = "press inline-flex min-h-11 items-center hover:text-accent sm:pointer-fine:min-h-8";

export function SiteHeader({
  locale,
  page,
  trail,
  chat = false,
  switchTo,
}: {
  locale: Locale;
  page: PageKey;
  trail: string;
  chat?: boolean;
  switchTo?: Record<Locale, string>;
}) {
  const shell = SHELL[locale];
  const showTrail = Boolean(trail) && !NAV_PAGES.some((key) => key === page);

  return (
    <header className="flex flex-wrap items-center gap-x-3 pt-4 text-xs sm:pt-7 lg:gap-x-7">
      <div className="mr-auto flex items-center gap-3">
        <HomeLink href={PATHS.home[locale]} label={shell.homeLabel} />
        {showTrail && <span className="hidden text-muted xl:inline">~/ {trail}</span>}
      </div>
      <nav
        aria-label={shell.nav.label}
        className="order-last flex basis-full flex-wrap justify-between gap-x-2.5 text-muted sm:justify-start sm:gap-x-6 lg:order-none lg:basis-auto lg:gap-x-7"
      >
        {NAV_PAGES.map((key) => {
          const active = page === key;

          return (
            <Link
              key={key}
              href={PATHS[key][locale]}
              aria-current={active ? "page" : undefined}
              className={`${NAV_LINK} ${active ? "font-medium text-foreground underline decoration-accent underline-offset-4" : ""}`}
            >
              {shell.nav[key]}
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center gap-1.5 sm:gap-2">
        {chat && (
          <a
            href={CHAT_PATHS[locale]}
            className="press inline-flex min-h-11 shrink-0 items-center gap-1.5 border border-line px-2.5 text-xs hover:border-accent hover:text-accent sm:gap-2 sm:px-3 sm:pointer-fine:min-h-8"
          >
            <span className="max-[359px]:hidden sm:hidden">{shell.chat.short}</span>
            <span className="hidden sm:inline">{shell.chat.label}</span>
            <span className="text-accent">{shell.chat.stage}</span>
          </a>
        )}
        <LocaleSwitch locale={locale} page={page} switchTo={switchTo} />
        <ThemeToggle toLight={shell.theme.toLight} toDark={shell.theme.toDark} />
      </div>
    </header>
  );
}

function LocaleSwitch({ locale, page, switchTo }: { locale: Locale; page: PageKey; switchTo?: Record<Locale, string> }) {
  return LOCALES.filter((other) => other !== locale && isPublic(other)).map((other) => (
    <LocaleLink
      key={other}
      href={switchTo?.[other] ?? PATHS[page][other]}
      carryQuestion={page === "home" && !switchTo}
      hrefLang={other}
      lang={other}
      aria-label={LOCALE_NAME[other]}
      title={LOCALE_NAME[other]}
      {...{ [LANG_SWITCH_ATTR]: "" }}
      className="press inline-flex size-11 shrink-0 items-center justify-center border border-line text-xs text-muted uppercase hover:border-accent hover:text-accent sm:pointer-fine:size-8"
    >
      {other}
    </LocaleLink>
  ));
}
