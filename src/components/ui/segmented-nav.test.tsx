import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SegmentedNav } from "./segmented-nav";

describe("SegmentedNav", () => {
  it("marks the current segment", () => {
    render(
      <SegmentedNav
        label="Zielarten"
        items={[
          { href: "/a", label: "Sparziele", current: false },
          { href: "/b", label: "Persönliche Ziele", current: true },
        ]}
      />,
    );
    expect(
      screen.getByRole("navigation", { name: "Zielarten" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Persönliche Ziele" }),
    ).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Sparziele" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("link", { name: "Sparziele" })).toHaveAttribute(
      "href",
      "/a",
    );
    expect(screen.queryByRole("listitem")).toBeNull();
  });
});
