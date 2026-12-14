import * as monaco from "monaco-editor/esm/vs/editor/editor.api";
import "monaco-editor/esm/vs/editor/contrib/find/browser/findController";
import "monaco-editor/esm/vs/editor/contrib/folding/browser/folding";
import "monaco-editor/esm/vs/basic-languages/markdown/markdown.contribution";
import Worker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import { useEffect, useRef } from "react";

Object.assign(self, { MonacoEnvironment: { getWorker: () => new Worker() } });
monaco.editor.defineTheme("modern", {
  base: "vs-dark",
  inherit: true,
  rules: [],
  colors: { "editor.background": "#1f1f1f" },
});
export default function Raw({
  value,
  editable,
  busy,
  change,
  light,
}: {
  value: string;
  editable: boolean;
  busy: boolean;
  change: (text: string) => void;
  light: boolean;
}) {
  const instance = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const editor = monaco.editor.create(host.current!, {
      readOnly: !editable || busy,
      automaticLayout: true,
      language: "markdown",
      value,
      padding: { top: 16 },
      fontSize: 14,
      wordWrap: "on",
      minimap: { enabled: true },
      folding: true,
      lineNumbers: "on",
      scrollBeyondLastLine: false,
    });
    instance.current = editor;
    if (editable) {
      editor.onDidChangeModelContent(() => change(editor.getValue()));
      editor.focus();
    }
    return () => editor.dispose();
  }, []);
  useEffect(() => {
    instance.current?.updateOptions({ readOnly: !editable || busy });
  }, [editable, busy]);
  useEffect(() => monaco.editor.setTheme(light ? "vs" : "modern"), [light]);
  return <div className="raw" ref={host} />;
}
