import { test } from "@playwright/test";
import { expectAccessible } from "../accessibility";

for (const path of [
  "/",
  "/money",
  "/plan",
  "/goals",
  "/ai",
  "/does-not-exist",
]) {
  test(`${path} has no detectable WCAG A/AA violations in light and dark`, async ({
    page,
  }) => {
    await expectAccessible(page, path);
  });
}
