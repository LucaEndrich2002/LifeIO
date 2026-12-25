// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio, cssVariables } from "@/lib/contrast";

const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");
const pairs: [string, string, number][] = [
  ["--foreground", "--background", 4.5],
  ["--card-foreground", "--card", 4.5],
  ["--muted-foreground", "--background", 4.5],
  ["--muted-foreground", "--card", 4.5],
  ["--muted-foreground", "--muted", 4.5],
  ["--primary", "--background", 4.5],
  ["--primary", "--card", 4.5],
  ["--primary-foreground", "--primary", 4.5],
  ["--accent-foreground", "--accent", 4.5],
  ["--success", "--card", 4.5],
  ["--success", "--success-soft", 4.5],
  ["--warning", "--card", 4.5],
  ["--warning", "--warning-soft", 4.5],
  ["--destructive", "--card", 4.5],
  ["--destructive", "--background", 4.5],
  ["--destructive", "--destructive-soft", 4.5],
  ["--input-border", "--card", 3],
  ["--input-border", "--background", 3],
  ["--ring", "--background", 3],
  ["--ring", "--card", 3],
  ["--ring", "--accent", 3],
];
describe.each([":root", ".dark"])("design tokens in %s", (selector) => {
  const vars = cssVariables(css, selector);
  it.each(pairs)("%s on %s reaches %s:1", (fg, bg, min) => {
    expect(vars[fg], fg).toBeDefined();
    expect(vars[bg], bg).toBeDefined();
    expect(contrastRatio(vars[fg]!, vars[bg]!)).toBeGreaterThanOrEqual(min);
  });
});
