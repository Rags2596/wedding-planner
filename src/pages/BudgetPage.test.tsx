import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeWeddingData, renderWithWedding } from "../test/renderWithWedding";
import { BudgetPage } from "./BudgetPage";
import type { BudgetLine } from "../data/types";

const lines: BudgetLine[] = [
  {
    id: "b1",
    category: "Venue",
    vendor: "Hall Co",
    estimated: 20000,
    actual: 18000,
    paid: 5000,
    status: "booked",
  },
  {
    id: "b2",
    category: "Catering",
    vendor: "Feast Folk",
    estimated: 10000,
    actual: 0,
    paid: 0,
    status: "not-started",
  },
];

function rowFor(vendor: string): HTMLElement {
  const row = screen.getByText(vendor).closest("tr");
  if (!row) throw new Error(`no table row for ${vendor}`);
  return row;
}

describe("BudgetPage mobile usability", () => {
  it("opens the edit modal pre-filled when a row is clicked", async () => {
    const user = userEvent.setup();
    renderWithWedding(<BudgetPage />, { data: { budget: lines } });

    const row = rowFor("Hall Co");
    expect(row).toHaveStyle({ cursor: "pointer" });

    await user.click(within(row).getByText("Hall Co"));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Edit line")).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Category/)).toHaveValue("Venue");
    expect(within(dialog).getByLabelText(/Vendor/)).toHaveValue("Hall Co");
  });

  it("row delete button opens only the confirm dialog, not the edit modal", async () => {
    const user = userEvent.setup();
    const r = renderWithWedding(<BudgetPage />, { data: { budget: lines } });

    const row = rowFor("Hall Co");
    const buttons = within(row).getAllByRole("button");
    // last button in the row is the trash button
    await user.click(buttons[buttons.length - 1]);

    expect(screen.getByText("Are you sure?")).toBeInTheDocument();
    expect(screen.queryByText("Edit line")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Category/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(r.getData().budget.map((b) => b.id)).toEqual(["b2"]);
  });

  it("row edit button opens the edit modal exactly once", async () => {
    const user = userEvent.setup();
    renderWithWedding(<BudgetPage />, { data: { budget: lines } });

    const row = rowFor("Hall Co");
    await user.click(within(row).getAllByRole("button")[0]);

    const dialogs = screen.getAllByRole("dialog");
    expect(dialogs).toHaveLength(1);
    expect(within(dialogs[0]).getByLabelText(/Category/)).toHaveValue("Venue");
    expect(screen.queryByText("Are you sure?")).not.toBeInTheDocument();
  });

  it("renders a legend under the category bar with name and estimated amount", () => {
    renderWithWedding(<BudgetPage />, { data: { budget: lines } });

    const legend = screen.getByTestId("budget-legend");
    expect(within(legend).getByText("Venue")).toBeInTheDocument();
    expect(within(legend).getByText("$20,000")).toBeInTheDocument();
    expect(within(legend).getByText("Catering")).toBeInTheDocument();
    expect(within(legend).getByText("$10,000")).toBeInTheDocument();
  });

  it('clamps the "paid so far" fill to 100% when paid exceeds the total budget', () => {
    const { container } = renderWithWedding(<BudgetPage />, {
      data: { budget: lines, budgetTotal: 1000 },
    });

    const fill = container.querySelector<HTMLElement>(".progress-fill");
    expect(fill).not.toBeNull();
    expect(fill?.style.width).toBe("100%");
  });

  it("never renders NaN or Infinity widths when budgetTotal is 0", () => {
    // 0 paid / 0 total -> NaN without a guard
    const zeroPaid = lines.map((l) => ({ ...l, paid: 0 }));
    const first = renderWithWedding(<BudgetPage />, {
      data: makeWeddingData({ budget: zeroPaid, budgetTotal: 0 }),
    });
    expect(first.container.innerHTML).not.toContain("NaN");
    expect(first.container.innerHTML).not.toContain("Infinity");
    expect(first.container.querySelector<HTMLElement>(".progress-fill")?.style.width).toBe("0%");
    first.unmount();

    // positive paid / 0 total -> Infinity without a guard
    const second = renderWithWedding(<BudgetPage />, {
      data: { budget: lines, budgetTotal: 0 },
    });
    expect(second.container.innerHTML).not.toContain("NaN");
    expect(second.container.innerHTML).not.toContain("Infinity");
    expect(second.container.querySelector<HTMLElement>(".progress-fill")?.style.width).toBe("0%");
  });

  it("deletes the line from the edit modal via the confirm flow", async () => {
    const user = userEvent.setup();
    const r = renderWithWedding(<BudgetPage />, { data: { budget: lines } });

    await user.click(screen.getByText("Hall Co"));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    // edit modal closes, confirm dialog appears
    expect(screen.queryByLabelText(/Category/)).not.toBeInTheDocument();
    expect(screen.getByText("Are you sure?")).toBeInTheDocument();
    expect(r.getData().budget).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(r.getData().budget.map((b) => b.id)).toEqual(["b2"]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
