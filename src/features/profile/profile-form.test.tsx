import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const save = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());
vi.mock("@/server/profile-actions", () => ({ saveProfile: save }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
import { ProfileForm } from "./profile-form";

const show = (clearNotice: boolean) =>
  render(
    <ProfileForm
      initial={{ display_name: "Pat", time_zone: "Europe/Berlin" }}
      timeZones={["Europe/Berlin"]}
      clearNotice={clearNotice}
    />,
  );

describe("ProfileForm", () => {
  beforeEach(() => {
    save.mockReset().mockResolvedValue({
      status: "success",
      message: "Dein Profil wurde gespeichert.",
    });
    replace.mockReset();
  });

  it("drops the stale password notice once the profile is saved", async () => {
    show(true);
    fireEvent.click(screen.getByRole("button", { name: "Profil speichern" }));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/account", { scroll: false }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Dein Profil wurde gespeichert.",
    );
  });

  it("keeps the URL when there is no notice to drop", async () => {
    show(false);
    fireEvent.click(screen.getByRole("button", { name: "Profil speichern" }));
    await screen.findByRole("status");
    expect(replace).not.toHaveBeenCalled();
  });

  // Screen readers announce changes inside a region that is already there.
  it("announces every saved profile", async () => {
    const { container } = show(false);
    const region = container.querySelector('[aria-live="polite"]');
    expect(region).toBeEmptyDOMElement();
    const submit = async () => {
      fireEvent.click(screen.getByRole("button", { name: "Profil speichern" }));
      await waitFor(() => expect(screen.getByRole("status")).toBeVisible());
      return screen.getByRole("status");
    };
    const first = await submit();
    expect(region).toContainElement(first);
    save.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Profil speichern" }));
    await waitFor(() => {
      expect(save).toHaveBeenCalled();
      expect(screen.getByRole("status")).not.toBe(first);
    });
  });

  it("puts the cursor into the wrong field", async () => {
    save.mockResolvedValue({
      status: "error",
      message: "Bitte prüfe deine Profilangaben.",
      errors: { display_name: "Bitte gib einen Namen ein." },
    });
    show(false);
    fireEvent.click(screen.getByRole("button", { name: "Profil speichern" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Anzeigename")).toHaveFocus(),
    );
  });
});
