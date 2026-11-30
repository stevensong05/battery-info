export interface ProductDocument {
  id: string;
  name: string;
  model: string;
  slug: string;
  documentName: string;
  documentUrl: string;
  documentHtml: string;
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettings {
  brandName: string;
  publicBaseUrl: string;
  batchPrefix: string;
}

export interface BatteryData {
  version: 2;
  settings: SiteSettings;
  products: ProductDocument[];
}
