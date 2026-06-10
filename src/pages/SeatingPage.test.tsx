import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { SeatingPage } from "./SeatingPage";
import { renderWithWedding } from "../test/renderWithWedding";
import type { Guest, SeatingTable } from "../data/types";

/**
 * Reference space constants — the page stores table coordinates in an
 * 880x620 reference space and scales them to the measured canvas width.
 */
const REF_W = 880;
const REF_H = 620;
/** Mocked canvas width: half of REF_W, so the expected scale is exactly 0.5. */
const CANVAS_W = 440;
const SCALE = CANVAS_W / REF_W; // 0.5
const ROUND_SIZE = 100; // unscaled round-table diameter in reference px

function mockCanvasWidth(width: number) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    width,
    height: REF_H * (width / REF_W),
    top: 0,
    left: 0,
    right: width,
    bottom: REF_H * (width / REF_W),
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect);
}

function makeGuest(overrides: Partial<Guest> & { id: string; name: string }): Guest {
  return {
    side: "Bride",
    relation: "Friend",
    rsvp: "yes",
    events: [],
    plusOne: false,
    meal: "veg",
    dietary: "",
    phone: "",
    address: "",
    table: null,
    ...overrides,
  };
}

function makeTable(overrides: Partial<SeatingTable> & { id: number }): SeatingTable {
  return {
    label: `Table ${overrides.id}`,
    shape: "round",
    seats: 8,
    x: 200,
    y: 300,
    ...overrides,
  };
}

/**
 * Find the absolutely-positioned floor-plan element for a table. Prefers the
 * data-testid the touch-enabled implementation exposes, falling back to the
 * pre-implementation DOM structure (label nested two divs deep) so that the
 * red run fails on the *behavioral* assertion rather than on lookup.
 */
function tableEl(id: number, label: string): HTMLElement {
  const byTestId = screen.queryByTestId(`seating-table-${id}`);
  if (byTestId) return byTestId;
  const labelNode = screen.getByText(label);
  const el = labelNode.parentElement?.parentElement;
  if (!(el instanceof HTMLElement)) throw new Error(`floor-plan element for "${label}" not found`);
  return el;
}

function canvasEl(): HTMLElement {
  const byTestId = screen.queryByTestId("seating-canvas");
  if (byTestId) return byTestId;
  const el = screen.getByText(/stage/i).parentElement;
  if (!(el instanceof HTMLElement)) throw new Error("canvas element not found");
  return el;
}

/** Tap = pointerdown + pointerup with no movement. */
function tap(el: HTMLElement) {
  fireEvent.pointerDown(el, { pointerId: 1, clientX: 100, clientY: 100, isPrimary: true });
  fireEvent.pointerUp(el, { pointerId: 1, clientX: 100, clientY: 100, isPrimary: true });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SeatingPage — scaled floor plan", () => {
  it("renders a table at scaled position and size for the measured canvas width", () => {
    mockCanvasWidth(CANVAS_W);
    renderWithWedding(<SeatingPage />, {
      data: { tables: [makeTable({ id: 1, label: "Sweetheart", x: 200, y: 300 })] },
    });

    const el = tableEl(1, "Sweetheart");
    const scaledSize = ROUND_SIZE * SCALE; // 50
    expect(el).toHaveStyle({
      left: `${200 * SCALE - scaledSize / 2}px`, // 75px
      top: `${300 * SCALE - scaledSize / 2}px`, // 125px
      width: `${scaledSize}px`,
      height: `${scaledSize}px`,
    });
  });

  it("scales the canvas height with the measured width", () => {
    mockCanvasWidth(CANVAS_W);
    renderWithWedding(<SeatingPage />, { data: { tables: [] } });
    expect(canvasEl()).toHaveStyle({ height: `${REF_H * SCALE}px` }); // 310px
  });

  it("clamps a legacy off-canvas table (x=2000) into the visible canvas", () => {
    mockCanvasWidth(CANVAS_W);
    renderWithWedding(<SeatingPage />, {
      data: { tables: [makeTable({ id: 1, label: "Lost table", x: 2000, y: 300 })] },
    });

    const el = tableEl(1, "Lost table");
    const scaledSize = ROUND_SIZE * SCALE;
    // clampToRef with margin 40 pins the center to REF_W - 40 = 840.
    const expectedLeft = 840 * SCALE - scaledSize / 2; // 395px
    expect(el).toHaveStyle({ left: `${expectedLeft}px` });
    const left = parseFloat(el.style.left);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(left).toBeLessThan(CANVAS_W);
  });

  it("spawns new tables at the center of reference space", () => {
    mockCanvasWidth(CANVAS_W);
    const view = renderWithWedding(<SeatingPage />, { data: { tables: [] } });

    fireEvent.click(screen.getByRole("button", { name: "Round" }));

    const tables = view.getData().tables;
    expect(tables).toHaveLength(1);
    expect(tables[0].x).toBe(REF_W / 2);
    expect(tables[0].y).toBe(REF_H / 2);
  });
});

