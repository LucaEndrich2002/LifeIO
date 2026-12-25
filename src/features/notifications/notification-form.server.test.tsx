// @vitest-environment node
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
// Next.js marks server actions, also bound ones, so React renders a real form.
const serverAction = vi.hoisted(() => (name: string) => {
  const action = Object.assign(async () => ({ status: "success" }), {
    $$FORM_ACTION: () => ({
      name,
      method: "POST",
      encType: "multipart/form-data",
      data: null,
    }),
    bind: () => action,
  });
  return action;
});
vi.mock("@/server/notification-actions", () => ({
  checkNotifications: serverAction("check-action"),
  changeNotificationRead: serverAction("change-action"),
}));
import { NotificationForm } from "./notification-form";

it.each([
  ["check-action", undefined],
  ["change-action", { id: "a", revision: 0, read: false }],
])("bleibt vor der Hydration absendbar: %s", (name, item) => {
  const html = renderToString(
    <NotificationForm query={{ filter: "all", page: 0 }} item={item} />,
  );
  expect(html).toContain('method="POST"');
  expect(html).toContain(`name="${name}"`);
  expect(html).not.toContain("javascript:");
});
