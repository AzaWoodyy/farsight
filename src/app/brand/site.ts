export const SITE = { name: "Farsight", url: "https://askfarsight.com", repo: "https://github.com/AzaWoodyy/farsight" } as const;

export const INDEXNOW_KEY = "563cb08c70a6d425971e43f6e33a044f";

export const absoluteUrl = (path: string) => (path === "/" ? SITE.url : `${SITE.url}${path}`);

export const PALETTE = {
  light: { background: "#fafaf9", foreground: "#1c1917", muted: "#78716c", accent: "#b45309" },
  dark: { background: "#0c0a09", foreground: "#e7e5e4", muted: "#a8a29e", accent: "#f59e0b" },
} as const;
