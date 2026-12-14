import * as monaco from "monaco-editor/esm/vs/editor/editor.api";
import "monaco-editor/esm/vs/editor/contrib/find/browser/findController";
import "monaco-editor/esm/vs/editor/contrib/folding/browser/folding";
import "monaco-editor/esm/vs/basic-languages/markdown/markdown.contribution";
import Worker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import { useEffect, useRef } from "react";
import { files } from "./fs";
Object.assign(self, { MonacoEnvironment: { getWorker: () => new Worker() } });
monaco.editor.defineTheme("modern", {
  base: "vs-dark",
  inherit: true,
  rules: [],
  colors: { "editor.background": "#1f1f1f" },
});
export default function Raw({ path, light }: { path: string; light: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const editor = monaco.editor.create(host.current!, {
      readOnly: true,
      automaticLayout: true,
      language: "markdown",
      value: files[path],
      padding: { top: 16 },
      fontSize: 14,
      wordWrap: "on",
      minimap: { enabled: true },
      folding: true,
      lineNumbers: "on",
      scrollBeyondLastLine: false,
    });
    return () => editor.dispose();
  }, [path]);
  useEffect(() => monaco.editor.setTheme(light ? "vs" : "modern"), [light]);
  return <div className="raw" ref={host} />;
}
