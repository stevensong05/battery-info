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
}

export interface BatteryData {
  version: 3;
  settings: SiteSettings;
  products: ProductDocument[];
}

export type AccessRole = "admin" | "product-manager" | "viewer";

export interface SessionUser {
  login: string;
  name: string;
  avatarUrl: string;
  role: AccessRole;
}
