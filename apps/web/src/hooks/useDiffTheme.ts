import { useSyncExternalStore } from "react";

import { useTheme } from "./useTheme";
import { resolveDiffThemeName, type DiffThemeName } from "../lib/diffRendering";
import {
  getThemePreviewAppearance,
  getThemePreviewRevision,
  resolveThemeHalf,
  subscribeToThemePreview,
  THEME_PREVIEW_ID,
  type ThemeAppearance,
} from "../themePalette";

type DiffTheme = { appearance: ThemeAppearance; themeName: DiffThemeName };

let cachedDiffTheme: DiffTheme | null = null;

function rememberDiffTheme(next: DiffTheme): DiffTheme {
  if (
    cachedDiffTheme &&
    cachedDiffTheme.appearance === next.appearance &&
    cachedDiffTheme.themeName === next.themeName
  ) {
    return cachedDiffTheme;
  }
  cachedDiffTheme = next;
  return next;
}

export function useDiffTheme(): DiffTheme {
  const { theme, resolvedTheme, themeHalves } = useTheme();
  useSyncExternalStore(subscribeToThemePreview, getThemePreviewRevision, () => 0);

  const previewAppearance = getThemePreviewAppearance();
  const appearance = previewAppearance ?? resolvedTheme;
  const themeName = previewAppearance
    ? resolveDiffThemeName(THEME_PREVIEW_ID, previewAppearance)
    : resolveDiffThemeName(resolveThemeHalf(theme, themeHalves, resolvedTheme), resolvedTheme);

  return rememberDiffTheme({ appearance, themeName });
}

export function useDiffThemeName(): DiffThemeName {
  return useDiffTheme().themeName;
}
