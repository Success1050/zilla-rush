// Throwaway database for the automated tests only, on 127.0.0.1:5434.
// Your real development database is the one in apps/api/.env.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const data = join(root, ".local", "pgdata");
const exe = process.platform === "win32" ? ".exe" : "";
function findBin() {
  if (process.env.PG_BIN) return process.env.PG_BIN;
  const base = "C:/Program Files/PostgreSQL";
  if (process.platform === "win32" && existsSync(base)) {
    const newest = readdirSync(base).sort((a, b) => Number(b) - Number(a))[0];
    if (newest) return join(base, newest, "bin");
  }
  return "";
}
const bin = findBin();
const tool = (name) => (bin ? join(bin, name + exe) : name);
const run = (name, args) => spawnSync(tool(name), args, { encoding: "utf8" });
const ready = () => run("pg_isready", ["-h", "127.0.0.1", "-p", "5434"]).status === 0;

if (process.argv[2] === "migrate") {
  const env = { ...process.env, DATABASE_URL: "postgresql://zilla@127.0.0.1:5434/zilla_test?schema=public" };
  process.exit(spawnSync("npx prisma migrate deploy", { cwd: join(root, "apps", "api"), env, shell: true, stdio: "inherit" }).status ?? 1);
} else if (process.argv[2] === "stop") {
  console.log(run("pg_ctl", ["-D", data, "-m", "fast", "stop"]).stdout);
} else if (ready()) {
  console.log("Test database already running on 127.0.0.1:5434");
} else {
  if (!existsSync(join(data, "PG_VERSION"))) {
    mkdirSync(join(root, ".local"), { recursive: true });
    const r = run("initdb", ["-D", data, "-U", "zilla", "--auth=trust", "-E", "UTF8"]);
    if (r.status !== 0) throw new Error(r.stderr || "initdb was not found. Install PostgreSQL or set PG_BIN.");
  }
  const log = join(root, ".local", "postgres.log");
  if (process.platform === "win32") {
    // Needs its own hidden console: sharing ours kills it when this script's tools exit.
    const q = (v) => `'${v.replaceAll("'", "''")}'`;
    const args = `-D "${data}" -p 5434 -c listen_addresses=127.0.0.1`;
    const r = spawnSync("powershell", ["-NoProfile", "-Command", `Start-Process -WindowStyle Hidden -FilePath ${q(tool("postgres"))} -ArgumentList ${q(args)} -RedirectStandardError ${q(log)}`], { stdio: "ignore" });
    if (r.status !== 0) throw new Error("Could not start Postgres");
  } else {
    const r = run("pg_ctl", ["-D", data, "-l", log, "-o", "-p 5434 -c listen_addresses=127.0.0.1", "start"]);
    if (r.status !== 0) throw new Error(r.stderr);
  }
  const until = Date.now() + 30000;
  while (!ready()) {
    if (Date.now() > until) throw new Error("Postgres did not start. See .local/postgres.log");
    await new Promise((r) => setTimeout(r, 400));
  }
  for (const name of ["zilla_test"]) {
    const r = run("createdb", ["-h", "127.0.0.1", "-p", "5434", "-U", "zilla", name]);
    if (r.status !== 0 && !r.stderr.includes("already exists")) throw new Error(r.stderr);
  }
  console.log("Test database running on 127.0.0.1:5434");
}
