import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithWedding } from "../test/renderWithWedding";
import { VendorsPage } from "./VendorsPage";
import type { Vendor } from "../data/types";

const fullVendor: Vendor = {
  id: "vd1",
  name: "Bloom & Co",
  role: "Florist",
  contact: "Sasha",
  phone: "+61 400 111 222",
  email: "hello@bloomandco.example",
  status: "booked",
  notes: "",
  instagram: "@bloomandco",
};

const bareVendor: Vendor = {
  id: "vd2",
  name: "Quiet Quartet",
  role: "Music",
  contact: "",
  phone: "",
  email: "",
  status: "inquiry",
  notes: "",
};

describe("VendorsPage mobile usability", () => {
  it("renders phone, email and instagram as actionable links", () => {
    renderWithWedding(<VendorsPage />, { data: { vendors: [fullVendor] } });

    const phone = screen.getByRole("link", { name: "+61 400 111 222" });
    expect(phone).toHaveAttribute("href", "tel:+61400111222");

    const email = screen.getByRole("link", { name: "hello@bloomandco.example" });
    expect(email).toHaveAttribute("href", "mailto:hello@bloomandco.example");

    const insta = screen.getByRole("link", { name: "@bloomandco" });
    expect(insta).toHaveAttribute("href", "https://instagram.com/bloomandco");
    expect(insta).toHaveAttribute("target", "_blank");
    expect(insta).toHaveAttribute("rel", "noreferrer");
  });

  it("breaks long contact values so they cannot overflow the card", () => {
    renderWithWedding(<VendorsPage />, { data: { vendors: [fullVendor] } });

    for (const name of ["+61 400 111 222", "hello@bloomandco.example", "@bloomandco"]) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveClass("break-all");
      expect(link).toHaveClass("min-w-0");
    }
  });

  it("renders no contact links when phone, email and instagram are empty", () => {
    const { container } = renderWithWedding(<VendorsPage />, {
      data: { vendors: [bareVendor] },
    });

    expect(screen.getByText("Quiet Quartet")).toBeInTheDocument();
    expect(container.querySelector('a[href^="tel:"]')).toBeNull();
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(container.querySelector('a[href*="instagram.com"]')).toBeNull();
  });
});
