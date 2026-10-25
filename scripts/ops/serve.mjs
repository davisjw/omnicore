#!/usr/bin/env node
/**
 * Production console for Ubuntu and Docker.
 * Uses the Vite preview server so the built bundle matches `npm run build`.
 * Host and port come from OMNICORE_HOST / OMNICORE_PORT (default 0.0.0.0:8080).
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const host = process.env.OMNICORE_HOST || "0.0.0.0";
const port = String(process.env.OMNICORE_PORT || "8080");
const node = process.execPath;
const wrapper = join(root, "scripts/with-app-env.mjs");
const viteBin = join(root, "node_modules/vite/bin/vite.js");

const child = spawn(
  node,
  [wrapper, node, viteBin, "preview", "--host", host, "--port", port, "--strictPort"],
  { cwd: root, stdio: "inherit", env: process.env },
);

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("error", (err) => {
  console.error("[omnicore] failed to start:", err?.message || err);
  process.exit(127);
});

child.on("exit", (code, signal) => {
  if (signal) process.exit(1);
  process.exit(code ?? 0);
});
