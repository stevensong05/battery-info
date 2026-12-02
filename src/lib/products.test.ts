import { describe, expect, it } from "vitest";
import data from "../../public/data/products.json";
import type { BatteryData } from "./types";

describe("generated product documents", () => {
  const productData = data as BatteryData;

  it("uses the supported product data format", () => {
    expect(productData.version).toBe(3);
    expect(Array.isArray(productData.products)).toBe(true);
    expect(
      new Set(productData.products.map((product) => product.slug)).size,
    ).toBe(productData.products.length);
  });

  it.each(productData.products)(
    "preserves the source content for $model",
    (product) => {
      expect(product.name).toMatch(/[A-Za-z]/);
      expect(product.name).not.toMatch(/[\u4e00-\u9fff]/);
      expect(product.slug).toMatch(/^[a-z0-9-]+$/);
      expect(product.documentUrl).toMatch(/^products\/.+\.docx$/i);
      expect(product.documentHtml).toContain(
        "Battery Compliance &amp; Traceability Information",
      );
    },
  );
});
