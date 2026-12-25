import { describe, expect, it } from "vitest";
import { contrastRatio, cssVariables, relativeLuminance } from "./contrast";

describe("contrast", () => {
  it("computes WCAG luminance and ratio", () => {
    expect(relativeLuminance("#FFFFFF")).toBeCloseTo(1, 5);
    expect(relativeLuminance("#000000")).toBeCloseTo(0, 5);
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 1);
    expect(contrastRatio("#1F5C45", "#FFFFFF")).toBeGreaterThan(7);
  });
  it("reads variables of one selector block", () => {
    const css = ":root { --a: #fff; --b: #000; }\n.dark { --a: #000; }";
    expect(cssVariables(css, ":root")).toEqual({
      "--a": "#fff",
      "--b": "#000",
    });
    expect(cssVariables(css, ".dark")).toEqual({ "--a": "#000" });
  });
});
