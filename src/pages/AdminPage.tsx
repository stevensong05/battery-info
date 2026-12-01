import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  FileText,
  Github,
  Link2,
  LoaderCircle,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  Shield,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { QrImage } from "../components/QrImage";
import { formatDate } from "../lib/format";
import {
  englishProductNameFromFile,
  findModelFromText,
  makeProduct,
} from "../lib/data";
import {
  loadGithubToken,
  uploadProductDocument,
  writeGithubData,
} from "../lib/github";
import { productPublicUrl } from "../lib/qr";
import { githubRepository } from "../lib/site";
import type {
  BatteryData,
  ProductDocument,
  SessionUser,
} from "../lib/types";
import { convertWordDocument } from "../lib/word";

interface AdminPageProps {
  data: BatteryData;
  session: SessionUser | null;
  authBusy: boolean;
  authError: string;
  onLogin: (token: string) => Promise<void>;
  onLogout: () => void;
  onDataChange: (data: BatteryData) => void;
  onNavigate: (path: string) => void;
}

interface ConvertedWord {
  html: string;
  text: string;
  file: File;
  model: string;
  name: string;
}

const roleLabels = {
  admin: "管理员",
  "product-manager": "产品经理",
  viewer: "只读用户",
};

export function AdminPage({
  data,
  session,
  authBusy,
  authError,
  onLogin,
  onLogout,
  onDataChange,
  onNavigate,
}: AdminPageProps) {
  const [token, setToken] = useState(loadGithubToken);
  const [converted, setConverted] = useState<ConvertedWord | null>(null);
  const [converting, setConverting] = useState(false);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const addFileRef = useRef<HTMLInputElement>(null);

  const canManage =
    session?.role === "admin" || session?.role === "product-manager";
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
    if (!session) setToken(loadGithubToken());
  }, [session]);

  const login = async () => {
    setMessage(null);
    try {
      await onLogin(token);
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "登录失败。",
      });
    }
  };

  if (!session) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="login-mark">
            <FileText size={24} />
          </div>
          <span className="eyebrow">ACCOUNT LOGIN</span>
          <h1>电池产品信息管理</h1>
          <p>
            使用 GitHub 账号访问。管理员和产品经理可以维护产品，其他账号仅可查看。
          </p>
          <label className="field">
            <span>GitHub 访问令牌</span>
            <input
              type="password"
              autoComplete="off"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="github_pat_..."
              onKeyDown={(event) => {
                if (event.key === "Enter") login();
              }}
            />
          </label>
          {(authError || message?.type === "error") && (
            <div className="login-error">
              {authError || message?.text}
            </div>
          )}
          <button
            className="button button-primary button-full"
            type="button"
            disabled={authBusy}
            onClick={login}
          >
            {authBusy ? (
              <LoaderCircle className="spin" size={16} />
            ) : (
              <Github size={16} />
            )}
            {authBusy ? "正在验证账号…" : "登录"}
          </button>
          <div className="login-roles">
            <span>
              <Shield size={14} />
              管理员：仓库所有者或 Admin
            </span>
            <span>
              <Pencil size={14} />
              产品经理：仓库 Write 权限
            </span>
            <span>
              <UserRound size={14} />
              其他账号：只能查看
            </span>
          </div>
          <small className="login-repository">
            {githubRepository.owner}/{githubRepository.repo}
          </small>
        </section>
      </main>
    );
  }

  const saveData = async (next: BatteryData) => {
    if (!canManage) throw new Error("当前账号只有查看权限。");
    await writeGithubData(githubRepository, loadGithubToken(), next);
    onDataChange(next);
  };

  const chooseWord = async (file: File | undefined) => {
    if (!file) return;
    setConverting(true);
    setMessage(null);
    try {
      const result = await convertWordDocument(file);
      const model = findModelFromText(result.text) || "PRODUCT";
      setConverted({
        ...result,
        file,
        model,
        name: englishProductNameFromFile(file.name),
      });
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
    if (!canManage || !converted) return;
    setBusy("add");
    setMessage(null);
    try {
      const candidate = makeProduct({
        name: converted.name,
        model: converted.model,
        documentName: converted.file.name,
        documentUrl: "",
        documentHtml: converted.html,
      });
      if (data.products.some((product) => product.slug === candidate.slug)) {
        throw new Error(`型号 ${converted.model} 已存在，请直接替换原产品文档。`);
      }

      const documentUrl = await uploadProductDocument(
        githubRepository,
        loadGithubToken(),
        converted.file,
        candidate.slug,
      );
      const product = { ...candidate, documentUrl };
      await saveData({
        ...data,
        products: [product, ...data.products],
      });
      setConverted(null);
      setMessage({
        type: "success",
        text: `${product.name} 已发布，并生成了独立二维码。`,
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
    if (!file || !canManage) return;
    setBusy(product.id);
    setMessage(null);
    try {
      const result = await convertWordDocument(file);
      const model = findModelFromText(result.text) || product.model;
      const documentUrl = await uploadProductDocument(
        githubRepository,
        loadGithubToken(),
        file,
        product.slug,
      );
      const updated: ProductDocument = {
        ...product,
        name: englishProductNameFromFile(file.name),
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
      setMessage({ type: "success", text: `${updated.name} 已更新。` });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "替换失败。",
      });
    } finally {
      setBusy("");
    }
  };

  const deleteProduct = async (product: ProductDocument) => {
    if (!canManage) return;
    if (
      !window.confirm(
        `确定删除“${product.name}”吗？该产品的二维码将无法继续访问。`,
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
            <small>Word document product information</small>
          </div>
        </div>
        <div className="topbar-actions">
          {canManage && (
            <button
              className="button button-secondary"
              type="button"
              onClick={() => onNavigate("/labels")}
            >
              <QrCode size={16} />
              二维码中心
            </button>
          )}
          <div className="account-chip">
            <img src={session.avatarUrl} alt="" />
            <div>
              <strong>{session.name}</strong>
              <small>{roleLabels[session.role]}</small>
            </div>
          </div>
          <button
            className="icon-button"
            type="button"
            title="退出登录"
            onClick={onLogout}
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main className="admin-content">
        <section className="page-intro">
          <div>
            <span className="eyebrow">PRODUCTS</span>
            <h1>产品管理</h1>
            <p>每个产品对应一个独立二维码，扫码后直接显示英文 Word 信息。</p>
          </div>
          <div className="permission-badge">
            <Shield size={16} />
            <span>当前权限</span>
            <strong>{roleLabels[session.role]}</strong>
          </div>
        </section>

        {message && (
          <div className={`notice notice-${message.type}`}>{message.text}</div>
        )}

        {!canManage && (
          <div className="notice notice-warning">
            当前账号只有查看权限。产品经理需要由仓库管理员在 GitHub
            仓库的协作者设置中授予 Write 权限。
          </div>
        )}

        {canManage && (
          <section className="panel add-panel">
            <div className="panel-heading">
              <div>
                <h2>上传产品</h2>
                <p>产品名称自动使用 Word 文件名，型号自动从文档内容提取。</p>
              </div>
            </div>
            <div className="add-form">
              <div className="field">
                <span>英文产品名称</span>
                <div className={`read-only-field ${converted ? "has-value" : ""}`}>
                  {converted?.name || "上传 Word 后自动显示"}
                </div>
              </div>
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
                disabled={busy === "add" || !converted}
                onClick={addProduct}
              >
                {busy === "add" ? (
                  <LoaderCircle className="spin" size={17} />
                ) : (
                  <Plus size={17} />
                )}
                {busy === "add" ? "正在发布…" : "添加并生成二维码"}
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
        )}

        <section className="product-section">
          <div className="section-heading">
            <div>
              <h2>全部产品</h2>
              <p>{data.products.length} 个产品型号</p>
            </div>
            {canManage && (
              <button
                className="button button-secondary"
                type="button"
                onClick={() => onNavigate("/labels")}
              >
                <QrCode size={16} />
                下载产品二维码
              </button>
            )}
          </div>
          <div className="product-grid">
            {sortedProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-card-main">
                  <div className="product-copy">
                    <span className="model-label">{product.model}</span>
                    <h3>{product.name}</h3>
                    <p>{product.documentName}</p>
                    <small>更新于 {formatDate(product.updatedAt)}</small>
                  </div>
                  <QrImage
                    className="product-card-qr"
                    value={productPublicUrl(product.slug)}
                  />
                </div>
                <div className="product-actions">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/p/${product.slug}`)}
                  >
                    <Link2 size={15} />
                    查看英文扫码页
                  </button>
                  {canManage && (
                    <>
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
                      <button
                        className="danger-action"
                        type="button"
                        disabled={busy === product.id}
                        onClick={() => deleteProduct(product)}
                      >
                        <Trash2 size={15} />
                        删除
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
            {!sortedProducts.length && (
              <div className="empty-products">
                暂无产品。管理员或产品经理可以上传 Word 文档添加产品。
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
