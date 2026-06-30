import { spawn } from "node:child_process";
import { openSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const logDir = "/tmp/photostudio-preview";

await mkdir(logDir, { recursive: true });

function start(name, args) {
  const out = openSync(`${logDir}/${name}.log`, "a");
  const child = spawn("npm", args, {
    cwd: root,
    detached: true,
    stdio: ["ignore", out, out],
  });

  child.unref();
  return child.pid;
}

const wsPid = start("websocket", ["run", "server"]);
const vitePid = start("vite", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "5174", "--strictPort"]);

console.log(`PhotoStudio preview started`);
console.log(`WebSocket PID: ${wsPid}`);
console.log(`Vite PID: ${vitePid}`);
console.log(`Logs: ${logDir}`);
