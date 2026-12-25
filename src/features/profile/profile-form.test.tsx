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
});
