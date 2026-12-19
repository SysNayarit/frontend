import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(
  new URL("../", import.meta.url),
);

export default defineConfig({
  root,
  cacheDir: resolve(
    root,
    "node_modules/.cache/siga-architecture",
  ),
  test: {
    include: [
      "architecture/frontend-architecture.test.mts",
    ],
    environment: "node",
    globals: false,
  },
});