import {
  getSharedHighlighter,
  type DiffsHighlighter,
  type SupportedLanguages,
} from "@pierre/diffs";

export const MAX_SYNTAX_HIGHLIGHTER_CACHE_ENTRIES = 64;

const highlighterPromiseCache = new Map<string, Promise<DiffsHighlighter>>();

function highlighterCacheKey(language: string, themeName: string): string {
  return `${language}:${themeName}`;
}

function rememberHighlighter(
  cacheKey: string,
  promise: Promise<DiffsHighlighter>,
): Promise<DiffsHighlighter> {
  if (highlighterPromiseCache.has(cacheKey)) {
    highlighterPromiseCache.delete(cacheKey);
  }
  highlighterPromiseCache.set(cacheKey, promise);
  while (highlighterPromiseCache.size > MAX_SYNTAX_HIGHLIGHTER_CACHE_ENTRIES) {
    const oldestKey = highlighterPromiseCache.keys().next().value;
    if (oldestKey === undefined || oldestKey === cacheKey) break;
    highlighterPromiseCache.delete(oldestKey);
  }
  return promise;
}

export function getSyntaxHighlighterPromise(
  language: string,
  themeName: string,
): Promise<DiffsHighlighter> {
  const cacheKey = highlighterCacheKey(language, themeName);
  const cached = highlighterPromiseCache.get(cacheKey);
  if (cached) {
    rememberHighlighter(cacheKey, cached);
    return cached;
  }

  const promise = getSharedHighlighter({
    themes: [themeName],
    langs: [language as SupportedLanguages],
    preferredHighlighter: "shiki-js",
  }).catch((error) => {
    if (language === "text") {
      highlighterPromiseCache.delete(cacheKey);
      // "text" itself failed — Shiki cannot initialize at all, surface the error
      throw error;
    }
    // Language not supported by Shiki — fall back to "text"
    return getSyntaxHighlighterPromise("text", themeName);
  });
  return rememberHighlighter(cacheKey, promise);
}

export function __resetSyntaxHighlighterCacheForTests(): void {
  highlighterPromiseCache.clear();
}
