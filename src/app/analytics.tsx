"use client";

import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { pathAndCampaign } from "./analytics-url";

function pathOnly<Event extends { url: string }>(event: Event): Event {
  const url = new URL(event.url);

  return { ...event, url: `${url.origin}${url.pathname}` };
}

function withCampaign<Event extends { url: string }>(event: Event): Event {
  return { ...event, url: pathAndCampaign(event.url) };
}

export function SiteAnalytics() {
  if (process.env.NODE_ENV !== "production") return null;

  const served = {
    framework: "next",
    basePath: process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_BASEPATH,
    configString: process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG,
  };

  return (
    <>
      <Analytics beforeSend={withCampaign} {...served} />
      <SpeedInsights beforeSend={pathOnly} {...served} />
    </>
  );
}
