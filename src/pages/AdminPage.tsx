import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ExternalLink,
  FileText,
  Github,
  Link2,
  LoaderCircle,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { QrImage } from "../components/QrImage";
import { formatDate, resolvedAsset } from "../lib/format";
import { findModelFromText, makeProduct } from "../lib/data";
import {
  loadGithubConfig,
  loadGithubToken,
  readGithubData,
  saveGithubConfig,
  saveGithubToken,
  uploadProductDocument,
  writeGithubData,
} from "../lib/github";
import type { GithubConfig } from "../lib/github";
import {
  getBatchMonthLabel,
  getCurrentBatch,
  productPublicUrl,
} from "../lib/qr";
import type { BatteryData, ProductDocument } from "../lib/types";
import { convertWordDocument } from "../lib/word";

interface AdminPageProps {
  data: BatteryData;
  onDataChange: (data: BatteryData) => void;
  onNavigate: (path: string) => void;
}

interface ConvertedWord {
  html: string;
  text: string;
  file: File;
  model: string;
}

export function AdminPage({
  data,
  onDataChange,
  onNavigate,
}: AdminPageProps) {
  const [config, setConfig] = useState<GithubConfig>(loadGithubConfig);
  const [token, setToken] = useState(loadGithubToken);
  const [publicBaseUrl, setPublicBaseUrl] = useState(
    data.settings.publicBaseUrl,
  );
  const [batchPrefix, setBatchPrefix] = useState(data.settings.batchPrefix);
  const [now, setNow] = useState(() => new Date());
  const [connectionOpen, setConnectionOpen] = useState(
    !config.owner || !config.repo || !token,
  );
  const [name, setName] = useState("");
  const [converted, setConverted] = useState<ConvertedWord | null>(null);
  const [converting, setConverting] = useState(false);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const addFileRef = useRef<HTMLInputElement>(null);

  const connected = Boolean(config.owner && config.repo && token);
  const batch = getCurrentBatch(batchPrefix, now);
  const sortedProducts = useMemo(
    () =>
      [...data.products].sort(
        (left, right) =>
          new Date(right.updatedAt).getTime() -
          new Date(left.updatedAt).getTime(),
      ),
    [data.products],
  );

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const saveData = async (next: BatteryData) => {
    await writeGithubData(config, token, next);
    onDataChange(next);
  };

  const connect = async () => {
    setBusy("connect");
    setMessage(null);
    try {
      if (!config.owner || !config.repo) {
        throw new Error("请填写 GitHub 仓库，例如 stevensong05/battery-qr-portal。");
      }
      if (!token.trim()) {
        throw new Error("请填写 GitHub 访问令牌。");
      }
      if (
        publicBaseUrl &&
        !/^https:\/\/[^/]+/i.test(publicBaseUrl.trim())
      ) {
        throw new Error("公开网站地址必须以 https:// 开头。");
      }
      const remote = await readGithubData(config, token);
      const next: BatteryData = {
        ...remote.data,
        settings: {
          ...remote.data.settings,
          publicBaseUrl: publicBaseUrl.trim(),
          batchPrefix: batchPrefix.trim() || "B",
        },
      };
      await writeGithubData(config, token, next);
      saveGithubConfig(config);
      saveGithubToken(token);
      onDataChange(next);
      setConnectionOpen(false);
      setMessage({ type: "success", text: "GitHub 已连接，可以开始添加产品。" });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "连接失败。",
      });
    } finally {
      setBusy("");
    }
  };

  const disconnect = () => {
    saveGithubToken("");
    setToken("");
    setConnectionOpen(true);
    setMessage(null);
  };

  const chooseWord = async (file: File | undefined) => {
    if (!file) return;
    setConverting(true);
    setMessage(null);
    try {
      const result = await convertWordDocument(file);
      const model = findModelFromText(result.text) || name.trim() || "PRODUCT";
      setConverted({ ...result, file, model });
      if (!name.trim()) {
        setName(
          file.name
            .replace(/\.docx$/i, "")
            .replace(/\s*二维码标签信息.*$/i, "")
            .trim(),
        );
      }
    } catch (error) {
      setConverted(null);
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Word 读取失败。",
      });
    } finally {
      setConverting(false);
      if (addFileRef.current) addFileRef.current.value = "";
    }
  };

  const addProduct = async () => {
    if (!connected) {
      setConnectionOpen(true);
      setMessage({ type: "error", text: "请先连接 GitHub，再添加产品。" });
      return;
    }
    if (!name.trim() || !converted) {
      setMessage({
        type: "error",
        text: "请填写产品名称并上传 Word 文档。",
      });
      return;
    }

    setBusy("add");
    setMessage(null);
    try {
      const slug = makeProduct({
        name,
        model: converted.model,
        documentName: converted.file.name,
        documentUrl: "",
        documentHtml: converted.html,
      }).slug;
      if (data.products.some((product) => product.slug === slug)) {
        throw new Error(`型号 ${converted.model} 已存在，请直接替换原产品文档。`);
      }

      const documentUrl = await uploadProductDocument(
        config,
        token,
        converted.file,
        slug,
      );
      const product = makeProduct({
        name: name.trim(),
        model: converted.model,
        documentName: converted.file.name,
        documentUrl,
        documentHtml: converted.html,
      });
      const next: BatteryData = {
        ...data,
        products: [product, ...data.products],
      };
      await saveData(next);
      setName("");
      setConverted(null);
      setMessage({
        type: "success",
        text: `${product.model} 已发布，当前批次二维码已经可以生成。`,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "添加失败。",
      });
    } finally {
      setBusy("");
    }
  };

  const replaceWord = async (
    product: ProductDocument,
    file: File | undefined,
  ) => {
    if (!file || !connected) return;
    setBusy(product.id);
    setMessage(null);
    try {
      const result = await convertWordDocument(file);
      const model = findModelFromText(result.text) || product.model;
      const documentUrl = await uploadProductDocument(
        config,
        token,
        file,
        product.slug,
      );
      const updated: ProductDocument = {
        ...product,
        model,
        documentName: file.name,
        documentUrl,
        documentHtml: result.html,
        updatedAt: new Date().toISOString(),
      };
      await saveData({
        ...data,
        products: data.products.map((item) =>
          item.id === product.id ? updated : item,
        ),
      });
      setMessage({
        type: "success",
        text: `${product.name} 的 Word 文档已更新。`,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "替换失败。",
      });
    } finally {
      setBusy("");
    }
  };

  const renameProduct = async (product: ProductDocument) => {
    if (!connected) return;
    const nextName = window.prompt("修改产品名称", product.name)?.trim();
    if (!nextName || nextName === product.name) return;
    setBusy(product.id);
    try {
      await saveData({
        ...data,
        products: data.products.map((item) =>
          item.id === product.id
            ? { ...item, name: nextName, updatedAt: new Date().toISOString() }
            : item,
        ),
      });
      setMessage({ type: "success", text: "产品名称已更新。" });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "更新失败。",
      });
    } finally {
      setBusy("");
    }
  };

  const deleteProduct = async (product: ProductDocument) => {
    if (!connected) return;
    if (
      !window.confirm(
        `确定删除“${product.name}”吗？已打印的旧二维码将无法再打开产品页。`,
      )
    ) {
      return;
    }
    setBusy(product.id);
    try {
      await saveData({
        ...data,
        products: data.products.filter((item) => item.id !== product.id),
      });
      setMessage({ type: "success", text: "产品已删除。" });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "删除失败。",
      });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="admin-page">
      <header className="topbar">
        <div className="wordmark">
          <span>
            <FileText size={19} />
          </span>
          <div>
            <strong>电池产品二维码</strong>
            <small>Word 文档产品信息管理</small>
          </div>
        </div>
        <div className="topbar-actions">
          <button
            className="button button-secondary"
            type="button"
            onClick={() => onNavigate("/labels")}
          >
            <QrCode size={16} />
            批次二维码
          </button>
          <button
            className={`connection-status ${connected ? "is-connected" : ""}`}
            type="button"
            onClick={() => setConnectionOpen((open) => !open)}
          >
            {connected ? <Check size={14} /> : <Github size={14} />}
            {connected ? "GitHub 已连接" : "连接 GitHub"}
            <ChevronDown size={14} />
          </button>
        </div>
      </header>

      <main className="admin-content">
        <section className="page-intro">
          <div>
            <span className="eyebrow">PRODUCTS</span>
            <h1>产品管理</h1>
            <p>填写产品名称并上传 Word 文档，扫码页会直接展示文档内容。</p>
          </div>
          <div className="batch-summary">
            <span>本月生产批次</span>
            <strong>{batch}</strong>
            <small>{getBatchMonthLabel()} · 每月自动更新</small>
          </div>
        </section>

        {message && (
          <div className={`notice notice-${message.type}`}>{message.text}</div>
        )}

        {connectionOpen && (
          <section className="panel connection-panel">
            <div className="panel-heading">
              <div>
                <h2>GitHub 权限与公开地址</h2>
                <p>
                  产品经理使用有该仓库 Contents 读写权限的 Token
                  登录，才能新增和替换产品。
                </p>
              </div>
              {connected && (
                <button
                  className="button button-secondary button-small"
                  type="button"
                  onClick={disconnect}
                >
                  <LogOut size={15} />
                  断开
                </button>
              )}
            </div>
            <div className="form-grid">
              <label className="field">
                <span>GitHub 用户名</span>
                <input
                  value={config.owner}
                  onChange={(event) =>
                    setConfig({ ...config, owner: event.target.value.trim() })
                  }
                  placeholder="stevensong05"
                />
              </label>
              <label className="field">
                <span>仓库名称</span>
                <input
                  value={config.repo}
                  onChange={(event) =>
                    setConfig({ ...config, repo: event.target.value.trim() })
                  }
                  placeholder="battery-qr-portal"
                />
              </label>
              <label className="field">
                <span>分支</span>
                <input
                  value={config.branch}
                  onChange={(event) =>
                    setConfig({ ...config, branch: event.target.value.trim() })
                  }
                  placeholder="main"
                />
              </label>
              <label className="field">
                <span>GitHub 访问令牌</span>
                <input
                  type="password"
                  autoComplete="off"
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                  placeholder="github_pat_..."
                />
              </label>
              <label className="field">
                <span>公开网站地址</span>
                <input
                  value={publicBaseUrl}
                  onChange={(event) => setPublicBaseUrl(event.target.value)}
                  placeholder="https://qr.example.com"
                />
              </label>
              <label className="field">
                <span>批次号前缀</span>
                <input
                  value={batchPrefix}
                  onChange={(event) => setBatchPrefix(event.target.value)}
                  placeholder="B"
                  maxLength={8}
                />
                <small>当前格式：{batch}</small>
              </label>
            </div>
            <div className="connection-footer">
              <button
                className="button button-primary"
                type="button"
                disabled={busy === "connect"}
                onClick={connect}
              >
                {busy === "connect" ? (
                  <LoaderCircle className="spin" size={16} />
                ) : connected ? (
                  <RefreshCw size={16} />
                ) : (
                  <Github size={16} />
                )}
                {busy === "connect"
                  ? "正在验证…"
                  : connected
                    ? "保存并刷新权限"
                    : "连接 GitHub"}
              </button>
              <a
                className="help-link"
                href="https://github.com/settings/personal-access-tokens/new"
                target="_blank"
                rel="noreferrer"
              >
                创建访问令牌
                <ExternalLink size={13} />
              </a>
            </div>
          </section>
        )}

        <section className="panel add-panel">
          <div className="panel-heading">
            <div>
              <h2>添加新产品</h2>
              <p>只需要产品名称和 Word 文档，型号会自动从文档中提取。</p>
            </div>
            {!connected && (
              <span className="permission-hint">
                <ShieldCheck size={15} />
                需要先连接 GitHub
              </span>
            )}
          </div>
          <div className="add-form">
            <label className="field">
              <span>产品名称</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="例如：ET-D0726 水面款泳池机器人电池组"
              />
            </label>
            <div className="field">
              <span>Word 文档</span>
              <input
                ref={addFileRef}
                className="visually-hidden"
                type="file"
                accept=".docx"
                onChange={(event) => chooseWord(event.target.files?.[0])}
              />
              <button
                className="file-picker"
                type="button"
                disabled={converting}
                onClick={() => addFileRef.current?.click()}
              >
                {converting ? (
                  <LoaderCircle className="spin" size={18} />
                ) : (
                  <Upload size={18} />
                )}
                <span>
                  {converted?.file.name ||
                    (converting ? "正在读取 Word…" : "选择 .docx 文档")}
                </span>
              </button>
            </div>
            <button
              className="button button-primary add-button"
              type="button"
              disabled={!connected || busy === "add" || !converted || !name.trim()}
              onClick={addProduct}
            >
              {busy === "add" ? (
                <LoaderCircle className="spin" size={17} />
              ) : (
                <Plus size={17} />
              )}
              {busy === "add" ? "正在发布…" : "添加并发布"}
            </button>
          </div>
          {converted && (
            <div className="word-read-success">
              <Check size={16} />
              <span>
                已读取 Word，型号：<strong>{converted.model}</strong>
              </span>
              <details>
                <summary>预览识别内容</summary>
                <div
                  className="word-content word-content-preview"
                  dangerouslySetInnerHTML={{ __html: converted.html }}
                />
              </details>
            </div>
          )}
        </section>

        <section className="product-section">
          <div className="section-heading">
            <div>
              <h2>全部产品</h2>
              <p>{data.products.length} 个产品型号</p>
            </div>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => onNavigate("/labels")}
            >
              <QrCode size={16} />
              打印本月二维码
            </button>
          </div>
          <div className="product-grid">
            {sortedProducts.map((product) => {
              const publicUrl = productPublicUrl(
                { ...data.settings, publicBaseUrl },
                product.slug,
                batch,
              );
              return (
                <article className="product-card" key={product.id}>
                  <div className="product-card-main">
                    <div className="product-copy">
                      <span className="model-label">{product.model}</span>
                      <h3>{product.name}</h3>
                      <p>{product.documentName}</p>
                      <small>更新于 {formatDate(product.updatedAt)}</small>
                    </div>
                    <QrImage className="product-card-qr" value={publicUrl} />
                  </div>
                  <div className="product-batch">
                    <span>当前批次</span>
                    <strong>{batch}</strong>
                  </div>
                  <div className="product-actions">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/p/${product.slug}/${batch}`)}
                    >
                      <Link2 size={15} />
                      查看扫码页
                    </button>
                    <a
                      href={resolvedAsset(product.documentUrl)}
                      download={product.documentName}
                    >
                      <FileText size={15} />
                      原始 Word
                    </a>
                    {connected && (
                      <label className="action-label">
                        {busy === product.id ? (
                          <LoaderCircle className="spin" size={15} />
                        ) : (
                          <Upload size={15} />
                        )}
                        替换 Word
                        <input
                          className="visually-hidden"
                          type="file"
                          accept=".docx"
                          disabled={busy === product.id}
                          onChange={(event) =>
                            replaceWord(product, event.target.files?.[0])
                          }
                        />
                      </label>
                    )}
                    <button
                      type="button"
                      disabled={!connected}
                      onClick={() => renameProduct(product)}
                    >
                      <Pencil size={15} />
                      重命名
                    </button>
                    <button
                      className="danger-action"
                      type="button"
                      disabled={!connected}
                      onClick={() => deleteProduct(product)}
                    >
                      <Trash2 size={15} />
                      删除
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
