import english from "./content.en.json";

export const home = "IDENTITY.md";
const sources = import.meta.glob<string>(
  [
    "../workspace/AGENTS.md",
    "../workspace/SOUL.md",
    "../workspace/IDENTITY.md",
    "../workspace/USER.md",
    "../workspace/TOOLS.md",
    "../workspace/HEARTBEAT.md",
    "../workspace/MEMORY.md",
    "../workspace/memory/2026-12-14.md",
    "../workspace/skills/{ai,chess,economics,music,technology}/SKILL.md",
  ],
  { eager: true, query: "?raw", import: "default" },
);
export const files: Record<string, string> = Object.fromEntries(
  Object.entries(sources).map(([key, v]) => [
    key.slice("../workspace/".length),
    v,
  ]),
);
export const paths = Object.keys(files);
export const nameOf = (p: string) => p.split("/").pop()!;
export const parent = (p: string) => p.split("/").slice(0, -1).join("/");
export const directory = (p: string) =>
  !p || paths.some((f) => f.startsWith(p + "/"));
export function children(p = "") {
  const prefix = p ? p + "/" : "";
  return [
    ...new Set(
      paths
        .filter((f) => f.startsWith(prefix))
        .map((f) => prefix + f.slice(prefix.length).split("/")[0]),
    ),
  ].sort(
    (a, b) => Number(directory(b)) - Number(directory(a)) || a.localeCompare(b),
  );
}
export function resolve(dir: string, path: string) {
  const parts =
    path.startsWith("/") || path.startsWith("~")
      ? []
      : dir.split("/").filter(Boolean);
  for (const s of path.split("/"))
    if (s === "..") parts.pop();
    else if (s && s !== "." && s !== "~") parts.push(s);
  return parts.join("/");
}
// Support OpenClaw's plain fields as well as legacy bold Markdown labels.
export function identityField(text: string, field: string): string | undefined {
  return text.split("\n").map((line) => line.replace(/\*\*/g, "").trim()).find((line) => line.startsWith("- " + field + ":"))?.slice(field.length + 3).trim() || undefined;
}
export const owner = identityField(files[home], "Name") ?? files[home].match(/^# (.+)$/m)?.[1] ?? "Ari_Supernatural";

// All languages share the same virtual paths; only content changes.
const englishFiles: Record<string, string> = english;
export function localizedText(path: string, zh: boolean): string {
  return zh ? files[path] : (englishFiles[path] ?? files[path]);
}
