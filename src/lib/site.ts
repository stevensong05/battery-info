export interface RepoConfig {
  owner: string;
  repo: string;
  branch: string;
}

function inferGithubRepository(): RepoConfig {
  if (typeof window !== "undefined") {
    const hostParts = window.location.hostname.split(".");
    const isGithubPages =
      hostParts.length >= 3 &&
      hostParts.slice(-2).join(".") === "github.io";
    if (isGithubPages) {
      const owner = hostParts[0];
      const repo = window.location.pathname.split("/").filter(Boolean)[0];
      return {
        owner,
        repo: repo || `${owner}.github.io`,
        branch: "main",
      };
    }
  }
  return {
    owner: "stevensong05",
    repo: "battery-info",
    branch: "main",
  };
}

export const githubRepository = inferGithubRepository();
