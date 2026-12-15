import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import "@vscode/codicons/dist/codicon.css";
import "./style.css";
import { sync } from "./github";
import { useSudo } from "./useSudo";
import Shell from "./Shell";
import {
  home,
  owner,
  files,
  localizedText,
  identityField,
  paths,
  nameOf,
  parent,
  children,
  directory,
  resolve,
} from "./fs";
import growth from "./growth.json";
const Raw = lazy(() => import("./Raw"));
const mobile = () => matchMedia("(max-width: 720px)").matches;
const layout = {
  width: 238,
  height: Math.min(168, Math.round(innerHeight * 0.2)),
  terminal: !mobile(),
  panel: "files",
};
const defaults = {
  ...layout,
  tabs: [home, "SOUL.md", "AGENTS.md"],
  file: home,
  mode: "Preview",
  light: false,
  zh: navigator.language.toLowerCase().startsWith("zh"),
};
const usePrefs = create(persist(() => defaults, { name: "openari.v1" }));
const set = usePrefs.setState;
const icon = (id: string) => (
  <i aria-hidden className={"codicon codicon-" + id} />
);
const fileIcon = (path: string) =>
  icon(path.startsWith("skills/") ? "sparkle" : "markdown");
const actions = [
  "Open File",
  "Search Workspace",
  "Toggle Theme",
  "Toggle Terminal",
  "Open Markdown Preview",
  "Change Language",
  "Reset Layout",
  "About OpenAri",
  "Settings",
  "Copy Contents",
  "Download File",
  "Copy Link",
  "Close All Editors",
];
const labels = [
  "打开文件",
  "搜索工作区",
  "切换主题",
  "切换终端",
  "打开 Markdown 预览",
  "更改语言",
  "重置布局",
  "关于 OpenAri",
  "设置",
  "复制内容",
  "下载文件",
  "复制链接",
  "关闭所有编辑器",
];
const urlFile = () => new URLSearchParams(location.search).get("file");
function App() {
  const { tabs, file, mode, light, zh, panel, terminal, width, height } =
    usePrefs();
  const [drawer, show] = useState(false),
    [popup, pop] = useState(""),
    [query, search] = useState(""),
    [index, select] = useState(0);
  const [expanded, expand] = useState([""]),
    [filter, find] = useState(""),
    [max, maximize] = useState(false),
    [reset, restart] = useState(0),
    [message, toast] = useState("");
  const [, refresh] = useState(0);
  const published = useRef(new Set<string>());
  function update(path: string, text: string) {
    files[path] = text;
    refresh((n) => n + 1);
  }
  useEffect(() => {
    if (import.meta.env.PROD)
      void sync((p, t) => {
        if (!published.current.has(p) && files[p] !== t) update(p, t);
      });
  }, []);
  const sudo = useSudo(
    (p) => {
      open(p);
      set({ mode: "split", zh: true });
    },
    (p, t) => {
      published.current.add(p);
      update(p, t);
      open(p);
      set({ mode: "Preview", zh: true });
    },
  );
  const draft = sudo.draft?.path === file ? sudo.draft : null;
  const content = draft?.text ?? localizedText(file, zh);
  const currentOwner = identityField(files[home], "Name") || owner;
  const [outline, outlineOpen] = useState(false);
  const article = useRef<HTMLElement>(null);
  const tr = (a: string, b: string) => (zh ? b : a);
  const btn = (id: string, title: string, fn: () => void, on = false) => (
    <button
      key={title}
      className={on ? "on" : ""}
      title={title}
      aria-label={title}
      onClick={fn}
    >
      {icon(id)}
    </button>
  );
  const palette = (key = "commands") => {
    search("");
    select(0);
    pop(key);
  };
  function view(key: string) {
    set({ panel: key });
    show(mobile() && !!key);
  }
  function open(p: string, push = true) {
    if (!paths.includes(p)) return;
    set((s) => ({
      tabs: s.tabs.includes(p) ? s.tabs : [...s.tabs, p],
      file: p,
    }));
    expand((old) => [...new Set([...old, "", ...pathsOf(p)])]);
    show(false);
    maximize(false);
    pop("");
    if (push && urlFile() !== p)
      history.pushState({}, "", "?file=" + encodeURIComponent(p));
  }
  function pathsOf(p: string) {
    return p
      .split("/")
      .slice(0, -1)
      .map((_, i, a) => a.slice(0, i + 1).join("/"));
  }
  function close(p: string) {
    const next = tabs.filter((x) => x !== p);
    set({ tabs: next });
    if (p === file) {
      if (next.length) open(next[Math.max(0, tabs.indexOf(p) - 1)]);
      else {
        set({ file: "" });
        history.replaceState({}, "", location.pathname);
      }
    }
  }
  function toggle() {
    set({ terminal: !terminal });
    maximize(false);
    if (!terminal)
      setTimeout(
        () =>
          document
            .querySelector<HTMLTextAreaElement>(".xterm textarea")
            ?.focus(),
        80,
      );
  }
  async function perform(i: number) {
    pop("");
    if (i === 0) palette("files");
    if (i === 1) view("search");
    if (i === 2) set({ light: !light });
    if (i === 3) toggle();
    if (i === 4) set({ mode: "Preview" });
    if (i === 5) set({ zh: !zh });
    if (i === 6) {
      set({ ...layout, terminal: !mobile(), mode: "Preview" });
      maximize(false);
      show(false);
      expand([""]);
    }
    if (i === 7 || i === 8) pop(i === 7 ? "about" : "settings");
    if (i === 12) {
      set({ tabs: [], file: "" });
      history.replaceState({}, "", location.pathname);
    }
    if (!file) return;
    if (i === 9 || i === 11) {
      try {
        await navigator.clipboard.writeText(
          i === 9
            ? localizedText(file, zh)
            : location.origin + "/?file=" + encodeURIComponent(file),
        );
        toast(tr("Copied", "已复制"));
      } catch {
        toast(tr("Clipboard unavailable", "剪贴板不可用"));
      }
      setTimeout(() => toast(""), 1800);
    }
    if (i === 10) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([localizedText(file, zh)], { type: "text/markdown;charset=utf-8" }),
      );
      a.download = nameOf(file);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 500);
    }
  }
  useEffect(() => {
    set({ tabs: tabs.filter((p) => paths.includes(p)) });
    const navigate = () => open(urlFile() || home, false);
    if (urlFile()) navigate();
    else if (file) open(paths.includes(file) ? file : home, false);
    window.addEventListener("popstate", navigate);
    return () => window.removeEventListener("popstate", navigate);
  }, []);
  useEffect(() => {
    document.documentElement.lang = zh ? "zh-CN" : "en";
    document.title = (file ? nameOf(file) + " — " : "") + "OpenAri";
    document
      .querySelector(".tabs .active")
      ?.scrollIntoView({ block: "nearest" });
  }, [file, zh]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (sudo.ui) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s" && draft) {
        e.preventDefault();
        sudo.run("sudo save", "");
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "escape") {
        pop("");
        show(false);
        maximize(false);
      }
      if (!e.metaKey && !e.ctrlKey) return;
      if (k === "p") palette(e.shiftKey ? "commands" : "files");
      else if (k === "b") view((mobile() ? drawer : panel) ? "" : "files");
      else if (k === "f" && e.shiftKey) view("search");
      else if (k === "k" && e.shiftKey) set({ mode: "split" });
      else if (k === "v" && e.shiftKey) set({ mode: "Preview" });
      else if (k === "w" && file) close(file);
      else if (k === "`") toggle();
      else if (k === ",") pop("settings");
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", keys, true);
    return () => window.removeEventListener("keydown", keys, true);
  });
  function tree(dir = ""): React.ReactNode {
    return children(dir).map((p) => {
      const folder = directory(p),
        on = expanded.includes(p);
      return (
        <React.Fragment key={p}>
          <button
            className={"row " + (file === p ? "selected" : "")}
            style={{ paddingLeft: 14 + pathsOf(p).length * 15 }}
            title={p}
            onClick={() =>
              folder
                ? expand(
                    on ? expanded.filter((x) => x !== p) : [...expanded, p],
                  )
                : open(p)
            }
          >
            {folder ? (
              <>
                {icon(on ? "chevron-down" : "chevron-right")}
                {icon(on ? "folder-opened" : "folder")}
              </>
            ) : (
              <span className="md">{fileIcon(p)}</span>
            )}
            {nameOf(p)}
          </button>
          {folder && on && tree(p)}
        </React.Fragment>
      );
    });
  }
  function drag(e: React.PointerEvent, side = false) {
    const start = side ? e.clientX : e.clientY;
    function move(ev: PointerEvent) {
      set(
        side
          ? {
              width: Math.min(
                innerWidth * 0.55,
                Math.max(160, width + ev.clientX - start),
              ),
            }
          : {
              height: Math.min(
                innerHeight * 0.7,
                Math.max(95, height + start - ev.clientY),
              ),
            },
      );
    }
    window.addEventListener("pointermove", move);
    window.addEventListener(
      "pointerup",
      () => window.removeEventListener("pointermove", move),
      { once: true },
    );
  }
  const list = (
    popup === "files" ? paths : actions.map((a, i) => (zh ? labels[i] : a))
  )
    .map((a, i) => ({ a, i }))
    .filter(({ a, i }) =>
      (a + (popup === "files" ? "" : actions[i]))
        .toLowerCase()
        .includes(query.toLowerCase()),
    );
  const choose = (j: number) => {
    const item = list[j];
    if (item) popup === "files" ? open(item.a) : perform(item.i);
  };
  const sections = [
    ["files", "files", "Explorer", "资源管理器"],
    ["search", "search", "Search", "搜索"],
    ["source", "source-control", "Source Control", "源代码管理"],
    ["skills", "extensions", "Skills", "技能"],
  ];
  const nav = sections.map(([k, id, en, cn]) =>
    btn(
      id,
      tr(en, cn),
      () => view(panel === k && (!mobile() || drawer) ? "" : k),
      panel === k,
    ),
  );
  const headings = content?.match(/^#{1,3} .+/gm) || [];
  return (
    <div className={"app " + (light ? "light" : "")}>
      <header>
        <div className="lights">
          <b />
          <b />
          <b />
        </div>
        <img src="/ari.svg" width="20" />
        <div className="mobile">
          {btn("menu", "Menu", () => view(drawer ? "" : "files"))}
        </div>
        <div className="center">
          <div className="desktop">
            {btn("arrow-left", "Back", () => history.back())}
            {btn("arrow-right", "Forward", () => history.forward())}
          </div>
          <button className="command" onClick={() => palette()}>
            {icon("search")}OpenAri <span>—</span> workspace
          </button>
        </div>
        <div className="desktop">
          {btn("layout-sidebar-left", "Toggle Sidebar", () =>
            view(panel ? "" : "files"),
          )}
          {btn("layout-panel", "Toggle Panel", toggle)}
          {btn("layout-sidebar-right", "Split Preview", () =>
            set({ mode: mode === "split" ? "Preview" : "split" }),
          )}
        </div>
        <button
          className="language-toggle"
          title={tr("Switch to Chinese", "切换至英文")}
          aria-label={tr("Switch to Chinese", "切换至英文")}
          onClick={() => perform(5)}
        >
          {icon("globe")} {zh ? "EN" : "中文"}
        </button>
        <div className="mobile">
          {btn("gear", tr("Settings", "设置"), () => pop("settings"))}
        </div>
      </header>
      <div className="body">
        <nav>
          {nav}
          <div className="grow" />
          {btn("account", currentOwner, () => open(home))}
          {btn("settings-gear", tr("Settings", "设置"), () => pop("settings"))}
        </nav>
        {drawer && <div className="shade mobile" onClick={() => show(false)} />}
        {panel && (
          <aside className={drawer ? "drawer" : ""} style={{ width }}>
            <div className="mobile">{nav}</div>
            <div className="caption">
              {sections.find((s) => s[0] === panel)?.[zh ? 3 : 2]}
              {btn("ellipsis", "Commands", () => palette())}
            </div>
            {panel === "files" ? (
              <>
                <button
                  className="section"
                  onClick={() =>
                    expand(
                      expanded.includes("")
                        ? expanded.filter((s) => s)
                        : [...expanded, ""],
                    )
                  }
                >
                  {icon(
                    expanded.includes("") ? "chevron-down" : "chevron-right",
                  )}
                  WORKSPACE
                </button>
                <div className="grow scroll">
                  {expanded.includes("") && tree()}
                </div>
                <button
                  className="section"
                  onClick={() => outlineOpen(!outline)}
                >
                  {icon(outline ? "chevron-down" : "chevron-right")}
                  {tr("OUTLINE", "大纲")}
                </button>
                {outline &&
                  headings.map((h, i) => (
                    <button
                      className="row"
                      key={i}
                      onClick={() => {
                        set({ mode: "Preview" });
                        show(false);
                        setTimeout(
                          () =>
                            article.current
                              ?.querySelectorAll("h1,h2,h3")
                              [i]?.scrollIntoView(),
                          20,
                        );
                      }}
                    >
                      {h}
                    </button>
                  ))}
                <button className="section" onClick={() => view("source")}>
                  {icon("chevron-right")}
                  {tr("TIMELINE", "时间线")}
                </button>
              </>
            ) : panel === "skills" ? (
              tree("skills")
            ) : panel === "search" ? (
              <>
                <input
                  autoFocus
                  placeholder={tr("Search workspace", "搜索工作区")}
                  value={filter}
                  onChange={(e) => find(e.target.value)}
                />
                <div className="scroll">
                  {filter &&
                    paths
                      .filter((p) =>
                        (p + localizedText(p, zh))
                          .toLowerCase()
                          .includes(filter.toLowerCase()),
                      )
                      .map((p) => (
                        <button
                          className="result"
                          key={p}
                          onClick={() => open(p)}
                        >
                          {p}
                          <small>
                            {localizedText(p, zh)
                              .split("\n")
                              .find((l) =>
                                l.toLowerCase().includes(filter.toLowerCase()),
                              )}
                          </small>
                        </button>
                      ))}
                </div>
              </>
            ) : (
              <>
                <div className="section">
                  {icon("git-branch")}
                  {tr("GROWTH TIMELINE", "成长时间线")}
                </div>
                {!growth.length && (
                  <p>{tr("No public entries yet.", "暂无公开记录。")}</p>
                )}
                {(
                  growth as { date: string; version: string; path: string }[]
                ).map((g) => (
                  <button
                    key={g.date}
                    className="row"
                    onClick={() => open(g.path)}
                  >
                    {icon("circle-filled")}
                    {g.version} · {g.date}
                  </button>
                ))}
              </>
            )}
            <div className="resize side" onPointerDown={(e) => drag(e, true)} />
          </aside>
        )}
        <main>
          {!max && (
            <>
              <div className="tabbar">
                <div className="tabs">
                  {tabs.map((p) => (
                    <div key={p} className={file === p ? "active" : ""}>
                      <button title={p} onClick={() => open(p)}>
                        {fileIcon(p)}
                        {nameOf(p)}
                      </button>
                      {btn("close", "Close " + p, () => close(p))}
                    </div>
                  ))}
                </div>
                {file && (
                  <div className="tools">
                    {btn(
                      "split-horizontal",
                      "Split Editor",
                      () =>
                        set({ mode: mode === "split" ? "Preview" : "split" }),
                      mode === "split",
                    )}
                    {btn("ellipsis", "File actions", () => palette("actions"))}
                  </div>
                )}
              </div>
              {(sudo.signed || sudo.status) && !sudo.ui && (
                <div className="adminbar">
                  <span role="status">
                    {sudo.busy
                      ? "GitHub…"
                      : sudo.status || sudo.draft?.path || "AriSupernatural"}
                  </span>
                  {sudo.draft && (
                    <>
                      <button
                        disabled={sudo.busy}
                        onClick={() => {
                          open(sudo.draft!.path);
                          set({ mode: "split", zh: true });
                        }}
                      >
                        {tr("Chinese source draft", "中文原稿") }
                      </button>
                      <button
                        disabled={sudo.busy}
                        onClick={() => sudo.run("sudo save", "")}
                      >
                        Publish
                      </button>
                      <button
                        disabled={sudo.busy}
                        onClick={() => sudo.run("sudo cancel", "")}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  {sudo.signed && (
                    <button
                      disabled={sudo.busy}
                      onClick={() => sudo.run("sudo logout", "")}
                    >
                      Logout
                    </button>
                  )}
                </div>
              )}
              {file ? (
                <>
                  <div className="crumb">
                    <span>workspace</span>
                    {file.split("/").map((s) => (
                      <span key={s}>
                        {icon("chevron-right")}
                        {s === nameOf(file) && fileIcon(file)}
                        {s}
                      </span>
                    ))}
                    <div className="grow" />
                    <div className="modes">
                      {["Raw", "Preview"].map((m, i) => (
                        <button
                          className={mode === m ? "on" : ""}
                          key={m}
                          onClick={() => set({ mode: m })}
                        >
                          {icon(i ? "open-preview" : "code")}
                          {tr(m, i ? "预览" : "源码")}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={"editor " + mode} key={file}>
                    {mode !== "Preview" && (
                      <Suspense fallback={<p>Loading Monaco…</p>}>
                        <Raw
                          key={draft?.sha || content}
                          value={content}
                          editable={!!draft}
                          busy={sudo.busy}
                          change={sudo.change}
                          light={light}
                        />
                      </Suspense>
                    )}
                    {mode !== "Raw" && (
                      <article ref={article}>
                        <div className={file === home ? "identity" : ""}>
                          <Markdown
                            remarkPlugins={[gfm]}
                            components={{
                              a: ({ href, children }) => (
                                <a
                                  href={
                                    href &&
                                    paths.includes(resolve(parent(file), href))
                                      ? "?file=" +
                                        encodeURIComponent(
                                          resolve(parent(file), href),
                                        )
                                      : href
                                  }
                                  onClick={(e) => {
                                    const p = resolve(parent(file), href || "");
                                    if (paths.includes(p)) {
                                      e.preventDefault();
                                      open(p);
                                    }
                                  }}
                                >
                                  {children}
                                </a>
                              ),
                              li: ({ children, node }) => (
                                file === home && node?.position && /^- (?:\*\*)?Avatar:/.test(content.split("\n")[node.position.start.line - 1] ?? "") ? (
                                  <li className="avatar-field">
                                    Avatar:
                                    <img className="identity-avatar" alt="Ariana Grande — petal" src={/^avatars\/[a-zA-Z0-9_.-]+$/.test(identityField(content, "Avatar") || "") ? "/" + identityField(content, "Avatar") : "/ari.svg"} onError={(event) => { if (!event.currentTarget.src.endsWith("/ari.svg")) event.currentTarget.src = "/ari.svg"; }} />
                                  </li>
                                ) : (
                                <li>
                                  {file === home &&
                                    node?.position &&
                                    (() => {
                                      const key = content
                                        .split("\n")
                                        [node.position.start.line - 1]?.match(
                                          /^-(?: )+(?:\*\*)?(\w+):/,
                                        )?.[1];
                                      const symbols: Record<string, string> = {
                                        Name: "person",
                                        Creature: "pulse",
                                        Vibe: "sparkle",
                                        Gender: "symbol-misc",
                                        Emoji: "smiley",
                                        Avatar: "file-media",
                                      };
                                      return (
                                        key &&
                                        symbols[key] &&
                                        icon(symbols[key])
                                      );
                                    })()}
                                  {children}
                                </li>
                                )
                              ),
                            }}
                          >
                            {content.replace(/^---\n[\s\S]*?\n---\n/, "")}
                          </Markdown>
                        </div>
                      </article>
                    )}
                  </div>
                </>
              ) : (
                <button className="grow" onClick={() => palette("files")}>
                  {icon("files")} {tr("Open File", "打开文件")} ⌘ P
                </button>
              )}
            </>
          )}
          <section
            style={{
              height: max ? "100%" : height,
              maxHeight: max ? "100%" : undefined,
              display: terminal ? "flex" : "none",
            }}
          >
            {!max && (
              <div className="resize bottom" onPointerDown={(e) => drag(e)} />
            )}
            <div className="termbar">
              <strong>{tr("TERMINAL", "终端")}</strong>
              <div className="grow" />
              {icon("terminal")} AriShell{" "}
              {btn("plus", "New Terminal", () => restart(reset + 1))}
              {btn("trash", "Kill Terminal", () => {
                restart(reset + 1);
                toggle();
              })}
              {btn(max ? "chevron-down" : "chevron-up", "Maximize", () =>
                maximize(!max),
              )}
              {btn("close", "Hide Terminal", toggle)}
            </div>
            <Shell sudo={sudo.run} light={light} open={open} reset={reset} zh={zh} />
          </section>
        </main>
      </div>
      <footer>
        <button onClick={() => pop("about")}>{icon("remote")}</button>
        <button onClick={() => view("source")}>
          {icon("git-branch")} main
        </button>
        <span>
          {icon("error")} 0 {icon("warning")} 0
        </span>
        <button onClick={toggle}>{icon("terminal")} AriShell</button>
        <div className="grow" />
        {message || (
          <>
            <span className="desktop">UTF-8　 LF</span>
            <span>{icon("markdown")} Markdown</span>
            <span>{draft ? tr("Chinese source draft", "中文原稿") : tr("Read-only", "只读")}</span>
          </>
        )}
        {btn("color-mode", tr("Toggle Theme", "切换主题"), () => perform(2))}
      </footer>
      {sudo.ui}
      {popup && (
        <div className="shade" onMouseDown={() => pop("")}>
          <div className="popup" onMouseDown={(e) => e.stopPropagation()}>
            {popup === "about" ? (
              <center>
                <img width="54" src="/ari.svg" />
                <h2>OpenAri</h2>Human by nature. Agent by design.
                <p>openari.262144.top · {currentOwner}</p>
              </center>
            ) : popup === "settings" || popup === "actions" ? (
              <>
                <div className="caption">
                  {popup === "settings" ? tr("Settings", "设置") : file}
                  {btn("close", "Close", () => pop(""))}
                </div>
                {(popup === "settings" ? [2, 5, 6, 7] : [9, 10, 11, 12]).map(
                  (i) => (
                    <button className="row" key={i} onClick={() => perform(i)}>
                      {zh ? labels[i] : actions[i]}
                      <div className="grow" />
                      {i === 2
                        ? light
                          ? "Light Modern"
                          : "Dark Modern"
                        : i === 5
                          ? zh
                            ? "中文"
                            : "English"
                          : ""}
                    </button>
                  ),
                )}
              </>
            ) : (
              <>
                <input
                  autoFocus
                  placeholder={
                    popup === "files"
                      ? tr("Search files", "搜索文件")
                      : tr("> Type a command", "> 输入命令")
                  }
                  value={query}
                  onChange={(e) => {
                    search(e.target.value);
                    select(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") choose(index);
                    if (e.key.startsWith("Arrow") && list.length) {
                      e.preventDefault();
                      const j =
                        (index + (e.key === "ArrowUp" ? -1 : 1) + list.length) %
                        list.length;
                      select(j);
                      document
                        .querySelectorAll(".popup button")
                        [j]?.scrollIntoView({ block: "nearest" });
                    }
                  }}
                />
                {list.map(({ a }, j) => (
                  <button
                    key={a}
                    className={"row " + (index === j ? "selected" : "")}
                    onClick={() => choose(j)}
                  >
                    {icon(popup === "files" ? "markdown" : "chevron-right")}
                    {a}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
