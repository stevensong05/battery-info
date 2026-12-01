import { describe, expect, it } from "vitest";
import data from "../../public/data/products.json";
import type { BatteryData } from "./types";

describe("generated product documents", () => {
  const productData = data as BatteryData;

  it("starts with an empty product list after clearing previous products", () => {
    expect(productData.version).toBe(3);
    expect(productData.products).toEqual([]);
  });
});
