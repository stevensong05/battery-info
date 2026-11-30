import type { BatteryData } from "./types";

export interface GithubConfig {
  owner: string;
  repo: string;
  branch: string;
}

const CONFIG_KEY = "cellpass:github-config:v1";
const TOKEN_KEY = "cellpass:github-token:v1";
const DATA_PATH = "public/data/products.json";

function encodeBase64Utf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(
      ...Array.from(bytes.subarray(index, index + chunkSize)),
    );
  }
  return btoa(binary);
}

function decodeBase64Utf8(value: string): string {
  const binary = atob(value.replace(/\n/g, ""));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function loadGithubConfig(): GithubConfig {
  try {
    const stored = localStorage.getItem(CONFIG_KEY);
    if (stored) return JSON.parse(stored) as GithubConfig;
  } catch {
    // Fall through to the default configuration.
  }
  return { owner: "", repo: "", branch: "main" };
}

export function saveGithubConfig(config: GithubConfig): void {
  localStorage.setItem(
    CONFIG_KEY,
    JSON.stringify({
      owner: config.owner.trim(),
      repo: config.repo.trim(),
      branch: config.branch.trim() || "main",
    }),
  );
}

export function loadGithubToken(): string {
  return sessionStorage.getItem(TOKEN_KEY) ?? "";
}

export function saveGithubToken(token: string): void {
  if (token.trim()) {
    sessionStorage.setItem(TOKEN_KEY, token.trim());
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

function validateConfig(config: GithubConfig, token: string): void {
  if (!config.owner.trim() || !config.repo.trim()) {
    throw new Error("请先填写 GitHub 用户名和仓库名。");
  }
  if (!token.trim()) {
    throw new Error("请填写 GitHub 访问令牌。");
  }
}

async function githubRequest<T>(
  config: GithubConfig,
  token: string,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}${path}`,
    {
      ...init,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token.trim()}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(init?.headers ?? {}),
      },
    },
  );

  if (!response.ok) {
    let message = `GitHub API 返回 ${response.status}`;
    try {
      const payload = (await response.json()) as { message?: string };
      if (payload.message) message = payload.message;
    } catch {
      // Keep the status-based message.
    }
    if (response.status === 401) {
      throw new Error("GitHub 令牌无效或已过期。");
    }
    if (response.status === 403) {
      throw new Error(`没有仓库写入权限：${message}`);
    }
    if (response.status === 404) {
      throw new Error("找不到仓库或数据文件，请检查用户名、仓库名和分支。");
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

interface ContentsResponse {
  sha: string;
  content?: string;
  download_url?: string;
}

export async function readGithubData(
  config: GithubConfig,
  token: string,
): Promise<{ data: BatteryData; sha: string }> {
  validateConfig(config, token);
  const branch = config.branch.trim() || "main";
  const payload = await githubRequest<ContentsResponse>(
    config,
    token,
    `/contents/${DATA_PATH}?ref=${encodeURIComponent(branch)}`,
  );
  if (!payload.content) {
    throw new Error("GitHub 数据文件为空或格式无法读取。");
  }
  const data = JSON.parse(decodeBase64Utf8(payload.content)) as BatteryData;
  if (
    data.version !== 2 ||
    !Array.isArray(data.products) ||
    !data.settings ||
    data.products.some(
      (product) =>
        !product.id ||
        !product.slug ||
        !product.documentHtml ||
        typeof product.documentUrl !== "string",
    )
  ) {
    throw new Error("产品数据格式不正确。");
  }
  return { data, sha: payload.sha };
}

export async function writeGithubData(
  config: GithubConfig,
  token: string,
  data: BatteryData,
): Promise<void> {
  validateConfig(config, token);
  const branch = config.branch.trim() || "main";
  let sha: string | undefined;
  try {
    const current = await githubRequest<ContentsResponse>(
      config,
      token,
      `/contents/${DATA_PATH}?ref=${encodeURIComponent(branch)}`,
    );
    sha = current.sha;
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !error.message.includes("找不到仓库或数据文件")
    ) {
      throw error;
    }
  }

  await githubRequest<unknown>(
    config,
    token,
    `/contents/${DATA_PATH}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `Update battery product data (${new Date().toISOString()})`,
        content: encodeBase64Utf8(`${JSON.stringify(data, null, 2)}\n`),
        branch,
        ...(sha ? { sha } : {}),
      }),
    },
  );
}

async function uploadRepoFile(
  config: GithubConfig,
  token: string,
  file: File,
  path: string,
  commitMessage: string,
): Promise<string> {
  validateConfig(config, token);
  const buffer = await file.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(
      ...Array.from(bytes.subarray(index, index + chunkSize)),
    );
  }

  await githubRequest<unknown>(
    config,
    token,
    `/contents/${path}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: commitMessage,
        content: btoa(binary),
        branch: config.branch.trim() || "main",
      }),
    },
  );

  return `products/${path.split("/").pop()}`;
}

export async function uploadProductDocument(
  config: GithubConfig,
  token: string,
  file: File,
  slug: string,
): Promise<string> {
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Word 文档不能超过 15 MB。");
  }
  const path = `public/products/${slug}-${Date.now()}.docx`;
  return uploadRepoFile(
    config,
    token,
    file,
    path,
    `Upload Word document for ${slug}`,
  );
}
