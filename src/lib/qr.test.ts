import { describe, expect, it } from "vitest";
import { slugify } from "./format";

describe("product slugs", () => {
  it("creates stable URL-safe product slugs", () => {
    expect(slugify(" ET-D0726 ")).toBe("et-d0726");
    expect(slugify("RY-BP-4.0AH")).toBe("ry-bp-4-0ah");
  });
});
