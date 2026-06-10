import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { renderWithWedding } from "../test/renderWithWedding";
import { InspirationPage } from "./InspirationPage";
import type { InspirationPin } from "../data/types";

/**
 * The board stores pin coordinates in a fixed reference space (REF_W = 1100,
 * REF_H = 720) and scales them uniformly to the actual canvas width. We mock
 * the canvas at 550px wide so the scale factor is exactly 0.5 — every screen
 * coordinate is half its reference value, which keeps the math legible.
 */
const CANVAS_W = 550;
const SCALE = 0.5;
const REF_W = 1100;
const REF_H = 720;

function mockCanvasRect() {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: CANVAS_W,
    bottom: REF_H * SCALE,
    width: CANVAS_W,
    height: REF_H * SCALE,
    toJSON: () => ({}),
  } as DOMRect);
}

function makePin(overrides: Partial<InspirationPin> = {}): InspirationPin {
  return {
    id: "p1",
    color: "#f6d9d6",
    note: "",
    tag: "Decor",
    x: 400,
    y: 300,
    width: 200,
    height: 160,
    rotation: 0,
    ...overrides,
  };
}

/** Image pin whose note only ever renders inside the lightbox modal. */
function makeImagePin(overrides: Partial<InspirationPin> = {}): InspirationPin {
  return makePin({
    note: "Golden hour",
    image: "https://example.com/x.jpg",
    ...overrides,
  });
}

function pointerDown(el: Element, x: number, y: number) {
  fireEvent.pointerDown(el, {
    pointerId: 1,
    clientX: x,
    clientY: y,
    button: 0,
    isPrimary: true,
  });
}

function pointerMove(x: number, y: number) {
  fireEvent.pointerMove(window, { pointerId: 1, clientX: x, clientY: y });
}

function pointerUp(x: number, y: number) {
  fireEvent.pointerUp(window, { pointerId: 1, clientX: x, clientY: y });
}

/** A tap: pointerdown + pointerup at the same spot (no movement). */
function tap(el: Element, x: number, y: number) {
  pointerDown(el, x, y);
  pointerUp(x, y);
}

