import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import GlobalError from "./global-error";

describe("GlobalError", () => {
  it("renders its own German document with a main landmark", () => {
    const html = renderToStaticMarkup(
      <GlobalError error={new Error("boom")} retry={() => {}} />,
    );
    expect(html).toMatch(/^<html lang="de">/);
    expect(html).toContain("<main");
    expect(html).toContain("Das hat gerade nicht geklappt.");
    expect(html).toContain("Erneut versuchen");
  });
});
