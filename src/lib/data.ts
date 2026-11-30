import generatedData from "../../public/data/products.json";
import { slugify } from "./format";
import type { BatteryData, ProductDocument } from "./types";

export const starterData = generatedData as BatteryData;

export function cloneData(data: BatteryData): BatteryData {
  return JSON.parse(JSON.stringify(data)) as BatteryData;
}

export function findModelFromText(text: string): string {
  const match = text.match(/(?:Model|MODEL)\s*:\s*([^\r\n]+)/);
  return match?.[1]?.trim() ?? "";
}

export function englishProductNameFromFile(fileName: string): string {
  return fileName.replace(/\.docx$/i, "").trim();
}

export function makeProduct(
  input: Omit<ProductDocument, "id" | "slug" | "createdAt" | "updatedAt">,
): ProductDocument {
  const now = new Date().toISOString();
  return {
    ...input,
    id: `doc_${crypto.randomUUID()}`,
    slug: slugify(input.model || input.name) || `product-${Date.now()}`,
    createdAt: now,
    updatedAt: now,
  };
}
