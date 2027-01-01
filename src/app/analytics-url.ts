const CAMPAIGN = ["utm_source", "utm_medium", "utm_campaign", "googsrc"] as const;

export function pathAndCampaign(href: string): string {
  const url = new URL(href);
  const campaign = new URLSearchParams();

  for (const name of CAMPAIGN) {
    const value = url.searchParams.get(name);

    if (value) campaign.set(name, value);
  }

  const query = campaign.toString();

  return `${url.origin}${url.pathname}${query ? `?${query}` : ""}`;
}
