import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithWedding } from "../test/renderWithWedding";
import { OnboardingPage } from "./OnboardingPage";

type User = ReturnType<typeof userEvent.setup>;

/** Drive the wizard from the intro screen to step 3 ("Which ceremonies?"). */
async function goToStep3(user: User) {
  // Step 0 → 1
  await user.click(screen.getByRole("button", { name: /let.s start/i }));

  // Step 1: both partner names are required before Next enables.
  await user.type(screen.getByLabelText(/Partner A/), "Asha");
  await user.type(screen.getByLabelText(/Partner B/), "Rahul");
  await user.click(screen.getByRole("button", { name: "Next →" }));

  // Step 2: a date is required. Open the date picker, use the "Today"
  // shortcut inside the calendar popover, then Apply to close it.
  await user.click(screen.getByText("Select date"));
  await user.click(await screen.findByText("Today"));
  await user.click(screen.getByText("Apply"));
  await user.click(screen.getByRole("button", { name: "Next →" }));

  // Step 3 is on screen.
  expect(
    screen.getByRole("heading", { name: /which ceremonies/i }),
  ).toBeInTheDocument();
}

/**
 * Each selected-event row renders its action buttons as direct children of
 * the row container, so a row is the parent element of its Remove button
 * (view mode) or Save button (rename mode).
 */
function getViewRows(): HTMLElement[] {
  return screen
    .getAllByRole("button", { name: "Remove" })
    .map((b) => b.parentElement as HTMLElement);
}

function getRowByLabel(label: string): HTMLElement {
  const row = getViewRows().find((r) => (r.textContent ?? "").includes(label));
  if (!row) throw new Error(`No selected-event row containing "${label}"`);
  return row;
}

describe("OnboardingPage step 3 — selected event rows on small screens", () => {
  it("(a) view-mode selected rows use flex-wrap so trailing controls can wrap on narrow viewports", async () => {
    const user = userEvent.setup();
    renderWithWedding(<OnboardingPage />);
    await goToStep3(user);

    await user.click(screen.getByRole("button", { name: "Mehendi" }));

    const row = getRowByLabel("Mehendi");
    expect(row.style.display).toBe("flex");
    expect(row.style.flexWrap).toBe("wrap");
    // All four controls are present in the wrapping row.
    expect(within(row).getByRole("button", { name: "↑" })).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "↓" })).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Remove" })).toBeInTheDocument();
  });

  it("(b) rename-mode rows also use flex-wrap so Save/Cancel stay reachable", async () => {
    const user = userEvent.setup();
    renderWithWedding(<OnboardingPage />);
    await goToStep3(user);

    await user.click(screen.getByRole("button", { name: "Mehendi" }));
    await user.click(
      within(getRowByLabel("Mehendi")).getByRole("button", { name: "Edit" }),
    );

    const saveButton = screen.getByRole("button", { name: "Save" });
    const editRow = saveButton.parentElement as HTMLElement;
    expect(editRow.style.display).toBe("flex");
    expect(editRow.style.flexWrap).toBe("wrap");
    expect(
      within(editRow).getByRole("button", { name: "Cancel" }),
    ).toBeInTheDocument();
  });

  it('(c) replaces the bogus "drag order" copy with arrow-based wording', async () => {
    const user = userEvent.setup();
    renderWithWedding(<OnboardingPage />);
    await goToStep3(user);

    // The Selected section (and its caption) only renders once something is picked.
    await user.click(screen.getByRole("button", { name: "Mehendi" }));

    expect(screen.queryByText(/drag order/i)).not.toBeInTheDocument();
    expect(screen.getByText(/use the arrows/i)).toBeInTheDocument();
  });

  it("(d) shows a selected preset's ceremony hint as visible text, not only a title attribute", async () => {
    const user = userEvent.setup();
    renderWithWedding(<OnboardingPage />);
    await goToStep3(user);

    await user.click(screen.getByRole("button", { name: "Mehendi" }));

    // "Henna night" is the Mehendi preset hint. getByText only matches real
    // text nodes, so a title-attribute-only hint would fail this. Scoped to
    // the row because a separate preset pill is also labelled "Henna night".
    const row = getRowByLabel("Mehendi");
    const hint = within(row).getByText("Henna night");
    expect(hint).toBeVisible();
  });

  it("(e) reorder via ↑/↓ and Remove still work after the layout fix", async () => {
    const user = userEvent.setup();
    renderWithWedding(<OnboardingPage />);
    await goToStep3(user);

    await user.click(screen.getByRole("button", { name: "Mehendi" }));
    await user.click(screen.getByRole("button", { name: "Haldi" }));
    await user.click(screen.getByRole("button", { name: "Sangeet" }));

    const labelsInOrder = () =>
      getViewRows().map((r) => {
        const text = r.textContent ?? "";
        return ["Mehendi", "Haldi", "Sangeet"].find((l) => text.includes(l));
      });

    expect(labelsInOrder()).toEqual(["Mehendi", "Haldi", "Sangeet"]);

    // Move Mehendi down one slot.
    await user.click(
      within(getRowByLabel("Mehendi")).getByRole("button", { name: "↓" }),
    );
    expect(labelsInOrder()).toEqual(["Haldi", "Mehendi", "Sangeet"]);

    // Move Sangeet up one slot.
    await user.click(
      within(getRowByLabel("Sangeet")).getByRole("button", { name: "↑" }),
    );
    expect(labelsInOrder()).toEqual(["Haldi", "Sangeet", "Mehendi"]);

    // ↑ on the first row is disabled (no-op affordance).
    expect(
      within(getRowByLabel("Haldi")).getByRole("button", { name: "↑" }),
    ).toBeDisabled();

    // Remove Sangeet entirely.
    await user.click(
      within(getRowByLabel("Sangeet")).getByRole("button", { name: "Remove" }),
    );
    expect(labelsInOrder()).toEqual(["Haldi", "Mehendi"]);
    expect(screen.getByText(/2 selected/i)).toBeInTheDocument();
  });
});
