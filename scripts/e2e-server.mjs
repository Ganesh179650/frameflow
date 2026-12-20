/**
 * E2E server bootstrap: ephemeral in-memory MongoDB + seed + Next dev server.
 * Used by Playwright's webServer so e2e runs need no external Atlas access.
 *
 * Notes:
 * - MongoDB 4.4 is used because 5.0+ binaries require AVX (absent on some
 *   CPUs/CI runners) and 4.4 still links against OpenSSL 1.1.
 * - On OpenSSL-3-only distros we fetch libssl1.1 into /tmp and inject it via
 *   LD_LIBRARY_PATH for the mongod child process.
 */
import { MongoMemoryServer } from "mongodb-memory-server";
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const PORT = 27317;
const LIBSSL_DIR = "/tmp/frameflow-libssl11/usr/lib/x86_64-linux-gnu";
const LIBSSL_DEB =
  "http://security.ubuntu.com/ubuntu/pool/main/o/openssl/libssl1.1_1.1.1f-1ubuntu2.24_amd64.deb";

if (!existsSync(`${LIBSSL_DIR}/libcrypto.so.1.1`)) {
  console.log("[e2e] Fetching libssl1.1 for mongod 4.4 …");
  spawnSync("mkdir", ["-p", "/tmp/frameflow-libssl11"]);
  const dl = spawnSync("curl", ["-sfL", "-o", "/tmp/libssl1.1.deb", LIBSSL_DEB]);
  if (dl.status !== 0) {
    console.error("[e2e] Could not download libssl1.1 — e2e requires OpenSSL 1.1 compat");
    process.exit(1);
  }
  spawnSync("dpkg-deb", ["-x", "/tmp/libssl1.1.deb", "/tmp/frameflow-libssl11"]);
}
process.env.LD_LIBRARY_PATH = `${LIBSSL_DIR}:${process.env.LD_LIBRARY_PATH ?? ""}`;

function run(cmd, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { env, stdio: "inherit", shell: false });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`))));
  });
}

const mongod = await MongoMemoryServer.create({
  instance: { port: PORT, dbName: "frameflow-e2e", ip: "127.0.0.1" },
  binary: { version: "4.4.29" },
});
const uri = mongod.getUri();
console.log(`[e2e] MongoDB memory server at ${uri}`);

const env = { ...process.env, MONGODB_URI: uri };

try {
  await run("npx", ["tsx", "scripts/seed.ts"], env);
  console.log("[e2e] Seed complete");
  // Production build avoids dev-compile stalls that make e2e flaky.
  await run("npm", ["run", "build"], env);
  console.log("[e2e] Build complete");
} catch (err) {
  console.error("[e2e] Setup failed:", err);
  await mongod.stop();
  process.exit(1);
}

const next = spawn("npm", ["run", "start"], { env, stdio: "inherit", shell: false });

function shutdown() {
  next.kill("SIGTERM");
  mongod.stop().finally(() => process.exit(0));
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
next.on("exit", (code) => {
  console.log(`[e2e] next dev exited ${code}`);
  shutdown();
});
