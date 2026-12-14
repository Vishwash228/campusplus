import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Sandbox, type CommandResult } from "e2b";

const PROJECT_ROOT = path.resolve(process.cwd());
const PORT = Number.parseInt(process.env.E2B_PORT ?? "3000", 10) || 3000;
const TIMEOUT_MS = Number.parseInt(process.env.E2B_TIMEOUT_MS ?? "3600000", 10) || 3_600_000;
const TEMPLATE = process.env.E2B_DEPLOY_TEMPLATE ?? "base";
const UPLOAD_PREBUILT = (process.env.E2B_UPLOAD_PREBUILT ?? "auto").toLowerCase();
const REQUESTED_MEMORY_MB = process.env.E2B_MEMORY_MB
  ? Number.parseInt(process.env.E2B_MEMORY_MB, 10)
  : 0;

function log(msg: string): void {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[${ts}] ${msg}`);
}

async function runCmd(
  sandbox: Sandbox,
  cmd: string,
  opts: { user?: "root" | "user"; cwd?: string; timeoutMs?: number; label?: string } = {}
): Promise<CommandResult> {
  const label = opts.label ?? cmd.slice(0, 72);
  log(`Running: ${label}`);
  try {
    const wrapped = `export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:$PATH"; if [ -d "$HOME/.nvm/versions/node" ]; then export PATH="$(ls -d "$HOME"/.nvm/versions/node/*/bin 2>/dev/null | tail -n1):$PATH"; fi\n${cmd}`;
    const result = await sandbox.commands.run(wrapped, {
      user: opts.user,
      cwd: opts.cwd,
      shell: ["/bin/bash", "-c"],
      timeoutMs: opts.timeoutMs ?? 300_000,
    });
    if (result.exitCode !== 0) {
      throw new Error(
        `Command failed (${result.exitCode}): ${label}\nSTDOUT:\n${result.stdout.slice(-1500)}\nSTDERR:\n${result.stderr.slice(-1500)}`
      );
    }
    return result;
  } catch (err) {
    const e = err as { result?: CommandResult; message?: string };
    if (e.result) {
      throw new Error(
        `Command exited ${e.result.exitCode}: ${label}\nSTDOUT:\n${(e.result.stdout ?? "").slice(-1500)}\nSTDERR:\n${(e.result.stderr ?? "").slice(-1500)}`
      );
    }
    throw err;
  }
}

function buildArchive(includePrebuilt: boolean): string {
  const archivePath = path.join("/tmp", `campuspulse-deploy-${Date.now()}.tar.gz`);
  // Use --anchored so ./node_modules is excluded while .next/node_modules
  // (Turbopack external package symlinks) stays intact.
  const args = [
    "-czf",
    archivePath,
    "--anchored",
    "--exclude=./node_modules",
    "--exclude=./.git",
    "--exclude=./.env",
    "--exclude=./.env.*",
    "--exclude=./.next/cache",
    "--exclude=./*.log",
  ];
  if (!includePrebuilt) {
    args.push("--exclude=./.next");
  }
  args.push("-C", PROJECT_ROOT, ".");
  log(`Packing project archive (includePrebuilt=${includePrebuilt})...`);
  execFileSync("tar", args, { stdio: "inherit" });
  const sizeMb = (fs.statSync(archivePath).size / (1024 * 1024)).toFixed(2);
  log(`Archive ready: ${archivePath} (${sizeMb} MB)`);
  return archivePath;
}

async function uploadArchive(sandbox: Sandbox, localPath: string, remotePath: string): Promise<void> {
  const data = fs.readFileSync(localPath);
  const chunkSize = 8 * 1024 * 1024; // 8 MB chunks to stay safely within upload limits
  if (data.length <= chunkSize) {
    log(`Uploading archive (${(data.length / (1024 * 1024)).toFixed(2)} MB)...`);
    await sandbox.files.write(remotePath, new Uint8Array(data));
    return;
  }

  const totalParts = Math.ceil(data.length / chunkSize);
  log(`Uploading archive in ${totalParts} chunk(s)...`);
  const partPaths: string[] = [];
  for (let i = 0; i < totalParts; i++) {
    const start = i * chunkSize;
    const end = Math.min(start + chunkSize, data.length);
    const partPath = `${remotePath}.part${String(i).padStart(3, "0")}`;
    await sandbox.files.write(partPath, new Uint8Array(data.subarray(start, end)));
    partPaths.push(partPath);
    log(`  Uploaded chunk ${i + 1}/${totalParts}`);
  }
  await runCmd(
    sandbox,
    `cat ${partPaths.join(" ")} > ${remotePath} && rm -f ${partPaths.join(" ")}`,
    { label: "Reassemble uploaded archive" }
  );
}

async function createPublicSandbox(): Promise<Sandbox> {
  const baseOpts = {
    timeoutMs: TIMEOUT_MS,
    network: {
      allowPublicTraffic: true,
    },
  } as const;

  if (Number.isFinite(REQUESTED_MEMORY_MB) && REQUESTED_MEMORY_MB > 0) {
    try {
      log(
        `Creating E2B sandbox (template=${TEMPLATE}, timeoutMs=${TIMEOUT_MS}, memoryMB=${REQUESTED_MEMORY_MB}, allowPublicTraffic=true)...`
      );
      return await Sandbox.create(TEMPLATE, {
        ...baseOpts,
        memoryMB: REQUESTED_MEMORY_MB,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      log(`Custom memoryMB=${REQUESTED_MEMORY_MB} rejected (${msg.slice(0, 140)}). Retrying with template default...`);
    }
  }

  log(
    `Creating E2B sandbox (template=${TEMPLATE}, timeoutMs=${TIMEOUT_MS}, allowPublicTraffic=true)...`
  );
  return Sandbox.create(TEMPLATE, baseOpts);
}

async function waitForPublicUrl(url: string, attempts = 20, delayMs = 2000): Promise<void> {
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      const body = await res.text();
      if (res.status === 200) {
        log(`Public check OK (${res.status}): ${url} -> ${body.slice(0, 120)}`);
        return;
      }
      log(`Public check attempt ${i}/${attempts}: HTTP ${res.status} -> ${body.slice(0, 160)}`);
      if (res.status === 403 && body.includes("traffic-access-token")) {
        throw new Error(
          `Sandbox is still requiring e2b-traffic-access-token (HTTP 403): ${body}`
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("e2b-traffic-access-token")) throw err;
      log(`Public check attempt ${i}/${attempts} error: ${msg}`);
    }
    await new Promise((r) => setTimeout(r, delayMs));
  }
  throw new Error(`Timed out waiting for public URL to return HTTP 200: ${url}`);
}

async function main(): Promise<void> {
  if (!process.env.E2B_API_KEY) {
    console.error("Error: E2B_API_KEY environment variable is required.");
    console.error("Usage: E2B_API_KEY=<your-key> npx tsx scripts/deploy-e2b.ts");
    process.exit(1);
  }

  const hasLocalBuild = fs.existsSync(path.join(PROJECT_ROOT, ".next", "BUILD_ID"));
  const includePrebuilt =
    UPLOAD_PREBUILT === "true" || (UPLOAD_PREBUILT === "auto" && hasLocalBuild);

  const archivePath = buildArchive(includePrebuilt);
  let sandbox: Sandbox | null = null;

  try {
    sandbox = await createPublicSandbox();
    const publicHost = sandbox.getHost(PORT);
    const publicUrl = `https://${publicHost}`;
    const hasTrafficToken = Boolean(sandbox.trafficAccessToken);

    log(`Sandbox created: ${sandbox.sandboxId}`);
    log(`Public traffic enabled: ${!hasTrafficToken} (trafficAccessToken present: ${hasTrafficToken})`);
    log(`Public URL: ${publicUrl}`);

    if (hasTrafficToken) {
      throw new Error(
        "E2B returned a trafficAccessToken even though allowPublicTraffic: true was requested."
      );
    }

    const sysInfo = await runCmd(
      sandbox,
      `echo "user=$(whoami) arch=$(uname -m) cpus=$(nproc)"; free -m | head -n 2; (node -v 2>/dev/null || echo "node=missing"); (psql --version 2>/dev/null || echo "psql=missing")`,
      { label: "Inspect sandbox environment" }
    );
    console.log(sysInfo.stdout.trim());

    // Ensure PostgreSQL and Node.js 22 are installed
    await runCmd(
      sandbox,
      `set -e
export DEBIAN_FRONTEND=noninteractive
NEED_APT=0
if ! command -v psql >/dev/null 2>&1; then NEED_APT=1; fi
if ! command -v curl >/dev/null 2>&1; then NEED_APT=1; fi
if ! command -v xz >/dev/null 2>&1; then NEED_APT=1; fi
if [ "$NEED_APT" -eq 1 ]; then
  apt-get update -qq
  apt-get install -y -qq --no-install-recommends ca-certificates curl xz-utils postgresql postgresql-client
fi

NODE_OK=0
if command -v node >/dev/null 2>&1; then
  MAJOR=$(node -v | sed 's/^v//' | cut -d. -f1)
  MINOR=$(node -v | sed 's/^v//' | cut -d. -f2)
  if [ "$MAJOR" -gt 22 ] || { [ "$MAJOR" -eq 22 ] && [ "$MINOR" -ge 12 ]; }; then NODE_OK=1; fi
fi
if [ "$NODE_OK" -eq 0 ]; then
  NODE_VER="v22.14.0"
  curl -fsSL "https://nodejs.org/dist/\${NODE_VER}/node-\${NODE_VER}-linux-x64.tar.xz" -o /tmp/node.tar.xz
  tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1
  rm -f /tmp/node.tar.xz
fi
node -v
npm -v
psql --version`,
      { user: "root", timeoutMs: 420_000, label: "Install Node.js 22 and PostgreSQL" }
    );

    // Start PostgreSQL (tuned conservatively for small sandboxes) and configure local database
    await runCmd(
      sandbox,
      `set -e
PG_VER="$(ls /etc/postgresql | head -n1)"
PG_CONF="/etc/postgresql/\${PG_VER}/main/postgresql.conf"
if [ -f "$PG_CONF" ]; then
  sed -i "s/^#*shared_buffers = .*/shared_buffers = 64MB/" "$PG_CONF" || true
  sed -i "s/^#*listen_addresses = .*/listen_addresses = '127.0.0.1'/" "$PG_CONF" || true
fi
service postgresql start || pg_ctlcluster "$PG_VER" main start
su - postgres -c "psql -v ON_ERROR_STOP=1 -c \\"ALTER USER postgres WITH PASSWORD 'postgres';\\""
su - postgres -c "psql -tc \\"SELECT 1 FROM pg_database WHERE datname = 'app_db'\\" | grep -q 1 || psql -v ON_ERROR_STOP=1 -c \\"CREATE DATABASE app_db;\\""
pg_isready -h 127.0.0.1 -p 5432`,
      { user: "root", timeoutMs: 120_000, label: "Start PostgreSQL and create app_db" }
    );

    // Upload and extract project into /app
    await uploadArchive(sandbox, archivePath, "/tmp/campuspulse.tar.gz");
    await runCmd(
      sandbox,
      `set -e
mkdir -p /app
tar -xzf /tmp/campuspulse.tar.gz -C /app
rm -f /tmp/campuspulse.tar.gz
chown -R user:user /app 2>/dev/null || true`,
      { user: "root", timeoutMs: 120_000, label: "Extract project to /app" }
    );

    // Write runtime .env (no E2B API key or traffic token included)
    const demoSecret = crypto.randomBytes(24).toString("base64url");
    const envContent = [
      "DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db",
      `NEXT_PUBLIC_APP_URL=${publicUrl}`,
      "COOKIE_SECURE=true",
      `DEMO_SECRET=${demoSecret}`,
      "NODE_ENV=production",
      "",
    ].join("\n");
    await sandbox.files.write("/app/.env", envContent);
    log("Wrote /app/.env (DATABASE_URL, NEXT_PUBLIC_APP_URL, COOKIE_SECURE, DEMO_SECRET).");

    // Install npm dependencies
    await runCmd(
      sandbox,
      `npm ci --no-audit --no-fund || npm install --no-audit --no-fund`,
      { cwd: "/app", timeoutMs: 480_000, label: "Install npm dependencies" }
    );

    // Push Drizzle schema and seed demo rooms
    await runCmd(
      sandbox,
      `set -e
npx drizzle-kit push --force
npx tsx src/db/seed.ts`,
      { cwd: "/app", timeoutMs: 180_000, label: "Push database schema and seed demo data" }
    );

    // Build if prebuilt .next wasn't uploaded
    if (!includePrebuilt) {
      await runCmd(
        sandbox,
        `npm run build`,
        { cwd: "/app", timeoutMs: 480_000, label: "Build Next.js production bundle" }
      );
    } else {
      log("Using uploaded prebuilt .next bundle.");
    }

    // Start Next.js in the background on 0.0.0.0:PORT and detach cleanly
    log(`Starting Next.js server on 0.0.0.0:${PORT}...`);
    const serverHandle = await sandbox.commands.run(
      `export PATH="/usr/local/bin:$PATH"; if [ -d "$HOME/.nvm/versions/node" ]; then export PATH="$(ls -d "$HOME"/.nvm/versions/node/*/bin 2>/dev/null | tail -n1):$PATH"; fi; exec ./node_modules/.bin/next start --hostname 0.0.0.0 --port ${PORT} >/tmp/campuspulse-next.log 2>&1`,
      {
        cwd: "/app",
        shell: ["/bin/bash", "-c"],
        background: true,
        timeoutMs: 0,
      }
    );
    log(`Next.js background process started (pid=${serverHandle.pid}).`);

    // Wait for local healthcheck inside the sandbox
    await runCmd(
      sandbox,
      `OK=0
for i in $(seq 1 30); do
  if curl -sf "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
    echo "Local healthcheck passed on attempt $i"
    OK=1
    break
  fi
  sleep 1
done
if [ "$OK" -ne 1 ]; then
  echo "Server failed to become healthy. Log tail:"
  tail -n 60 /tmp/campuspulse-next.log || true
  exit 1
fi`,
      { cwd: "/app", timeoutMs: 120_000, label: `Wait for local /api/health on port ${PORT}` }
    );

    // Verify binding to 0.0.0.0 and memory headroom
    const bindInfo = await runCmd(
      sandbox,
      `ss -tlnp 2>/dev/null | grep ":${PORT}" || netstat -tlnp 2>/dev/null | grep ":${PORT}" || true; free -m | head -n 2`,
      { label: `Verify port ${PORT} listener and memory` }
    );
    console.log(bindInfo.stdout.trim());

    // Verify public URL WITHOUT any e2b-traffic-access-token header
    await waitForPublicUrl(`${publicUrl}/api/health`);
    const homeRes = await fetch(`${publicUrl}/`, { signal: AbortSignal.timeout(10_000) });
    log(`Public GET / -> HTTP ${homeRes.status}`);
    if (homeRes.status !== 200) {
      throw new Error(`Expected HTTP 200 for ${publicUrl}/, got ${homeRes.status}`);
    }

    const roomsRes = await fetch(`${publicUrl}/api/rooms`, { signal: AbortSignal.timeout(10_000) });
    const roomsBody = await roomsRes.text();
    log(`Public GET /api/rooms -> HTTP ${roomsRes.status} (${roomsBody.slice(0, 140)}...)`);

    const qrRes = await fetch(`${publicUrl}/host/482910/qr`, { signal: AbortSignal.timeout(10_000) });
    const qrHtml = await qrRes.text();
    const hasPublicJoinUrl = qrHtml.includes(`${publicUrl}/join?code=482910`);
    log(`Public GET /host/482910/qr -> HTTP ${qrRes.status} (embeds public join URL: ${hasPublicJoinUrl})`);

    // Detach from the background command handle without killing the server
    await serverHandle.disconnect();

    console.log("\n==========================================");
    console.log("CampusPulse is LIVE with public traffic!");
    console.log(`Sandbox ID : ${sandbox.sandboxId}`);
    console.log(`Public URL : ${publicUrl}`);
    console.log(`Join Demo  : ${publicUrl}/join?code=482910`);
    console.log(`Summary    : ${publicUrl}/room/739204/summary`);
    console.log(`Timeout    : ${Math.round(TIMEOUT_MS / 60000)} minutes`);
    console.log("==========================================\n");
  } catch (err) {
    if (sandbox && process.env.E2B_KEEP_ON_FAILURE !== "true") {
      log(`Cleaning up failed sandbox ${sandbox.sandboxId}...`);
      await sandbox.kill().catch(() => {});
    }
    throw err;
  } finally {
    try {
      fs.unlinkSync(archivePath);
    } catch {
      // ignore
    }
  }
}

main().catch((err) => {
  console.error("Deployment failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
