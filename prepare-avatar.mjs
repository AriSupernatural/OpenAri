import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const workspace = resolve("workspace/avatars/petal.jpg");
const target = resolve("public/avatars/petal.jpg");
const source = "https://cdn.coveratlas.com/image/thumb/AMCArtistImages221/v4/61/29/f7/6129f7f2-d7ae-2793-dcf0-8a83eb709435/ami-identity-b7ce039aac2c803c4620ff4ff18920ca-2026-04-28T15-25-52.978Z_cropped.png/3000x3000.jpg";
function jpeg(bytes) {
  return bytes.length > 100 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
}
try {
  let bytes;
  try {
    bytes = await readFile(workspace);
    if (!jpeg(bytes)) throw new Error("Invalid local JPEG");
  } catch {
    const response = await fetch(source, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error("Cover HTTP " + response.status);
    bytes = Buffer.from(await response.arrayBuffer());
    if (!jpeg(bytes) || bytes.length > 20 * 1024 * 1024) throw new Error("Invalid cover JPEG");
    await mkdir(resolve("workspace/avatars"), { recursive: true });
    await writeFile(workspace, bytes);
  }
  await mkdir(resolve("public/avatars"), { recursive: true });
  await writeFile(target, bytes);
  console.log("Prepared local petal avatar.");
} catch (error) {
  console.warn("Petal cover unavailable; the workspace will still build:", error.message);
}
