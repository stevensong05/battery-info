import { useEffect, useState } from "react";
import { AdminPage } from "./pages/AdminPage";
import { LabelsPage } from "./pages/LabelsPage";
import { PublicDocumentPage } from "./pages/PublicDocumentPage";
import {
  authenticateGithub,
  loadGithubToken,
  readGithubData,
  saveGithubToken,
} from "./lib/github";
import { githubRepository } from "./lib/site";
import { loadWorkingData, saveWorkingData } from "./lib/storage";
import type { BatteryData, SessionUser } from "./lib/types";

function currentPath(): string {
  return decodeURIComponent(window.location.hash.slice(1)) || "/";
}

function App() {
  const [path, setPath] = useState(currentPath);
  const [data, setData] = useState<BatteryData>(loadWorkingData);
  const [session, setSession] = useState<SessionUser | null>(null);
  const [authBusy, setAuthBusy] = useState(() => Boolean(loadGithubToken()));
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const onHashChange = () => {
      setPath(currentPath());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    saveWorkingData(data);
  }, [data]);

  const establishSession = async (token: string) => {
    const nextSession = await authenticateGithub(githubRepository, token);
    if (
      nextSession.role === "admin" ||
      nextSession.role === "product-manager"
    ) {
      const remote = await readGithubData(githubRepository, token);
      setData(remote.data);
    }
    saveGithubToken(token);
    setSession(nextSession);
    setAuthError("");
    return nextSession;
  };

  useEffect(() => {
    const token = loadGithubToken();
    if (!token) {
      setAuthBusy(false);
      return;
    }
    establishSession(token)
      .catch((error) => {
        saveGithubToken("");
        setAuthError(
          error instanceof Error ? error.message : "自动登录失败。",
        );
      })
      .finally(() => setAuthBusy(false));
  }, []);

  const navigate = (nextPath: string) => {
    window.location.hash = `#${nextPath}`;
  };

  const login = async (token: string) => {
    setAuthBusy(true);
    setAuthError("");
    try {
      await establishSession(token);
    } catch (error) {
      const message = error instanceof Error ? error.message : "登录失败。";
      setAuthError(message);
      throw error;
    } finally {
      setAuthBusy(false);
    }
  };

  const logout = () => {
    saveGithubToken("");
    setSession(null);
    setAuthError("");
  };

  const publicMatch = path.match(/^\/p\/([^/]+)(?:\/[^/]+)?$/);
  if (publicMatch) {
    const product = data.products.find(
      (item) => item.slug === publicMatch[1],
    );
    return <PublicDocumentPage product={product} />;
  }

  const canManage =
    session?.role === "admin" || session?.role === "product-manager";

  if (path === "/labels" && session && !canManage) {
    return (
      <main className="access-denied">
        <ShieldIcon />
        <h1>View-only account</h1>
        <p>This account does not have permission to download QR codes.</p>
        <button className="button button-primary" onClick={() => navigate("/")}>
          Back to products
        </button>
      </main>
    );
  }

  if (path === "/labels" && canManage) {
    return <LabelsPage data={data} onNavigate={navigate} />;
  }

  return (
    <AdminPage
      data={data}
      session={session}
      authBusy={authBusy}
      authError={authError}
      onLogin={login}
      onLogout={logout}
      onDataChange={setData}
      onNavigate={navigate}
    />
  );
}

function ShieldIcon() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="M9 12h6" />
    </svg>
  );
}

export default App;
