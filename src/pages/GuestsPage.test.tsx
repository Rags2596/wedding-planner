import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithWedding } from "../test/renderWithWedding";
import { GuestsPage } from "./GuestsPage";
import type { Guest } from "../data/types";

function guest(overrides: Partial<Guest> & { id: string; name: string }): Guest {
  return {
    side: "Bride",
    relation: "Cousin",
    rsvp: "yes",
    events: [],
    plusOne: false,
    meal: "veg",
    dietary: "",
    phone: "",
    address: "Brisbane",
    table: null,
    ...overrides,
  };
}

const guests: Guest[] = [
  guest({ id: "g1", name: "Priya Nair" }),
  guest({ id: "g2", name: "Tom Hutchinson", side: "Groom" }),
];

describe("GuestsPage mobile usability", () => {
  it("deletes the guest from the edit modal via the confirm flow", async () => {
    const user = userEvent.setup();
    const r = renderWithWedding(<GuestsPage />, { data: { guests } });

    // tap the row to open the edit modal
    await user.click(screen.getByText("Priya Nair"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Edit guest")).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Name/)).toHaveValue("Priya Nair");

    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    // edit modal closes, confirm dialog appears
    expect(screen.queryByText("Edit guest")).not.toBeInTheDocument();
    expect(screen.getByText("Are you sure?")).toBeInTheDocument();
    expect(r.getData().guests).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(r.getData().guests.map((g) => g.id)).toEqual(["g2"]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not offer Delete when adding a new guest", async () => {
    const user = userEvent.setup();
    renderWithWedding(<GuestsPage />, { data: { guests } });

    await user.click(screen.getByRole("button", { name: /Add guest/ }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Add guest")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("keeps the table trash button working from the row", async () => {
    const user = userEvent.setup();
    const r = renderWithWedding(<GuestsPage />, { data: { guests } });

    const row = screen.getByText("Tom Hutchinson").closest("tr");
    if (!row) throw new Error("row not found");
    await user.click(within(row).getByRole("button"));

    // trash opens only the confirm dialog, not the edit modal
    expect(screen.queryByText("Edit guest")).not.toBeInTheDocument();
    expect(screen.getByText("Are you sure?")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(r.getData().guests.map((g) => g.id)).toEqual(["g1"]);
  });
});
