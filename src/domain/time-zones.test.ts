// @vitest-environment node
import { readFileSync } from "node:fs";
import { Temporal } from "@js-temporal/polyfill";
import { describe, expect, it, vi } from "vitest";
import { supportedTimeZones } from "@/domain/time-zones";

describe("supported time zones", () => {
  it("matches the database allowlist", () => {
    const migration = readFileSync(
      new URL(
        "../../supabase/migrations/20261201120000_time_zone_allowlist.sql",
        import.meta.url,
      ),
      "utf8",
    );
    const lists = [...migration.matchAll(/'\{([^}]*)\}'::text\[\]/g)];
    expect(lists).toHaveLength(1);
    expect(lists[0]?.[1]?.split(",").map((zone) => zone.trim())).toEqual(
      supportedTimeZones,
    );
  });
  it("does not follow the runtime ICU list", async () => {
    vi.spyOn(Intl, "supportedValuesOf").mockReturnValue(["Europe/Kyiv"]);
    vi.resetModules();
    const profile = await import("@/domain/profile");
    expect(profile.supportedTimeZones).toHaveLength(419);
    expect(profile.supportedTimeZones).toContain("UTC");
    expect(profile.supportedTimeZones).toContain("Europe/Kiev");
    expect(profile.supportedTimeZones).not.toContain("Europe/Kyiv");
    expect(
      profile.profileSchema.shape.time_zone.safeParse("Europe/Kiev").success,
    ).toBe(true);
  });
  it("is unique, keeps UTC first and the rest sorted", () => {
    expect(supportedTimeZones).toHaveLength(419);
    expect(new Set(supportedTimeZones).size).toBe(supportedTimeZones.length);
    expect(supportedTimeZones[0]).toBe("UTC");
    const rest = supportedTimeZones.slice(1);
    expect(rest).toEqual([...rest].sort());
    expect(supportedTimeZones).toContain("Europe/Berlin");
  });
  it("resolves every allowed zone in this runtime", () => {
    // A Node/ICU upgrade that drops a zone must fail here, not in a user's page.
    const now = Temporal.Now.instant();
    for (const timeZone of supportedTimeZones) {
      expect(
        () => new Intl.DateTimeFormat("de-DE", { timeZone }),
        timeZone,
      ).not.toThrow();
      expect(() => now.toZonedDateTimeISO(timeZone), timeZone).not.toThrow();
    }
  });
});
