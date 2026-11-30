import { useEffect, useState } from "react";
import { AdminPage } from "./pages/AdminPage";
import { LabelsPage } from "./pages/LabelsPage";
import { PublicDocumentPage } from "./pages/PublicDocumentPage";
import { getCurrentBatch } from "./lib/qr";
import { loadWorkingData, saveWorkingData } from "./lib/storage";
import type { BatteryData } from "./lib/types";

function currentPath(): string {
  return decodeURIComponent(window.location.hash.slice(1)) || "/";
}

function App() {
  const [path, setPath] = useState(currentPath);
  const [data, setData] = useState<BatteryData>(loadWorkingData);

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

  const navigate = (nextPath: string) => {
    window.location.hash = `#${nextPath}`;
  };

  const publicMatch = path.match(/^\/p\/([^/]+)(?:\/([^/]+))?$/);
  if (publicMatch) {
    const product = data.products.find(
      (item) => item.slug === publicMatch[1],
    );
    const batch =
      publicMatch[2] || getCurrentBatch(data.settings.batchPrefix);
    return <PublicDocumentPage product={product} batch={batch} />;
  }

  if (path === "/labels") {
    return <LabelsPage data={data} onNavigate={navigate} />;
  }

  return (
    <AdminPage
      data={data}
      onDataChange={setData}
      onNavigate={navigate}
    />
  );
}

export default App;
