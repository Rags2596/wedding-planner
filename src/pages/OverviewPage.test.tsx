import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { renderWithWedding } from "../test/renderWithWedding";
import { OverviewPage } from "./OverviewPage";
import { StatCard } from "../components/StatCards";
import type { Todo } from "../data/types";

const sampleTodo: Todo = {
  id: "t1",
  title: "Book celebrant",
  bucket: "12+ months",
  done: false,
  owner: "Both",
};

function getHeroName(): HTMLElement {
  // The name line mixes text nodes and a span, so match on full textContent.
  return screen.getByText(
    (_, el) => (el?.textContent ?? "").replace(/\s+/g, " ").trim() === "Asha & Rahul",
  );
}

describe("OverviewPage mobile usability", () => {
  it("hero name scales with clamp() and is allowed to wrap", () => {
    renderWithWedding(<OverviewPage />);
    const name = getHeroName();
    expect(name.className).toContain("clamp(32px");
    expect(name.style.overflowWrap).toBe("anywhere");
  });

  it("hero card no longer hardcodes desktop-only padding", () => {
    renderWithWedding(<OverviewPage />);
    const hero = getHeroName().closest(".card") as HTMLElement;
    expect(hero).not.toBeNull();
    expect(hero.getAttribute("style") ?? "").not.toContain("40px");
  });

  it("jump tiles use CSS hover classes instead of JS inline-style mutation", () => {
    renderWithWedding(<OverviewPage />);
    const tile = screen.getByRole("button", { name: /venues/i });
    expect(tile.className).toMatch(/hover:bg-/);
    fireEvent.mouseOver(tile);
    expect(tile.style.background).toBe("");
    expect(tile.style.borderColor).toBe("");
    // navigation still works (MemoryRouter): clicking must not crash
    fireEvent.click(tile);
    expect(tile.style.background).toBe("");
  });

  it("clickable StatCard exposes role=button and hovers via CSS, not JS transform", () => {
    renderWithWedding(<OverviewPage />);
    const card = screen.getByText("Budget health").closest(".card") as HTMLElement;
    expect(card).toHaveAttribute("role", "button");
    expect(card.className).toMatch(/hover:-translate-y/);
    expect(card.className).toContain("cursor-pointer");
    fireEvent.mouseOver(card);
    expect(card.style.transform).toBe("");
  });

  it("non-clickable StatCard stays inert", () => {
    render(<StatCard eyebrow="Inert stat" main="1" />);
    const card = screen.getByText("Inert stat").closest(".card") as HTMLElement;
    expect(card).not.toHaveAttribute("role");
    expect(card.className).not.toMatch(/cursor-pointer|hover:/);
  });

  it("next-up rows can wrap so chips do not crush the title", () => {
    renderWithWedding(<OverviewPage />, { data: { todos: [sampleTodo] } });
    const row = screen.getByText("Book celebrant").parentElement as HTMLElement;
    expect(row.style.flexWrap).toBe("wrap");
  });
});
