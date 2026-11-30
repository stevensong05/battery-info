import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Clipboard,
  Download,
  Printer,
  QrCode,
  TriangleAlert,
} from "lucide-react";
import { QrImage } from "../components/QrImage";
import {
  downloadQrSvg,
  getBatchMonthLabel,
  getCurrentBatch,
  productPublicUrl,
} from "../lib/qr";
import type { BatteryData, ProductDocument } from "../lib/types";

interface LabelsPageProps {
  data: BatteryData;
  onNavigate: (path: string) => void;
}

export function LabelsPage({ data, onNavigate }: LabelsPageProps) {
  const [now, setNow] = useState(() => new Date());
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(data.products.map((product) => product.id)),
  );
  const [notice, setNotice] = useState("");
  const batch = getCurrentBatch(data.settings.batchPrefix, now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setSelected((current) => {
      const ids = new Set(data.products.map((product) => product.id));
      const retained = new Set([...current].filter((id) => ids.has(id)));
      if (!retained.size) data.products.forEach((product) => retained.add(product.id));
      return retained;
    });
  }, [data.products]);

  const selectedProducts = useMemo(
    () => data.products.filter((product) => selected.has(product.id)),
    [data.products, selected],
  );

  const toggle = (product: ProductDocument) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(product.id)) next.delete(product.id);
      else next.add(product.id);
      return next;
    });
  };

  const copyUrl = async (product: ProductDocument) => {
    const url = productPublicUrl(data.settings, product.slug, batch);
    try {
      await navigator.clipboard.writeText(url);
      setNotice("链接已复制");
      window.setTimeout(() => setNotice(""), 1800);
    } catch {
      window.prompt("复制二维码链接：", url);
    }
  };

  return (
    <div className="admin-page labels-page">
      <header className="topbar">
        <button
          className="back-link"
          type="button"
          onClick={() => onNavigate("/")}
        >
          <ArrowLeft size={17} />
          返回产品管理
        </button>
        <button
          className="button button-primary"
          type="button"
          disabled={!selectedProducts.length}
          onClick={() => window.print()}
        >
          <Printer size={16} />
          打印 {selectedProducts.length} 张标签
        </button>
      </header>

      <main className="admin-content">
        <section className="page-intro labels-intro">
          <div>
            <span className="eyebrow">MONTHLY LABELS</span>
            <h1>批次二维码</h1>
            <p>批次号根据北京时间自动更新，每月生成一组新的二维码。</p>
          </div>
          <div className="batch-summary">
            <span>当前生产批次</span>
            <strong>{batch}</strong>
            <small>批次月份 {getBatchMonthLabel(now)}</small>
          </div>
        </section>

        {!data.settings.publicBaseUrl && (
          <div className="notice notice-warning">
            <TriangleAlert size={17} />
            尚未设置正式公开网站地址，当前二维码会指向本地或当前部署地址。
          </div>
        )}

        <section className="panel label-controls">
          <div className="panel-heading">
            <div>
              <h2>选择产品</h2>
              <p>批次变化后请重新打印并更换标签。</p>
            </div>
            <div className="selection-buttons">
              <button
                type="button"
                onClick={() =>
                  setSelected(new Set(data.products.map((product) => product.id)))
                }
              >
                全选
              </button>
              <button type="button" onClick={() => setSelected(new Set())}>
                清空
              </button>
            </div>
          </div>
          <div className="label-product-grid">
            {data.products.map((product) => (
              <button
                type="button"
                className={`label-product ${selected.has(product.id) ? "is-selected" : ""}`}
                key={product.id}
                onClick={() => toggle(product)}
              >
                <span className="checkbox">
                  {selected.has(product.id) && <Check size={13} />}
                </span>
                <QrImage
                  className="label-product-qr"
                  value={productPublicUrl(data.settings, product.slug, batch)}
                />
                <span>
                  <strong>{product.model}</strong>
                  <small>{product.name}</small>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="panel selected-documents">
          <div className="panel-heading">
            <div>
              <h2>已选二维码</h2>
              <p>可复制链接或下载 SVG 文件交给制标部门。</p>
            </div>
          </div>
          <div className="selected-list">
            {selectedProducts.map((product) => {
              const url = productPublicUrl(data.settings, product.slug, batch);
              return (
                <div className="selected-row" key={product.id}>
                  <QrImage value={url} />
                  <div>
                    <strong>
                      {product.model} · {batch}
                    </strong>
                    <span>{product.name}</span>
                    <small>{url}</small>
                  </div>
                  <button
                    type="button"
                    title="复制链接"
                    onClick={() => copyUrl(product)}
                  >
                    <Clipboard size={16} />
                  </button>
                  <button
                    type="button"
                    title="下载 SVG"
                    onClick={() =>
                      downloadQrSvg(
                        url,
                        `${product.model}-${batch}-qr.svg`,
                      )
                    }
                  >
                    <Download size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {notice && <div className="toast">{notice}</div>}

      <section className="print-sheet">
        {selectedProducts.map((product) => (
          <article className="print-label" key={product.id}>
            <div className="print-label-head">
              <strong>BATTERY PACK</strong>
              <span>Scan for product information</span>
            </div>
            <div className="print-label-body">
              <div>
                <small>MODEL</small>
                <strong>{product.model}</strong>
                <span>BATCH</span>
                <b>{batch}</b>
              </div>
              <QrImage
                className="print-label-qr"
                value={productPublicUrl(data.settings, product.slug, batch)}
              />
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
