"use client";

import * as Select from "@radix-ui/react-select";
import { useSyncExternalStore } from "react";
import { Check, CircleHalf, Moon, Sun } from "@/components/ui/icons";
import { darkModeQuery, normalizePublicTheme, publicThemeKey, publicThemes, type PublicTheme } from "@/lib/public-theme";
import styles from "./landing.module.css";

const appearanceChanged = "nxtevnt:public-theme-change";
const options = {
  light: { label: "Light", icon: Sun },
  dark: { label: "Dark", icon: Moon },
  auto: { label: "Auto", icon: CircleHalf },
};

function readAppearance() {
  return normalizePublicTheme(document.documentElement.dataset.publicAppearance);
}

function applyAppearance(theme: PublicTheme, systemDark = window.matchMedia(darkModeQuery).matches) {
  const { dataset } = document.documentElement;
  dataset.publicAppearance = theme;
  dataset.publicTheme = theme === "dark" || (theme === "auto" && systemDark) ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(darkModeQuery);
  const syncSystem = () => {
    if (readAppearance() === "auto") applyAppearance("auto", media.matches);
  };
  const syncStorage = (event: StorageEvent) => {
    if (event.key !== publicThemeKey && event.key !== null) return;
    if (event.storageArea !== window.localStorage) return;
    applyAppearance(normalizePublicTheme(event.newValue), media.matches);
    onChange();
  };
  syncSystem();
  media.addEventListener("change", syncSystem);
  window.addEventListener("storage", syncStorage);
  window.addEventListener(appearanceChanged, onChange);
  return () => {
    media.removeEventListener("change", syncSystem);
    window.removeEventListener("storage", syncStorage);
    window.removeEventListener(appearanceChanged, onChange);
  };
}

function chooseAppearance(value: string) {
  const theme = normalizePublicTheme(value);
  applyAppearance(theme);
  try { window.localStorage.setItem(publicThemeKey, theme); }
  catch { /* Apply the preference for this visit when storage is unavailable. */ }
  window.dispatchEvent(new Event(appearanceChanged));
}

export function PublicThemeMenu({ onOpen }: { onOpen: () => void }) {
  const theme = useSyncExternalStore(subscribe, readAppearance, (): PublicTheme => "light");
  const { icon: CurrentIcon, label } = options[theme];
  return <Select.Root value={theme} onValueChange={chooseAppearance} onOpenChange={open => { if (open) onOpen(); }}>
    <Select.Trigger type="button" aria-label={`Appearance: ${label}`} title="Change appearance" className={styles.themeTrigger}>
      <Select.Value><CurrentIcon aria-hidden="true" /></Select.Value>
    </Select.Trigger>
    <Select.Portal>
      <Select.Content position="popper" align="end" sideOffset={8} collisionPadding={12} className={styles.themeMenu}>
        <Select.Viewport>
          {publicThemes.map(value => {
            const { icon: Icon, label } = options[value];
            return <Select.Item value={value} key={value} className={styles.themeOption}>
              <Icon aria-hidden="true" />
              <Select.ItemText>{label}</Select.ItemText>
              <Select.ItemIndicator><Check aria-hidden="true" /></Select.ItemIndicator>
            </Select.Item>;
          })}
        </Select.Viewport>
      </Select.Content>
    </Select.Portal>
  </Select.Root>;
}
