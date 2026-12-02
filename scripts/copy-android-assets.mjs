import { cpSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const androidPublicDir = path.join(repositoryRoot, "android-web", "public");

mkdirSync(androidPublicDir, { recursive: true });
cpSync(path.join(repositoryRoot, "public"), androidPublicDir, {
  recursive: true,
  force: true,
});
