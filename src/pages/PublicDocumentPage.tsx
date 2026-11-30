import { Download, FileText } from "lucide-react";
import { resolvedAsset } from "../lib/format";
import type { ProductDocument } from "../lib/types";

interface PublicDocumentPageProps {
  product?: ProductDocument;
  batch: string;
}

export function PublicDocumentPage({
  product,
  batch,
}: PublicDocumentPageProps) {
  if (!product) {
    return (
      <main className="public-simple public-not-found">
        <FileText size={30} />
        <h1>没有找到这个产品</h1>
        <p>请检查二维码内容，或联系产品提供方。</p>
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
            <i />
            Production batch: <strong>{batch}</strong>
          </p>
        </div>
        <a
          href={resolvedAsset(product.documentUrl)}
          download={product.documentName}
        >
          <Download size={16} />
          下载原始 Word
        </a>
      </header>
      <article
        className="word-content"
        dangerouslySetInnerHTML={{ __html: product.documentHtml }}
      />
      <footer className="public-document-footer">
        <span>{product.model}</span>
        <span>{batch}</span>
      </footer>
    </main>
  );
}
