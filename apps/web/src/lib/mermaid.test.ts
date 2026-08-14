import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { mermaidInitialize, mermaidRender } = vi.hoisted(() => ({
  mermaidInitialize: vi.fn(),
  mermaidRender: vi.fn(),
}));

vi.mock("mermaid", () => ({
  default: {
    initialize: mermaidInitialize,
    render: mermaidRender,
  },
}));

import {
  __resetMermaidForTests,
  createMermaidCacheKey,
  getMermaidSvgPromise,
  isMermaidFenceClosed,
  isMermaidFenceLanguage,
  peekMermaidSvg,
  shouldRenderMermaidDiagram,
} from "./mermaid";

beforeEach(() => {
  __resetMermaidForTests();
  mermaidInitialize.mockReset();
  mermaidRender.mockReset();
  mermaidRender.mockResolvedValue({ svg: "<svg data-diagram></svg>" });
});

const mermaidCode = "flowchart TD\n  A --> B";
const closedMermaidMarkdown = "```mermaid\nflowchart TD\n  A --> B\n```";
const truncatedMermaidMarkdown = "```mermaid\nflowchart TD\n  A --> B";

describe("shouldRenderMermaidDiagram", () => {
  it("renders mermaid fences case-insensitively when not streaming", () => {
    expect(isMermaidFenceLanguage("mermaid")).toBe(true);
    expect(isMermaidFenceLanguage("MERMAID")).toBe(true);
    expect(isMermaidFenceLanguage("Mermaid")).toBe(true);
    expect(
      shouldRenderMermaidDiagram("mermaid", {
        isStreaming: false,
        sourceMarkdown: truncatedMermaidMarkdown,
        code: mermaidCode,
      }),
    ).toBe(true);
    expect(
      shouldRenderMermaidDiagram("MERMAID", {
        isStreaming: false,
        sourceMarkdown: truncatedMermaidMarkdown,
        code: mermaidCode,
      }),
    ).toBe(true);
  });

  it("renders a closed mermaid fence while the message is still streaming", () => {
    expect(isMermaidFenceClosed(closedMermaidMarkdown, mermaidCode)).toBe(true);
    expect(
      shouldRenderMermaidDiagram("mermaid", {
        isStreaming: true,
        sourceMarkdown: closedMermaidMarkdown,
        code: mermaidCode,
      }),
    ).toBe(true);
  });

  it("does not render a truncated mermaid fence while streaming", () => {
    expect(isMermaidFenceClosed(truncatedMermaidMarkdown, mermaidCode)).toBe(false);
    expect(
      shouldRenderMermaidDiagram("mermaid", {
        isStreaming: true,
        sourceMarkdown: truncatedMermaidMarkdown,
        code: mermaidCode,
      }),
    ).toBe(false);
  });

  it("does not render mermaid while streaming if the fence source cannot be found", () => {
    expect(isMermaidFenceClosed("no mermaid here", mermaidCode)).toBe(false);
    expect(
      shouldRenderMermaidDiagram("mermaid", {
        isStreaming: true,
        sourceMarkdown: "no mermaid here",
        code: mermaidCode,
      }),
    ).toBe(false);
  });

  it("does not render other languages", () => {
    expect(
      shouldRenderMermaidDiagram("ts", {
        isStreaming: false,
        sourceMarkdown: closedMermaidMarkdown,
        code: mermaidCode,
      }),
    ).toBe(false);
    expect(
      shouldRenderMermaidDiagram("text", {
        isStreaming: false,
        sourceMarkdown: closedMermaidMarkdown,
        code: mermaidCode,
      }),
    ).toBe(false);
    expect(isMermaidFenceLanguage("ts")).toBe(false);
  });
});

describe("createMermaidCacheKey", () => {
  it("does not share cached SVG across different sources of the same length", async () => {
    mermaidRender
      .mockResolvedValueOnce({ svg: "<svg data-a></svg>" })
      .mockResolvedValueOnce({ svg: "<svg data-b></svg>" });

    const sourceA = "flowchart TD\n  A --> X";
    const sourceB = "flowchart TD\n  A --> Y";
    expect(sourceA.length).toBe(sourceB.length);
    expect(createMermaidCacheKey(sourceA, "dark")).not.toBe(createMermaidCacheKey(sourceB, "dark"));

    await getMermaidSvgPromise(sourceA, "dark");
    expect(peekMermaidSvg(sourceA, "dark")).toBe("<svg data-a></svg>");
    expect(peekMermaidSvg(sourceB, "dark")).toBeNull();
  });
});

describe("getMermaidSvgPromise", () => {
  it("caches rendered SVG by source and theme", async () => {
    const source = "flowchart TD\n  A --> B";
    const first = await getMermaidSvgPromise(source, "dark");
    const secondPromise = getMermaidSvgPromise(source, "dark");
    const second = await secondPromise;

    expect(first).toBe("<svg data-diagram></svg>");
    expect(second).toBe(first);
    expect(peekMermaidSvg(source, "dark")).toBe(first);
    expect(mermaidRender).toHaveBeenCalledTimes(1);
    expect(mermaidInitialize).toHaveBeenCalledTimes(1);
    expect(mermaidInitialize).toHaveBeenCalledWith(
      expect.objectContaining({
        startOnLoad: false,
        securityLevel: "strict",
        htmlLabels: false,
        theme: "dark",
        darkMode: true,
      }),
    );
  });

  it("includes theme in the cache key", async () => {
    mermaidRender
      .mockResolvedValueOnce({ svg: "<svg data-dark></svg>" })
      .mockResolvedValueOnce({ svg: "<svg data-light></svg>" });

    const source = "flowchart TD\n  A --> B";
    const dark = await getMermaidSvgPromise(source, "dark");
    const light = await getMermaidSvgPromise(source, "light");

    expect(dark).toBe("<svg data-dark></svg>");
    expect(light).toBe("<svg data-light></svg>");
    expect(mermaidRender).toHaveBeenCalledTimes(2);
    expect(mermaidInitialize).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ theme: "dark", darkMode: true }),
    );
    expect(mermaidInitialize).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ theme: "neutral", darkMode: false }),
    );
  });

  it("keeps rendering after a failed diagram", async () => {
    mermaidRender
      .mockRejectedValueOnce(new Error("Parse error"))
      .mockResolvedValueOnce({ svg: "<svg data-ok></svg>" });

    const invalidSource = "flowchart TD\n  A -->";
    await expect(getMermaidSvgPromise(invalidSource, "dark")).rejects.toThrow("Parse error");
    expect(peekMermaidSvg(invalidSource, "dark")).toBeNull();
    await expect(getMermaidSvgPromise("flowchart TD\n  A --> B", "dark")).resolves.toBe(
      "<svg data-ok></svg>",
    );
    expect(mermaidRender).toHaveBeenCalledTimes(2);
  });

  it("uses CSS-safe diagram ids", async () => {
    await getMermaidSvgPromise("flowchart TD\n  A --> B", "dark");
    expect(mermaidRender).toHaveBeenCalledWith("mermaid-diagram-1", "flowchart TD\n  A --> B");
  });
});
