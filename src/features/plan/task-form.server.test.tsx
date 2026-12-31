// @vitest-environment node
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
// Next.js marks server actions, also bound ones, so React renders a real form.
const saveTask = vi.hoisted(() => {
  const action = Object.assign(async () => ({ status: "success" }), {
    $$FORM_ACTION: () => ({
      name: "save-task",
      method: "POST",
      encType: "multipart/form-data",
      data: null,
    }),
    bind: () => action,
  });
  return action;
});
vi.mock("@/server/task-actions", () => ({ saveTask }));
import { TaskForm } from "./task-form";

it("stays submittable before hydration", () => {
  const html = renderToString(
    <TaskForm
      initial={{
        id: "00000000-0000-4000-8000-000000000001",
        revision: 0,
        operation: "create",
        view: "all",
        status: "open",
        day: "2026-12-31",
        page: 0,
        title: "",
        priority: "normal",
        due_on: "",
      }}
    />,
  );
  expect(html).toContain('method="POST"');
  expect(html).toContain('name="save-task"');
  expect(html).not.toContain("javascript:");
});
