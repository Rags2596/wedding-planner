import { describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithWedding } from "../test/renderWithWedding";
import { TodosPage } from "./TodosPage";
import type { Todo } from "../data/types";

function todo(overrides: Partial<Todo> = {}): Todo {
  return {
    id: "t1",
    title: "Book celebrant",
    bucket: "12+ months",
    done: false,
    owner: "Both",
    ...overrides,
  };
}

describe("TodosPage mobile usability", () => {
  it("renders a 0% progress fill (never NaN) when there are no todos", () => {
    const { container } = renderWithWedding(<TodosPage />, { data: { todos: [] } });
    const fill = container.querySelector<HTMLElement>(".progress-fill");
    expect(fill).not.toBeNull();
    expect(fill!.getAttribute("style") ?? "").not.toContain("NaN");
    expect(fill!.style.width).toBe("0%");
  });

  it("toggles done via the checkbox without opening the edit modal", () => {
    const view = renderWithWedding(<TodosPage />, { data: { todos: [todo()] } });
    const toggle = screen.getByRole("button", { name: 'Mark "Book celebrant" as done' });
    fireEvent.click(toggle);
    expect(view.getData().todos[0].done).toBe(true);
    expect(screen.queryByText("Edit task")).toBeNull();
  });

  it("gives the done toggle an enlarged hit area around the 20px visual circle", () => {
    renderWithWedding(<TodosPage />, { data: { todos: [todo()] } });
    const toggle = screen.getByRole("button", { name: 'Mark "Book celebrant" as done' });
    // ~12px padding around the 20px circle => >=44px effective target,
    // negative margin keeps the visual footprint at ~20px.
    expect(toggle.className).toContain("p-3");
    expect(toggle.className).toContain("-m-3");
  });

  it("deletes a task through the confirm flow with the migrated destructive button", async () => {
    const user = userEvent.setup();
    const view = renderWithWedding(<TodosPage />, { data: { todos: [todo()] } });
    const del = screen.getByRole("button", { name: 'Delete "Book celebrant"' });
    expect(del.className).not.toContain("btn-danger");
    await user.click(del);
    // delete must not bubble into the card's edit modal
    expect(screen.queryByText("Edit task")).toBeNull();
    expect(screen.getByText('Remove "Book celebrant"?')).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(view.getData().todos).toHaveLength(0);
  });

  it("does not promise dragging in the page copy", () => {
    renderWithWedding(<TodosPage />, { data: { todos: [] } });
    expect(screen.getByText(/tick things off/i)).toBeInTheDocument();
    expect(screen.queryByText(/drag/i)).toBeNull();
  });

  it("stacks kanban buckets vertically below md and keeps the scroll strip at md+", () => {
    const { container } = renderWithWedding(<TodosPage />, { data: { todos: [todo()] } });
    const strip = container.querySelector<HTMLElement>('[class*="md:overflow-x-auto"]');
    expect(strip).not.toBeNull();
    expect(strip!.className).toContain("flex-col");
    expect(strip!.className).toContain("md:flex-row");
    expect(strip!.className).toContain("md:pb-3");
    const columns = Array.from(strip!.children) as HTMLElement[];
    expect(columns).toHaveLength(7); // one per bucket, content preserved
    for (const col of columns) {
      expect(col.className).toContain("md:min-w-[280px]");
      expect(col.className).toContain("md:flex-[1_0_280px]");
    }
  });
});
