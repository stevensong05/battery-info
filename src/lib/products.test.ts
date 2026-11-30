import { describe, expect, it } from "vitest";
import data from "../../public/data/products.json";
import type { BatteryData } from "./types";

describe("generated product documents", () => {
  const productData = data as BatteryData;

  it("contains all seven Word products", () => {
    expect(productData.version).toBe(3);
    expect(productData.products).toHaveLength(7);
    expect(new Set(productData.products.map((product) => product.model)).size).toBe(
      7,
    );
    expect(new Set(productData.products.map((product) => product.slug)).size).toBe(
      7,
    );
  });

  it.each(productData.products)(
    "preserves the source content for $model",
    (product) => {
      expect(product.name).toContain(product.model);
      expect(product.name).toMatch(/[A-Za-z]/);
      expect(product.name).not.toMatch(/[\u4e00-\u9fff]/);
      expect(product.documentUrl).toMatch(/^products\/.+\.docx$/i);
      expect(product.documentHtml).toContain(
        "Battery Compliance &amp; Traceability Information",
      );
      expect(product.documentHtml).toContain(product.model);
      expect(product.documentHtml).toContain("Disposal &amp; Recycling");
    },
  );
});
