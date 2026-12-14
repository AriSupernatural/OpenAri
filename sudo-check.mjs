import assert from "node:assert/strict";
import { createServer } from "vite";
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
const real = globalThis.fetch;
try {
  const { verify, readDraft, publish, validate, sync } =
    await server.ssrLoadModule("/src/github.ts");
  const token = "github_pat_" + "mock";
  let id = 1,
    conflict = false,
    writes = 0;
  globalThis.fetch = async (url, init) => {
    if (url.startsWith("https://raw.githubusercontent.com/")) {
      assert.equal(init.headers, undefined);
      return new Response("# Public");
    }
    assert.equal(init.headers.Authorization, "Bearer " + token);
    if (url.endsWith("/user")) return Response.json({ id });
    if (url.endsWith("/OpenAri"))
      return Response.json({ owner: { id }, permissions: { push: true } });
    assert.ok(url.includes("/contents/workspace/SOUL.md"));
    if (init.method === "GET")
      return Response.json({
        type: "file",
        sha: "prev",
        encoding: "base64",
        content: btoa("# Soul"),
      });
    const body = JSON.parse(init.body);
    assert.equal(body.sha, "prev");
    assert.equal(body.branch, "main");
    assert.equal(Buffer.from(body.content, "base64").toString(), "# 月光 🌙");
    if (conflict) return new Response(null, { status: 409 });
    writes++;
    return Response.json({ commit: { sha: "result" } });
  };
  await assert.rejects(verify(token), /仅限/);
  id = 217578792;
  await verify(token);
  await assert.rejects(readDraft("../package.json", token));
  const draft = await readDraft("SOUL.md", token);
  assert.equal(draft.text, "# Soul");
  await assert.rejects(publish(draft, token), /没有改动/);
  draft.text = "# 月光 🌙";
  assert.equal(await publish(draft, token), "result");
  conflict = true;
  await assert.rejects(publish(draft, token), /远端文件已更新/);
  assert.throws(() => validate("IDENTITY.md", "missing heading"));
  assert.throws(() => validate("SOUL.md", token));
  assert.equal(writes, 1);
  const files = {};
  await sync((p, v) => (files[p] = v));
  assert.equal(files["SOUL.md"], "# Public");
  console.log("sudo tests passed");
} finally {
  globalThis.fetch = real;
  await server.close();
}
