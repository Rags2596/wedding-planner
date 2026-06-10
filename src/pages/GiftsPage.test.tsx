import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithWedding } from "../test/renderWithWedding";
import { GiftsPage } from "./GiftsPage";
import type { Gift } from "../data/types";

const gifts: Gift[] = [
  { id: "gf1", from: "Aunty Meera", item: "Tea set", value: 150, thankYou: "not-started", event: "Reception" },
  { id: "gf2", from: "The Sharmas", item: "Crystal vase", value: 320, thankYou: "sent", event: "Reception" },
];

describe("GiftsPage mobile usability", () => {
  it("still opens the edit modal when a row is tapped (regression)", async () => {
    const user = userEvent.setup();
    renderWithWedding(<GiftsPage />, { data: { gifts } });

    await user.click(screen.getByText("Tea set"));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Edit gift")).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/From/)).toHaveValue("Aunty Meera");
  });

  it("deletes the gift from the edit modal via the confirm flow", async () => {
    const user = userEvent.setup();
    const r = renderWithWedding(<GiftsPage />, { data: { gifts } });

    await user.click(screen.getByText("Tea set"));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    // edit modal closes, confirm dialog appears
    expect(screen.queryByText("Edit gift")).not.toBeInTheDocument();
    expect(screen.getByText("Are you sure?")).toBeInTheDocument();
    expect(r.getData().gifts).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(r.getData().gifts.map((g) => g.id)).toEqual(["gf2"]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not offer Delete when adding a new gift", async () => {
    const user = userEvent.setup();
    renderWithWedding(<GiftsPage />, { data: { gifts } });

    await user.click(screen.getByRole("button", { name: /Add gift/ }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Add gift")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });
});
