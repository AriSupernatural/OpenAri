import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import { useEffect, useRef } from "react";
import { children, directory, resolve, files, identityField, localizedText, identityField, nameOf, owner } from "./fs";
import { version } from "../package.json";
const commands =
  "help whoami ls tree cat cd pwd clear history neofetch version open sudo".split(
    " ",
  );
function tree(dir: string, prefix = ""): string {
  const entries = children(dir);
  return entries
    .map((f, i) => {
      const last = i === entries.length - 1;
      return (
        prefix +
        (last ? "└── " : "├── ") +
        nameOf(f) +
        (directory(f) ? "/\n" + tree(f, prefix + (last ? "    " : "│   ")) : "")
      );
    })
    .join("\n");
}
export default function Shell({
  light,
  open,
  sudo,
  reset,
  zh,
}: {
  light: boolean;
  open: (p: string) => void;
  sudo: (line: string, dir: string) => string;
  reset: number;
  zh: boolean;
}) {
  const el = useRef<HTMLDivElement>(null),
    admin = useRef(sudo),
    locale = useRef(zh),
    callback = useRef(open),
    term = useRef<Terminal | null>(null);
  callback.current = open;
  admin.current = sudo;
  locale.current = zh;
  useEffect(() => {
    const t = (term.current = new Terminal({
      convertEol: true,
      cursorBlink: true,
      fontSize: 13,
      lineHeight: 1.35,
      fontFamily: "Menlo,Consolas,monospace",
      allowTransparency: true,
    }));
    const fit = new FitAddon();
    t.loadAddon(fit);
    t.open(el.current!);
    const observer = new ResizeObserver(() => {
      if (el.current?.clientWidth) fit.fit();
    });
    observer.observe(el.current!);
    const history: string[] = [];
    let dir = "",
      line = "",
      pos = 0;
    function run() {
      const [cmd, arg, ...extra] = line.trim().split(/\s+/);
      const p = resolve(dir, arg || "");
      if (cmd === "sudo") return admin.current(line, dir);
      if (extra.length) return "Too many arguments";
      if (["ls", "tree", "cd"].includes(cmd) && arg && !directory(p))
        return "Directory not found: " + arg;
      switch (cmd) {
        case "":
          return "";
        case "help":
          return (
            commands.join("  ") +
            "\nUsage: cat <file> | open <file> | cd [directory]\n" +
            admin.current("sudo", dir)
          );
        case "ls":
          return children(p)
            .map((f) => nameOf(f) + (directory(f) ? "/" : ""))
            .join("  ");
        case "tree":
          return tree(p);
        case "pwd":
          return "/" + dir;
        case "cd":
          dir = arg ? p : "";
          return "";
        case "clear":
          t.clear();
          t.write("\x1b[2J\x1b[H");
          return "";
        case "history":
          return history.map((s, i) => i + 1 + "  " + s).join("\n");
        case "version":
          return "OpenAri " + version;
        case "whoami":
          return identityField(files["IDENTITY.md"], "Name") || owner;
        case "neofetch":
          return (
            "ari@openari\n-------------------------\nOS: OpenAri\nSpecies: " +
            (identityField(localizedText("IDENTITY.md", locale.current), "Creature") ?? "Human") +
            "\nRuntime: Biological\nFramework: OpenClaw\nInterface: VS Code\nShell: AriShell\nStatus: Evolving"
          );
        case "cat":
        case "open":
          if (!Object.hasOwn(files, p))
            return "File not found: " + (arg || "<file>");
          if (cmd === "cat") return localizedText(p, locale.current).trimEnd();
          callback.current(p);
          return "";
        default:
          return "AriShell: command not found: " + cmd;
      }
    }
    function prompt() {
      t.write(
        "\r\x1b[K\x1b[1;32mari@openari\x1b[0m \x1b[94m~" +
          (dir ? "/" + dir : "") +
          "\x1b[0m \x1b[95m❯\x1b[0m " +
          line,
      );
    }
    t.writeln(
      "Welcome to \x1b[95mOpenAri\x1b[0m! Type \x1b[96mhelp\x1b[0m for available commands.",
    );
    prompt();
    t.onData((data) => {
      if (data === "\x1b[A" || data === "\x1b[B") {
        pos = Math.max(
          0,
          Math.min(history.length, pos + (data.endsWith("A") ? -1 : 1)),
        );
        line = history[pos] || "";
        prompt();
      } else if (data === "\t") {
        const word = line.split(/\s/).pop()!,
          base = word.slice(0, word.lastIndexOf("/") + 1);
        const options = (
          line === word
            ? commands
            : /^sudo\s+\S*$/.test(line)
              ? ["login", "edit", "append", "save", "cancel", "logout"]
              : children(resolve(dir, base)).map(
                  (f) => base + nameOf(f) + (directory(f) ? "/" : ""),
                )
        ).filter((f) => f.startsWith(word));
        if (options.length === 1)
          line +=
            options[0].slice(word.length) +
            (options[0].endsWith("/") ? "" : " ");
        else if (options.length) t.write("\n" + options.join("  ") + "\n");
        prompt();
      } else if (data === "\r") {
        if (line.trim() && !/^sudo\s+(login|append)\b/.test(line.trim()))
          history.push(line);
        pos = history.length;
        t.write("\n");
        const out = run();
        if (out) t.writeln(out);
        line = "";
        prompt();
      } else if (data === "\x7f" && line) {
        line = line.slice(0, -1);
        t.write("\b \b");
      } else if (data === "\x03") {
        line = "";
        t.write("\n");
        prompt();
      } else if (!/[\x00-\x1f\x7f]/.test(data)) {
        if (/github_pat_|ghp_/.test(line + data)) {
          line = "";
          t.writeln("\n请在 sudo login 弹窗中输入令牌");
          prompt();
          return;
        }
        line += data;
        t.write(data);
      }
    });
    return () => {
      observer.disconnect();
      t.dispose();
    };
  }, [reset]);
  useEffect(() => {
    term.current!.options.theme = {
      background: light ? "#ffffff" : "#1f1f1f",
      foreground: light ? "#242424" : "#ddd",
      cursor: light ? "#333" : "#ddd",
      green: "#50bc91",
      brightGreen: light ? "#16724e" : "#56d8a5",
      brightMagenta: light ? "#814ac8" : "#bf9aff",
      brightCyan: light ? "#166988" : "#71d7ff",
    };
  }, [light, reset]);
  return <div ref={el} className="shell" />;
}
