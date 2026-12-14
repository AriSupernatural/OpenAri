import { home, paths } from "./fs";
const repo = "AriSupernatural/OpenAri";
const base = "/repos/" + repo;
const ownerId = 217578792;
export type Draft = {
  path: string;
  sha: string;
  original: string;
  text: string;
};
function check(path: string) {
  if (!paths.includes(path)) throw Error("Unknown workspace file");
}
async function request(path: string, token: string, body?: object) {
  const r = await fetch("https://api.github.com" + path, {
    method: body ? "PUT" : "GET",
    redirect: "error",
    cache: "no-store",
    credentials: "omit",
    signal: AbortSignal.timeout(25000),
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok)
    throw Error(
      (
        {
          401: "令牌无效或已过期",
          403: "权限不足或 API 请求达到上限",
          404: "仓库或文件不可访问",
          409: "远端文件已更新。请复制草稿，取消后重新打开。",
          422: "提交被拒绝，请检查分支保护和文件版本。",
        } as Record<number, string>
      )[r.status] || "GitHub HTTP " + r.status,
    );
  return r.json();
}
export async function verify(token: string) {
  if (!token.startsWith("github_pat_"))
    throw Error("请使用 GitHub fine-grained token");
  const user = await request("/user", token);
  if (user.id !== ownerId) throw Error("仅限 AriSupernatural 登录");
  const project = await request(base, token);
  if (project.owner.id !== ownerId || !project.permissions?.push)
    throw Error("请检查仓库写入权限");
}
function endpoint(path: string) {
  check(path);
  return base + "/contents/workspace/" + path;
}
export async function readDraft(path: string, token: string): Promise<Draft> {
  const result = await request(endpoint(path) + "?ref=main", token);
  if (result.type !== "file" || result.encoding !== "base64" || !result.sha)
    throw Error("Unsupported file");
  const original = new TextDecoder().decode(
    Uint8Array.from(atob(result.content), (c) => c.charCodeAt(0)),
  );
  return { path, sha: result.sha, text: original, original };
}
export function validate(path: string, text: string) {
  check(path);
  if (
    !text.trim() ||
    new TextEncoder().encode(text).length > 65536 ||
    /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(text)
  )
    throw Error("仅可保存 1–65536 字节的 Markdown 文本");
  if (path === home && !/^# \S.+/m.test(text))
    throw Error("请保留身份文件的一级标题");
  if (
    path.startsWith("skills/") &&
    !text.startsWith("---\nname: " + path.split("/")[1] + "\ndescription: ")
  )
    throw Error("请保留技能元数据");
  if (/github_pat_|gh[pousr]_[a-zA-Z0-9]{20}/.test(text))
    throw Error("请勿公开令牌");
}
export async function publish(d: Draft, token: string) {
  validate(d.path, d.text);
  if (d.text === d.original) throw Error("没有改动");
  let bytes = "";
  for (const n of new TextEncoder().encode(d.text))
    bytes += String.fromCharCode(n);
  const r = await request(endpoint(d.path), token, {
    branch: "main",
    sha: d.sha,
    content: btoa(bytes),
    message: "Update workspace/" + d.path,
  });
  return r.commit.sha as string;
}
// Public reads never send the owner credential.
export async function sync(apply: (path: string, text: string) => void) {
  await Promise.all(
    paths.map(async (path) => {
      try {
        const r = await fetch(
          "https://raw.githubusercontent.com/" +
            repo +
            "/main/workspace/" +
            path,
          {
            credentials: "omit",
            referrerPolicy: "no-referrer",
            signal: AbortSignal.timeout(9000),
            cache: "no-cache",
          },
        ).catch(() =>
          fetch("https://api.github.com" + endpoint(path) + "?ref=main", {
            credentials: "omit",
            headers: { Accept: "application/vnd.github.raw+json" },
            signal: AbortSignal.timeout(9000),
          }),
        );
        if (!r.ok) return;
        const text = await r.text();
        validate(path, text);
        apply(path, text);
      } catch {
        /* Retain the reviewed build snapshot when GitHub is unavailable. */
      }
    }),
  );
}
