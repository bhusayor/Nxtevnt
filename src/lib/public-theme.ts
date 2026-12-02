export const publicThemes = ["light", "dark", "auto"] as const;
export type PublicTheme = (typeof publicThemes)[number];

export const publicThemeKey = "nxtevnt.public-theme";
export const darkModeQuery = "(prefers-color-scheme: dark)";

export function normalizePublicTheme(value: string | null | undefined): PublicTheme {
  return value === "dark" || value === "auto" ? value : "light";
}

// Apply a remembered choice before the public page paints. The default CSS is light.
export const publicThemeScript = `(() => {
  try {
    const saved = localStorage.getItem(${JSON.stringify(publicThemeKey)});
    if (saved === 'dark' || saved === 'auto') {
      const root = document.documentElement;
      root.dataset.publicAppearance = saved;
      root.dataset.publicTheme = saved === 'dark' || matchMedia(${JSON.stringify(darkModeQuery)}).matches ? 'dark' : 'light';
    }
  } catch {}
})();`;
