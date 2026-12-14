import { useEffect, useRef, useState } from "react";
import { readDraft, publish, verify, type Draft } from "./github";
import { resolve, paths } from "./fs";
const usage =
  "sudo login | sudo edit <file> | sudo append <file> <text> | sudo save | sudo cancel | sudo logout";
export function useSudo(
  edit: (path: string) => void,
  update: (p: string, text: string) => void,
) {
  const auth = useRef(""),
    [login, ask] = useState(false),
    [busy, wait] = useState(false),
    [status, say] = useState(""),
    [draft, set] = useState<Draft | null>(null),
    [signed, sign] = useState(false);
  const pending = useRef(false);
  async function task(work: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    wait(true);
    say("");
    try {
      await work();
    } catch (e) {
      say(e instanceof Error ? e.message : "GitHub unavailable");
    } finally {
      pending.current = false;
      wait(false);
    }
  }
  useEffect(() => {
    if (!draft) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [!!draft]);
  function run(input: string, dir: string) {
    const [, cmd, arg, ...rest] = input.trim().split(/\s+/);
    if (pending.current) return "GitHub request in progress";
    if (!cmd || cmd === "help") return usage;
    if (cmd === "login" && !arg) {
      if (signed) return "Already signed in";
      ask(true);
      say("");
      return "GitHub · 请使用登录框";
    }
    if (cmd === "logout" || cmd === "cancel") {
      if (
        draft &&
        draft.text !== draft.original &&
        !confirm("放弃未发布的改动？")
      )
        return "Cancelled";
      set(null);
      say("");
      if (cmd === "logout") {
        auth.current = "";
        sign(false);
        return "Signed out";
      }
      return "Draft closed";
    }
    if (!signed) return "请先执行 sudo login";
    if (cmd === "save" && !arg) {
      if (!draft) return "No active draft";
      if (
        !confirm(
          "公开发布 " +
            draft.path +
            " 到 AriSupernatural/OpenAri 的 main 分支？",
        )
      )
        return "Cancelled";
      void task(async () => {
        const sha = await publish(draft, auth.current);
        update(draft.path, draft.text);
        set(null);
        say("Published · " + sha.slice(0, 8));
      });
      return "GitHub · " + draft.path;
    }
    if ((cmd === "edit" || cmd === "append") && arg) {
      const path = resolve(dir, arg);
      if (!paths.includes(path)) return "Unknown workspace file";
      if (draft) return "请先 sudo save 或 sudo cancel";
      if ((cmd === "edit" && rest.length) || (cmd === "append" && !rest.length))
        return usage;
      void task(async () => {
        const d = await readDraft(path, auth.current);
        if (cmd === "append")
          d.text =
            d.text.trimEnd() +
            "\n\n" +
            input.trim().replace(/^sudo\s+append\s+\S+\s+/, "") +
            "\n";
        set(d);
        edit(path);
      });
      return "Opening " + path + " · sudo save to publish";
    }
    return usage;
  }
  const ui = login ? (
    <div className="shade">
      <form
        className="popup"
        onSubmit={(e) => {
          e.preventDefault();
          const field = e.currentTarget.elements.namedItem(
            "credential",
          ) as HTMLInputElement;
          const key = field.value.trim();
          field.value = "";
          void task(async () => {
            await verify(key);
            auth.current = key;
            sign(true);
            ask(false);
            say("GitHub · AriSupernatural");
          });
        }}
      >
        <div className="caption">GitHub · AriSupernatural</div>
        <p>
          仅限站主。使用只授权 OpenAri 仓库的{" "}
          <a
            href="https://github.com/settings/personal-access-tokens/new"
            target="_blank"
            rel="noreferrer"
          >
            fine-grained token
          </a>
          ，授予 Contents 读写权限。令牌仅在本页内存中使用，刷新或 sudo logout
          后清除。
        </p>
        <input
          autoFocus
          required
          type="password"
          name="credential"
          placeholder="github_pat_…"
          autoComplete="off"
        />
        <p role="alert">{status}</p>
        <button disabled={busy}>{busy ? "验证中…" : "登录 GitHub"}</button>
        <button
          disabled={busy}
          type="button"
          onClick={() => {
            ask(false);
            say("");
          }}
        >
          取消
        </button>
      </form>
    </div>
  ) : null;
  return {
    ui,
    run,
    signed,
    busy,
    draft,
    status,
    change: (text: string) => set((d) => (d ? { ...d, text } : null)),
  };
}
