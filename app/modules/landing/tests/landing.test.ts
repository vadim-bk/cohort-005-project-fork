import { describe, expect, it } from "vitest";
import { landingClass } from "../index";

describe("landingClass", () => {
  it("keeps the header as a split bar inside the column", () => {
    expect(landingClass("header")).toBe(
      "mx-auto max-w-6xl px-6 flex h-16 items-center justify-between"
    );
  });

  it("aligns the hero to the left edge of the column", () => {
    expect(landingClass("hero")).toBe("mx-auto max-w-6xl px-6 py-24 text-left");
  });

  it("starts the subtitle at that same edge", () => {
    expect(landingClass("heroLead")).toBe(
      "mt-6 max-w-2xl text-lg text-muted-foreground"
    );
  });

  it("puts the call to action on the left", () => {
    expect(landingClass("heroActions")).toBe(
      "mt-10 flex items-center justify-start gap-4"
    );
  });

  it("aligns each stat, icon included, to the start of its cell", () => {
    expect(landingClass("stat")).toBe("text-left");
    expect(landingClass("statIcon")).toBe(
      "mb-3 flex size-12 items-center justify-center rounded-lg bg-primary/10"
    );
  });

  it("aligns the footer word to the left edge of the column", () => {
    expect(landingClass("footer")).toBe(
      "mx-auto max-w-6xl px-6 text-left text-sm text-muted-foreground"
    );
  });
});
