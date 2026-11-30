import { useEffect } from "react";
import { FileText } from "lucide-react";
import type { ProductDocument } from "../lib/types";

interface PublicDocumentPageProps {
  product?: ProductDocument;
}

export function PublicDocumentPage({ product }: PublicDocumentPageProps) {
  useEffect(() => {
    const previousTitle = document.title;
    const previousLanguage = document.documentElement.lang;
    document.title = product
      ? `${product.name} | Product information`
      : "Product not found";
    document.documentElement.lang = "en";
    return () => {
      document.title = previousTitle;
      document.documentElement.lang = previousLanguage;
    };
  }, [product]);

  if (!product) {
    return (
      <main className="public-simple public-not-found">
        <FileText size={30} />
        <h1>Product not found</h1>
        <p>Please check the QR code or contact the product supplier.</p>
      </main>
    );
  }

  return (
    <main className="public-simple">
      <header className="public-document-header">
        <div>
          <span>PRODUCT INFORMATION</span>
          <h1>{product.name}</h1>
          <p>
            Model: <strong>{product.model}</strong>
          </p>
        </div>
      </header>
      <article
        className="word-content"
        dangerouslySetInnerHTML={{ __html: product.documentHtml }}
      />
      <footer className="public-document-footer">
        <span>{product.model}</span>
        <span>Product information</span>
      </footer>
    </main>
  );
}
