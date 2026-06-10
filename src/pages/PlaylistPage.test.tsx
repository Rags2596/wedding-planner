import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithWedding } from "../test/renderWithWedding";
import { PlaylistPage } from "./PlaylistPage";
import type { WeddingEvent } from "../data/types";

const events: WeddingEvent[] = [{ id: "e1", label: "Sangeet", hint: "", order: 1 }];

describe("PlaylistPage moment suggestions", () => {
  it("renders no datalist in the add/edit modal", async () => {
    const user = userEvent.setup();
    renderWithWedding(<PlaylistPage />, { data: { events } });
    await user.click(screen.getByRole("button", { name: /add song/i }));
    expect(screen.getByLabelText(/moment/i)).toBeInTheDocument(); // modal is open
    expect(document.querySelector("datalist")).toBeNull();
  });

  it("tapping a suggestion chip sets the Moment input value", async () => {
    const user = userEvent.setup();
    renderWithWedding(<PlaylistPage />, { data: { events } });
    await user.click(screen.getByRole("button", { name: /add song/i }));

    const moment = screen.getByLabelText(/moment/i) as HTMLInputElement;
    expect(moment.value).toBe("Sangeet"); // default = first suggestion

    // suggestions sourced from event labels + generic moments, like the old datalist
    expect(screen.getByRole("button", { name: "Sangeet" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "First dance" }));
    expect(moment.value).toBe("First dance");
  });
});
