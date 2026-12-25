import { expect, type Locator } from "@playwright/test";

/**
 * Tab to the next control. Whether Tab reaches links in WebKit is a system
 * setting (off by default), so there the target gets the focus directly.
 */
export async function tabTo(target: Locator, browserName: string) {
  if (browserName === "webkit") await target.focus();
  else await target.page().keyboard.press("Tab");
  await expect(target).toBeFocused();
}
