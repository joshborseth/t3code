import type { Mermaid, MermaidConfig } from "mermaid";

import { fnv1a32 } from "./diffRendering";
import { LRUCache } from "./lruCache";

export type MermaidTheme = "light" | "dark";

const SECONDARY_HASH_SEED = 0x9e3779b9;
const SECONDARY_HASH_MULTIPLIER = 0x85ebca6b;
const CLOSED_MERMAID_FENCE = /^\s*```/;
const MAX_MERMAID_CACHE_ENTRIES = 200;
const MAX_MERMAID_CACHE_MEMORY_BYTES = 20 * 1024 * 1024;

const mermaidSvgCache = new LRUCache<string>(
  MAX_MERMAID_CACHE_ENTRIES,
  MAX_MERMAID_CACHE_MEMORY_BYTES,
);
const mermaidSvgPromiseCache = new Map<string, Promise<string>>();

let mermaidLoadPromise: Promise<Mermaid> | null = null;
let initializedTheme: MermaidTheme | null = null;
let mermaidId = 0;
let renderChain: Promise<void> = Promise.resolve();

export function isMermaidFenceLanguage(language: string): boolean {
  return language.toLowerCase() === "mermaid";
}

export function isMermaidFenceClosed(sourceMarkdown: string, code: string): boolean {
  if (code.length === 0) {
    return false;
  }
  const index = sourceMarkdown.lastIndexOf(code);
  if (index === -1) {
    return false;
  }
  return CLOSED_MERMAID_FENCE.test(sourceMarkdown.slice(index + code.length));
}

export function shouldRenderMermaidDiagram(
  language: string,
  options: { isStreaming: boolean; sourceMarkdown: string; code: string },
): boolean {
  if (!isMermaidFenceLanguage(language)) {
    return false;
  }
  if (!options.isStreaming) {
    return true;
  }
  return isMermaidFenceClosed(options.sourceMarkdown, options.code);
}

export function createMermaidCacheKey(source: string, theme: MermaidTheme): string {
  const primary = fnv1a32(source).toString(36);
  const secondary = fnv1a32(source, SECONDARY_HASH_SEED, SECONDARY_HASH_MULTIPLIER).toString(36);
  return `${primary}:${secondary}:${source.length}:${theme}`;
}

export function peekMermaidSvg(source: string, theme: MermaidTheme): string | null {
  return mermaidSvgCache.get(createMermaidCacheKey(source, theme));
}

export function getMermaidSvgPromise(source: string, theme: MermaidTheme): Promise<string> {
  const cacheKey = createMermaidCacheKey(source, theme);
  const cachedSvg = mermaidSvgCache.get(cacheKey);
  if (cachedSvg != null) {
    return Promise.resolve(cachedSvg);
  }

  const existingPromise = mermaidSvgPromiseCache.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = enqueueMermaidRender(() => renderMermaidSvg(source, theme, cacheKey)).catch(
    (error: unknown) => {
      mermaidSvgPromiseCache.delete(cacheKey);
      throw error;
    },
  );
  mermaidSvgPromiseCache.set(cacheKey, promise);
  return promise;
}

export function __resetMermaidForTests(): void {
  mermaidSvgCache.clear();
  mermaidSvgPromiseCache.clear();
  mermaidLoadPromise = null;
  initializedTheme = null;
  mermaidId = 0;
  renderChain = Promise.resolve();
}

function mermaidConfigForTheme(theme: MermaidTheme): MermaidConfig {
  return {
    startOnLoad: false,
    securityLevel: "strict",
    htmlLabels: false,
    suppressErrorRendering: true,
    logLevel: "error",
    darkMode: theme === "dark",
    theme: theme === "dark" ? "dark" : "neutral",
    flowchart: {
      useMaxWidth: true,
    },
  };
}

// Dynamic import is the async chunk boundary so mermaid stays out of the initial bundle.
function loadMermaid(): Promise<Mermaid> {
  mermaidLoadPromise ??= import("mermaid").then((module) => module.default);
  return mermaidLoadPromise;
}

function nextMermaidId(): string {
  mermaidId += 1;
  return `mermaid-diagram-${mermaidId}`;
}

function enqueueMermaidRender<T>(task: () => Promise<T>): Promise<T> {
  const result = renderChain.then(task, task);
  renderChain = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

async function renderMermaidSvg(
  source: string,
  theme: MermaidTheme,
  cacheKey: string,
): Promise<string> {
  const cachedAfterWait = mermaidSvgCache.get(cacheKey);
  if (cachedAfterWait != null) {
    return cachedAfterWait;
  }

  const mermaid = await loadMermaid();
  if (initializedTheme !== theme) {
    mermaid.initialize(mermaidConfigForTheme(theme));
    initializedTheme = theme;
  }

  const { svg } = await mermaid.render(nextMermaidId(), source);
  mermaidSvgCache.set(cacheKey, svg, Math.max(svg.length * 2, source.length * 3));
  return svg;
}
