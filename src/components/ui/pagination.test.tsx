import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Pagination } from "./pagination";

describe("Pagination", () => {
  it("renders counter and next link on first page", () => {
    render(
      <Pagination
        label="Sparziele Seiten"
        page={0}
        count={26}
        unit="Ziele"
        href={(p) => `/g?page=${p}`}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Sparziele Seiten" });
    expect(nav).toHaveTextContent("Seite 1 · 26 Ziele");
    expect(screen.getByRole("link", { name: "Nächste Seite" })).toHaveAttribute(
      "href",
      "/g?page=1",
    );
    expect(screen.queryByRole("link", { name: "Vorherige Seite" })).toBeNull();
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("renders nothing for a single page", () => {
    const { container } = render(
      <Pagination
        label="x"
        page={0}
        count={10}
        unit="Ziele"
        href={() => "/"}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("supports custom labels and page size", () => {
    render(
      <Pagination
        label="KI-Zielseiten"
        page={1}
        count={7}
        pageSize={6}
        unit="Ziele"
        nextLabel="Nächste Zielseite"
        previousLabel="Vorherige Zielseite"
        firstLabel="Zur ersten Zielseite"
        href={(p) => `/ai?page=${p}`}
      />,
    );
    expect(
      screen.getByRole("link", { name: "Vorherige Zielseite" }),
    ).toHaveAttribute("href", "/ai?page=0");
    expect(
      screen.getByRole("link", { name: "Zur ersten Zielseite" }),
    ).toHaveAttribute("href", "/ai?page=0");
    expect(
      screen.queryByRole("link", { name: "Nächste Zielseite" }),
    ).toBeNull();
  });
});