describe("SeatingPage — tap-to-assign", () => {
  it("tap a guest, then tap a table, assigns the guest to that table", () => {
    mockCanvasWidth(CANVAS_W);
    const view = renderWithWedding(<SeatingPage />, {
      data: {
        tables: [makeTable({ id: 1, label: "Table 1" })],
        guests: [makeGuest({ id: "g1", name: "Priya Sharma" })],
      },
    });

    fireEvent.click(screen.getByText("Priya Sharma"));
    // Visible indication that a guest is armed for assignment.
    expect(screen.getByText(/now tap a table/i)).toBeInTheDocument();

    tap(tableEl(1, "Table 1"));

    expect(view.getData().guests.find((g) => g.id === "g1")?.table).toBe(1);
    // Selection cleared after assigning.
    expect(screen.queryByText(/now tap a table/i)).not.toBeInTheDocument();
  });

  it("tapping the selected guest again deselects them", () => {
    mockCanvasWidth(CANVAS_W);
    const view = renderWithWedding(<SeatingPage />, {
      data: {
        tables: [makeTable({ id: 1, label: "Table 1" })],
        guests: [makeGuest({ id: "g1", name: "Priya Sharma" })],
      },
    });

    fireEvent.click(screen.getByText("Priya Sharma"));
    expect(screen.getByText(/now tap a table/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText("Priya Sharma"));
    expect(screen.queryByText(/now tap a table/i)).not.toBeInTheDocument();

    // With no guest armed, tapping a table just selects it — no assignment.
    tap(tableEl(1, "Table 1"));
    expect(view.getData().guests.find((g) => g.id === "g1")?.table).toBeNull();
  });

  it("keeps the HTML5 drag-and-drop assignment path working", () => {
    mockCanvasWidth(CANVAS_W);
    const view = renderWithWedding(<SeatingPage />, {
      data: {
        tables: [makeTable({ id: 1, label: "Table 1" })],
        guests: [makeGuest({ id: "g1", name: "Priya Sharma" })],
      },
    });

    const row = screen.getByText("Priya Sharma");
    fireEvent.dragStart(row);
    fireEvent.drop(tableEl(1, "Table 1"));

    expect(view.getData().guests.find((g) => g.id === "g1")?.table).toBe(1);
  });
});

describe("SeatingPage — add-guest picker", () => {
  it("assigns the chosen unseated guest to the selected table", () => {
    mockCanvasWidth(CANVAS_W);
    const view = renderWithWedding(<SeatingPage />, {
      data: {
        tables: [makeTable({ id: 1, label: "Table 1" })],
        guests: [
          makeGuest({ id: "g1", name: "Priya Sharma" }),
          makeGuest({ id: "g2", name: "Rohan Mehta" }),
        ],
      },
    });

    tap(tableEl(1, "Table 1")); // open the table editor panel

    const picker = screen.getByRole("combobox", { name: /add guest/i });
    fireEvent.change(picker, { target: { value: "g2" } });
    fireEvent.click(screen.getByRole("button", { name: /add to table/i }));

    expect(view.getData().guests.find((g) => g.id === "g2")?.table).toBe(1);
    expect(view.getData().guests.find((g) => g.id === "g1")?.table).toBeNull();
  });

  it("hides the picker when there are no unseated guests", () => {
    mockCanvasWidth(CANVAS_W);
    renderWithWedding(<SeatingPage />, {
      data: {
        tables: [makeTable({ id: 1, label: "Table 1" })],
        guests: [makeGuest({ id: "g1", name: "Priya Sharma", table: 1 })],
      },
    });

    tap(tableEl(1, "Table 1"));
    expect(screen.getByText("Selected")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: /add guest/i })).not.toBeInTheDocument();
  });
});

