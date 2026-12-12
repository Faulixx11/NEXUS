const paths = {
  branches: "branches",
  commits: "commits",
  pulls: "pulls",
  issues: "issues",
  ci: "actions/runs",
};
export async function inspect(repo: string, section: keyof typeof paths) {
  const match =
    /^(?:https:\/\/github\.com\/)?([\w-]{1,39})\/([\w.-]{1,100})\/?$/.exec(
      repo,
    );
  if (!match || /^\.+$/.test(match[2]) || !Object.hasOwn(paths, section))
    throw Error("GitHub-Referenz als owner/repo angeben");
  const base = "https://api.github.com/repos/" + match[1] + "/" + match[2];
  const response = await fetch(base + "/" + paths[section] + "?per_page=10", {
    headers: {
      "User-Agent": "NEXUS-Local",
      Accept: "application/vnd.github+json",
    },
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw Error(
      "GitHub " +
        response.status +
        " · Öffentliche Verfügbarkeit und Limit prüfen.",
    );
  const data = await response.json();
  return (section === "ci" ? data.workflow_runs : data)
    .slice(0, 10)
    .map((x: any) => {
      switch (section) {
        case "branches":
          return x.name + " · " + x.commit.sha;
        case "commits":
          return x.sha + " · " + x.commit.message.slice(0, 300);
        case "ci":
          return x.name + " · " + x.status + " · " + (x.conclusion ?? "offen");
        default:
          return "#" + x.number + " · " + x.title;
      }
    });
}
