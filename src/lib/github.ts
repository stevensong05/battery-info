import type {
  AccessRole,
  BatteryData,
  SessionUser,
} from "./types";
import type { RepoConfig } from "./site";

const TOKEN_KEY = "cellpass:github-token:v1";
const DATA_PATH = "public/data/products.json";

interface GithubPermissions {
  admin?: boolean;
  maintain?: boolean;
  push?: boolean;
  triage?: boolean;
  pull?: boolean;
}

interface GithubUserResponse {
  login: string;
  name: string | null;
  avatar_url: string;
}

interface GithubRepoResponse {
  permissions?: GithubPermissions;
}

interface ContentsResponse {
  sha: string;
  content?: string;
  download_url?: string;
}

class GithubApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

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

async function githubApi<T>(
  token: string,
  path: string,
  init?: RequestInit,
): Promise<T> {
  if (!token.trim()) {
    throw new Error("请输入 GitHub 访问令牌。");
  }
  const response = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token.trim()}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `GitHub API 返回 ${response.status}`;
    try {
      const payload = (await response.json()) as { message?: string };
      if (payload.message) message = payload.message;
    } catch {
      // Keep the status-based message.
    }
    if (response.status === 401) {
      throw new GithubApiError("GitHub 令牌无效或已过期。", 401);
    }
    if (response.status === 403) {
      throw new GithubApiError(`GitHub 拒绝了本次操作：${message}`, 403);
    }
    if (response.status === 404) {
      throw new GithubApiError("找不到仓库或数据文件。", 404);
    }
    throw new GithubApiError(message, response.status);
  }
  return (await response.json()) as T;
}

function repoPath(config: RepoConfig, path: string): string {
  return `/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}${path}`;
}

export function resolveAccessRole(
  login: string,
  owner: string,
  permissions: GithubPermissions = {},
): AccessRole {
  if (
    login.toLowerCase() === owner.toLowerCase() ||
    permissions.admin === true
  ) {
    return "admin";
  }
  if (permissions.push === true || permissions.maintain === true) {
    return "product-manager";
  }
  return "viewer";
}

export async function authenticateGithub(
  config: RepoConfig,
  token: string,
): Promise<SessionUser> {
  const user = await githubApi<GithubUserResponse>(token, "/user");
  let role: AccessRole = "viewer";

  try {
    const repository = await githubApi<GithubRepoResponse>(
      token,
      repoPath(config, ""),
    );
    role = resolveAccessRole(
      user.login,
      config.owner,
      repository.permissions,
    );
  } catch (error) {
    if (
      !(error instanceof GithubApiError) ||
      (error.status !== 403 && error.status !== 404)
    ) {
      throw error;
    }
  }

  return {
    login: user.login,
    name: user.name || user.login,
    avatarUrl: user.avatar_url,
    role,
  };
}

export async function readGithubData(
  config: RepoConfig,
  token: string,
): Promise<{ data: BatteryData; sha: string }> {
  const branch = config.branch.trim() || "main";
  const payload = await githubApi<ContentsResponse>(
    token,
    repoPath(
      config,
      `/contents/${DATA_PATH}?ref=${encodeURIComponent(branch)}`,
    ),
  );
  if (!payload.content) {
    throw new Error("GitHub 数据文件为空或格式无法读取。");
  }
  const data = JSON.parse(decodeBase64Utf8(payload.content)) as BatteryData;
  if (
    data.version !== 3 ||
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
  config: RepoConfig,
  token: string,
  data: BatteryData,
): Promise<void> {
  const branch = config.branch.trim() || "main";
  let sha: string | undefined;
  try {
    const current = await githubApi<ContentsResponse>(
      token,
      repoPath(
        config,
        `/contents/${DATA_PATH}?ref=${encodeURIComponent(branch)}`,
      ),
    );
    sha = current.sha;
  } catch (error) {
    if (!(error instanceof GithubApiError) || error.status !== 404) {
      throw error;
    }
  }

  await githubApi<unknown>(token, repoPath(config, `/contents/${DATA_PATH}`), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: `Update battery product data (${new Date().toISOString()})`,
      content: encodeBase64Utf8(`${JSON.stringify(data, null, 2)}\n`),
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
}

async function uploadRepoFile(
  config: RepoConfig,
  token: string,
  file: File,
  path: string,
  commitMessage: string,
): Promise<string> {
  const buffer = await file.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(
      ...Array.from(bytes.subarray(index, index + chunkSize)),
    );
  }

  await githubApi<unknown>(token, repoPath(config, `/contents/${path}`), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: commitMessage,
      content: btoa(binary),
      branch: config.branch.trim() || "main",
    }),
  });

  return `products/${path.split("/").pop()}`;
}

export async function uploadProductDocument(
  config: RepoConfig,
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
