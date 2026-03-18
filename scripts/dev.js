import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nodeExecutable = process.execPath;
const viteEntrypoint = path.join(rootDirectory, "node_modules", "vite", "bin", "vite.js");

function startProcess(label, command, args) {
  const child = spawn(command, args, {
    cwd: rootDirectory,
    stdio: "inherit",
    shell: false,
  });

  child.on("exit", (code) => {
    if (code !== 0) {
      console.error(`${label} exited with code ${code}`);
      process.exit(code || 1);
    }
  });

  return child;
}

const server = startProcess("server", nodeExecutable, ["server/index.js"]);
const client = startProcess("client", nodeExecutable, [viteEntrypoint]);

function shutdown() {
  server.kill();
  client.kill();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);