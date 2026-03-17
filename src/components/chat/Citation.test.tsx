import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { Citation } from "./Citation";

afterEach(cleanup);

describe("Citation", () => {
  it("renders filename without link as span", () => {
    render(<Citation filename="report.pdf" />);
    expect(screen.getByText("report.pdf")).toBeInTheDocument();
    const link = screen.queryByRole("link");
    expect(link).toBeNull();
  });

  it("renders filename with link as anchor", () => {
    render(<Citation filename="report.pdf" link="https://example.com/doc" />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "https://example.com/doc");
    expect(link).toHaveTextContent("report.pdf");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders as span when link is empty string", () => {
    const { container } = render(<Citation filename="x" link="" />);
    expect(container.querySelector("a")).toBeNull();
    expect(container.querySelector("span.citation")).toBeInTheDocument();
  });
});
