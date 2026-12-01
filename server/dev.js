import { spawn } from "node:child_process";

const isWin = process.platform === "win32";
const children = [];

function launch(command, args, label) {
  const proc = spawn(command, args, {
    stdio: "inherit",
    shell: isWin,
  });
  proc.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`[${label}] berhenti dengan kode ${code}`);
    }
  });
  children.push(proc);
  return proc;
}

launch("node", ["--watch", "server/index.js"], "backend");
launch("npx", ["vite"], "frontend");

function shutdown() {
  for (const child of children) {
    child.kill();
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
