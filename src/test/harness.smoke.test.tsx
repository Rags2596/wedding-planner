import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithWedding } from "./renderWithWedding";
import { TodosPage } from "../pages/TodosPage";

describe("harness smoke", () => {
  it("renders a page against the mock provider", () => {
    renderWithWedding(<TodosPage />, {
      data: {
        todos: [
          { id: "t1", title: "Book celebrant", bucket: "12+ months", done: false, owner: "Both" },
        ],
      },
    });
    expect(screen.getByText("Book celebrant")).toBeInTheDocument();
  });
});