beforeEach(() => {
  mockCanvasRect();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("InspirationPage — scaled board", () => {
  it("renders a pin at its reference position scaled to the actual canvas width", () => {
    renderWithWedding(<InspirationPage />, {
      data: { inspiration: [makePin({ x: 400, y: 300, width: 200, height: 160 })] },
    });
    const pin = screen.getByTestId("pin-p1");
    expect(pin.style.left).toBe(`${400 * SCALE}px`);
    expect(pin.style.top).toBe(`${300 * SCALE}px`);
    expect(pin.style.width).toBe(`${200 * SCALE}px`);
    expect(pin.style.height).toBe(`${160 * SCALE}px`);
  });

  it("clamps a legacy off-canvas pin (x=2000) into bounds and lets it be selected by tap", () => {
    renderWithWedding(<InspirationPage />, {
      data: { inspiration: [makePin({ x: 2000, y: 300 })] },
    });
    const pin = screen.getByTestId("pin-p1");
    // clampToRef with margin 60 → x = REF_W - 60 = 1040 → 520px on screen.
    expect(pin.style.left).toBe(`${(REF_W - 60) * SCALE}px`);
    const left = parseFloat(pin.style.left);
    expect(left).toBeGreaterThan(0);
    expect(left).toBeLessThanOrEqual(CANVAS_W);

    tap(pin, left, 150);
    expect(screen.getByTestId("pin-toolbar")).toBeInTheDocument();
  });

  it("uses modality-neutral instructions", () => {
    renderWithWedding(<InspirationPage />, { data: { inspiration: [] } });
    expect(screen.getByText(/tap a pin/i)).toBeInTheDocument();
    expect(screen.queryByText(/click a pin/i)).not.toBeInTheDocument();
  });
});

describe("InspirationPage — pointer drag (move)", () => {
  it("moves a pin in reference space and persists only at pointerup", () => {
    const { getData } = renderWithWedding(<InspirationPage />, {
      data: { inspiration: [makePin({ x: 400, y: 300 })] },
    });
    const pin = screen.getByTestId("pin-p1");

    // Pin center is at (200, 150) on screen.
    pointerDown(pin, 200, 150);
    pointerMove(250, 180); // +50/+30 screen → +100/+60 reference

    // Not persisted mid-drag.
    expect(getData().inspiration[0].x).toBe(400);
    expect(getData().inspiration[0].y).toBe(300);

    pointerUp(250, 180);
    expect(getData().inspiration[0].x).toBe(500);
    expect(getData().inspiration[0].y).toBe(360);
  });

  it("treats movement under the ~6px threshold as a tap (no position change)", () => {
    const { getData } = renderWithWedding(<InspirationPage />, {
      data: { inspiration: [makePin({ x: 400, y: 300 })] },
    });
    const pin = screen.getByTestId("pin-p1");

    pointerDown(pin, 200, 150);
    pointerMove(203, 151); // < 6px — still a tap
    pointerUp(203, 151);

    expect(getData().inspiration[0].x).toBe(400);
    expect(getData().inspiration[0].y).toBe(300);
    expect(screen.getByTestId("pin-toolbar")).toBeInTheDocument();
  });
});

describe("InspirationPage — tap to select / tap again to open", () => {
  it("first tap selects (toolbar appears), second tap on an image pin opens the lightbox", () => {
    renderWithWedding(<InspirationPage />, {
      data: { inspiration: [makeImagePin()] },
    });
    const pin = screen.getByTestId("pin-p1");

    tap(pin, 200, 150);
    expect(screen.getByTestId("pin-toolbar")).toBeInTheDocument();
    // Lightbox is not open yet — the note only renders inside it.
    expect(screen.queryByText("Golden hour")).not.toBeInTheDocument();

    tap(pin, 200, 150);
    expect(screen.getByText("Golden hour")).toBeInTheDocument();
  });

  it("second tap on a colour pin opens the pin editor", () => {
    renderWithWedding(<InspirationPage />, {
      data: { inspiration: [makePin({ image: undefined })] },
    });
    const pin = screen.getByTestId("pin-p1");

    tap(pin, 200, 150);
    expect(screen.queryByRole("heading", { name: "Pin" })).not.toBeInTheDocument();

    tap(pin, 200, 150);
    expect(screen.getByRole("heading", { name: "Pin" })).toBeInTheDocument();
  });
});

describe("InspirationPage — resize and rotate handles", () => {
  it("resize handle pointer drag changes width/height in reference space", () => {
    const { getData } = renderWithWedding(<InspirationPage />, {
      data: { inspiration: [makePin({ x: 400, y: 300, width: 200, height: 160 })] },
    });
    const pin = screen.getByTestId("pin-p1");
    tap(pin, 200, 150); // select first so handles render

    const handle = screen.getByTestId("resize-handle");
    // Bottom-right corner sits at (250, 190) on screen; drag it out to double the size.
    pointerDown(handle, 250, 190);
    pointerMove(300, 230);
    pointerUp(300, 230);

    expect(getData().inspiration[0].width).toBe(400);
    expect(getData().inspiration[0].height).toBe(320);
    // Position untouched by a resize.
    expect(getData().inspiration[0].x).toBe(400);
    expect(getData().inspiration[0].y).toBe(300);
  });

  it("rotate handle pointer drag changes rotation", () => {
    const { getData } = renderWithWedding(<InspirationPage />, {
      data: { inspiration: [makePin({ x: 400, y: 300, rotation: 0 })] },
    });
    const pin = screen.getByTestId("pin-p1");
    tap(pin, 200, 150);

    const handle = screen.getByTestId("rotate-handle");
    // Start straight above the pin center (200,150), sweep to its right → +90°.
    pointerDown(handle, 200, 100);
    pointerMove(260, 150);
    pointerUp(260, 150);

    expect(getData().inspiration[0].rotation).toBe(90);
  });

  it("pins and handles disable browser touch gestures and handles have ≥44px hit areas", () => {
    renderWithWedding(<InspirationPage />, {
      data: { inspiration: [makePin()] },
    });
    const pin = screen.getByTestId("pin-p1");
    expect(pin.style.touchAction).toBe("none");

    tap(pin, 200, 150);
    const rotate = screen.getByTestId("rotate-handle");
    const resize = screen.getByTestId("resize-handle");
    for (const handle of [rotate, resize]) {
      expect(handle.style.touchAction).toBe("none");
      expect(parseFloat(handle.style.width)).toBeGreaterThanOrEqual(44);
      expect(parseFloat(handle.style.height)).toBeGreaterThanOrEqual(44);
    }
  });
});

describe("InspirationPage — toolbar placement", () => {
  it("renders the toolbar above the pin when the pin is near the bottom edge", () => {
    renderWithWedding(<InspirationPage />, {
      data: { inspiration: [makePin({ x: 550, y: 650 })] },
    });
    const pin = screen.getByTestId("pin-p1");
    // Screen center (275, 325) — bottom edge of a 720*0.5 = 360px-tall canvas.
    tap(pin, 275, 325);

    const toolbar = screen.getByTestId("pin-toolbar");
    expect(toolbar).toHaveAttribute("data-placement", "above");
    expect(toolbar.style.top).not.toBe("");
    expect(toolbar.style.bottom).toBe("");
  });

  it("renders the toolbar below the pin when there is room", () => {
    renderWithWedding(<InspirationPage />, {
      data: { inspiration: [makePin({ x: 400, y: 300 })] },
    });
    const pin = screen.getByTestId("pin-p1");
    tap(pin, 200, 150);

    const toolbar = screen.getByTestId("pin-toolbar");
    expect(toolbar).toHaveAttribute("data-placement", "below");
    expect(toolbar.style.bottom).not.toBe("");
    expect(toolbar.style.top).toBe("");
  });
});