describe("SeatingPage — pointer drag", () => {
  it("moves a table in reference space and persists exactly once on pointerup", () => {
    mockCanvasWidth(CANVAS_W);
    const view = renderWithWedding(<SeatingPage />, {
      data: { tables: [makeTable({ id: 1, label: "Table 1", x: 400, y: 300 })] },
    });

    const el = tableEl(1, "Table 1");
    fireEvent.pointerDown(el, { pointerId: 1, clientX: 200, clientY: 150, isPrimary: true });
    fireEvent.pointerMove(el, { pointerId: 1, clientX: 260, clientY: 190, isPrimary: true });

    // Mid-drag: local-only movement, nothing persisted yet.
    expect(view.getData().tables[0].x).toBe(400);
    expect(view.getData().tables[0].y).toBe(300);

    fireEvent.pointerMove(el, { pointerId: 1, clientX: 270, clientY: 200, isPrimary: true });
    expect(view.getData().tables[0].x).toBe(400);

    fireEvent.pointerUp(el, { pointerId: 1, clientX: 270, clientY: 200, isPrimary: true });

    // Screen delta (70, 50) at scale 0.5 → reference delta (140, 100).
    expect(view.getData().tables[0].x).toBe(540);
    expect(view.getData().tables[0].y).toBe(400);

    // No further writes after the drag has ended.
    const after = view.getData().tables;
    fireEvent.pointerMove(el, { pointerId: 1, clientX: 300, clientY: 240, isPrimary: true });
    fireEvent.pointerUp(el, { pointerId: 1, clientX: 300, clientY: 240, isPrimary: true });
    expect(view.getData().tables[0].x).toBe(540);
    expect(view.getData().tables[0].y).toBe(400);
    expect(view.getData().tables).toBe(after);
  });

  it("a drag does not open the table editor, a tap does", () => {
    mockCanvasWidth(CANVAS_W);
    const view = renderWithWedding(<SeatingPage />, {
      data: { tables: [makeTable({ id: 1, label: "Table 1", x: 400, y: 300 })] },
    });

    const el = tableEl(1, "Table 1");

    // Movement past the threshold = drag, not a tap.
    fireEvent.pointerDown(el, { pointerId: 1, clientX: 200, clientY: 150, isPrimary: true });
    fireEvent.pointerMove(el, { pointerId: 1, clientX: 230, clientY: 150, isPrimary: true });
    fireEvent.pointerUp(el, { pointerId: 1, clientX: 230, clientY: 150, isPrimary: true });
    expect(screen.queryByText("Selected")).not.toBeInTheDocument();
    expect(view.getData().tables[0].x).not.toBe(400);
  });

  it("a tap (movement under the ~6px threshold) selects the table without moving it", () => {
    mockCanvasWidth(CANVAS_W);
    const view = renderWithWedding(<SeatingPage />, {
      data: { tables: [makeTable({ id: 1, label: "Table 1", x: 400, y: 300 })] },
    });

    const el = tableEl(1, "Table 1");
    fireEvent.pointerDown(el, { pointerId: 1, clientX: 200, clientY: 150, isPrimary: true });
    fireEvent.pointerMove(el, { pointerId: 1, clientX: 202, clientY: 151, isPrimary: true });
    fireEvent.pointerUp(el, { pointerId: 1, clientX: 202, clientY: 151, isPrimary: true });

    expect(screen.getByText("Selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /remove table/i })).toBeInTheDocument();
    expect(view.getData().tables[0].x).toBe(400);
    expect(view.getData().tables[0].y).toBe(300);
  });

  it("table elements opt out of browser touch gestures (touch-action: none)", () => {
    mockCanvasWidth(CANVAS_W);
    renderWithWedding(<SeatingPage />, {
      data: { tables: [makeTable({ id: 1, label: "Table 1" })] },
    });
    expect(tableEl(1, "Table 1").style.touchAction).toBe("none");
  });
});

describe("SeatingPage — copy", () => {
  it("uses modality-neutral instructions", () => {
    mockCanvasWidth(CANVAS_W);
    renderWithWedding(<SeatingPage />, {
      data: { tables: [makeTable({ id: 1, label: "Table 1" })] },
    });

    expect(screen.getByText(/tap a guest, then tap a table/i)).toBeInTheDocument();
    expect(screen.queryByText(/drag the table body/i)).not.toBeInTheDocument();

    // Selected-table empty state no longer assumes a side-by-side drag layout.
    tap(tableEl(1, "Table 1"));
    expect(screen.queryByText(/drop guests from the list →/i)).not.toBeInTheDocument();
  });
});
