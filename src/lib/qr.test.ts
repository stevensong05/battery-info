import { describe, expect, it } from "vitest";
import { slugify } from "./format";
import {
  getCurrentBatch,
  normalizedBaseUrl,
  productPublicUrl,
} from "./qr";
import type { SiteSettings } from "./types";

const settings: SiteSettings = {
  brandName: "Battery information",
  publicBaseUrl: "https://qr.example.com/",
  batchPrefix: "B",
};

describe("slugify", () => {
  it("creates stable URL-safe product slugs", () => {
    expect(slugify(" ET-D0726 ")).toBe("et-d0726");
    expect(slugify("RY-BP-4.0AH")).toBe("ry-bp-4-0ah");
  });
});

describe("product QR URLs", () => {
  it("uses the configured public domain", () => {
    expect(productPublicUrl(settings, "et-d0726", "B202611")).toBe(
      "https://qr.example.com/#/p/et-d0726/B202611",
    );
  });

  it("normalizes fragments and trailing slashes", () => {
    expect(normalizedBaseUrl("https://qr.example.com/site/#/old")).toBe(
      "https://qr.example.com/site",
    );
  });

  it("encodes product slugs in the hash route", () => {
    expect(productPublicUrl(settings, "model 1", "B202611")).toBe(
      "https://qr.example.com/#/p/model%201/B202611",
    );
  });

  it("automatically creates a Beijing-time monthly batch", () => {
    expect(getCurrentBatch("B", new Date("2026-11-30T12:00:00Z"))).toBe(
      "B202611",
    );
    expect(getCurrentBatch("B", new Date("2026-12-31T16:30:00Z"))).toBe(
      "B202701",
    );
  });
});
