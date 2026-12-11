import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const children = [];
let shuttingDown = false;

function stopAll(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  process.exitCode = exitCode;
  for (const child of children) {
    if (child.exitCode === null) child.kill();
  }
}

function startService(label, command, args, cwd = projectRoot) {
  console.log(`Starting ${label}...`);
  const useWindowsShell = process.platform === "win32";
  const child = useWindowsShell
    ? spawn([command, ...args].map((value) => `"${value.replaceAll('"', '\\"')}"`).join(" "), {
        cwd,
        stdio: "inherit",
        shell: true,
      })
    : spawn(command, args, {
        cwd,
        stdio: "inherit",
        shell: false,
      });
  children.push(child);
  child.on("error", (error) => {
    console.error(`Could not start ${label}: ${error.message}`);
    stopAll(1);
  });
  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    if (code !== 0) console.error(`${label} exited unexpectedly${signal ? ` (${signal})` : ` with code ${code}`}.`);
    stopAll(code ?? 1);
  });
}

process.on("SIGINT", () => stopAll());
process.on("SIGTERM", () => stopAll());

startService(
  "Household API",
  process.platform === "win32" ? "mvn.cmd" : "mvn",
  ["spring-boot:run"],
  resolve(projectRoot, "backend"),
);
startService(
  "Vite development server",
  process.platform === "win32" ? "npm.cmd" : "npm",
  ["run", "dev"],
);
