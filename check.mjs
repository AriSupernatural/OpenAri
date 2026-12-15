import { createServer } from "vite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { files, paths, resolve, children, directory, owner, localizedText } =
    await server.ssrLoadModule("/src/fs.ts");
  assert.equal(paths.length, 13);
  assert.equal(children("skills").length, 5);
  assert.equal(children("").length, 9);
  assert.equal(resolve("skills/chess", "../../../../SOUL.md"), "SOUL.md");
  assert.equal(resolve("skills", "/IDENTITY.md"), "IDENTITY.md");
  assert.equal(
    resolve("skills/technology", "../ai/SKILL.md"),
    "skills/ai/SKILL.md",
  );
  assert.ok(owner);
  const english = JSON.parse(readFileSync("src/content.en.json", "utf8"));
  assert.deepEqual(Object.keys(english).sort(), [...paths].sort());
  for (const p of paths) {
    assert.equal(localizedText(p, true), files[p]);
    assert.equal(localizedText(p, false), english[p]);
    assert.ok(english[p].trim());
    if (p.startsWith("skills/")) assert.ok(english[p].startsWith("---\nname: " + p.split("/")[1] + "\ndescription: "));
    assert.equal(files[p], readFileSync("workspace/" + p, "utf8"));
    assert.ok(!directory(p));
    if (p.startsWith("skills/"))
      assert.ok(
        files[p].startsWith(
          "---\nname: " + p.split("/")[1] + "\ndescription: ",
        ),
      );
  }
  console.log("Workspace contents, paths and skill checks passed");
} finally {
  await server.close();
}
