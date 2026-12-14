import { getConnectionString } from "@netlify/database";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

/**
 * Supported PostgreSQL connection string environment variables (in priority order):
 * - NETLIFY_DB_URL: current Netlify Database (@netlify/database) integration
 * - NETLIFY_DATABASE_URL: legacy Netlify DB / Neon extension (@netlify/neon)
 * - DATABASE_URL: standard PostgreSQL connection string (local dev / self-hosted)
 */
export const SUPPORTED_DATABASE_ENV_VARS = [
  "NETLIFY_DB_URL",
  "NETLIFY_DATABASE_URL",
  "DATABASE_URL",
] as const;

/**
 * Supported direct (unpooled) connection string environment variables, used for
 * features that need a persistent session connection such as PostgreSQL LISTEN/NOTIFY.
 */
export const SUPPORTED_DIRECT_DATABASE_ENV_VARS = [
  "NETLIFY_DATABASE_URL_UNPOOLED",
  ...SUPPORTED_DATABASE_ENV_VARS,
] as const;

const SSL_MODES_TREATED_AS_VERIFY_FULL = new Set(["prefer", "require", "verify-ca"]);

// Properties accessed during module/bundler/Promise/React inspection that must
// never trigger lazy database initialization.
const IGNORED_PROXY_PROPS = new Set<PropertyKey>([
  "then",
  "catch",
  "finally",
  "__esModule",
  "default",
  "$$typeof",
  "toJSON",
  "constructor",
  "prototype",
  Symbol.toStringTag,
  Symbol.toPrimitive,
  Symbol.iterator,
  Symbol.asyncIterator,
  Symbol.for("nodejs.util.inspect.custom"),
]);

type NetlifyGlobal = typeof globalThis & {
  Netlify?: {
    env?: {
      get(key: string): string | undefined;
    };
  };
  __campusPulseDbPool?: Pool;
  __campusPulseDb?: Database;
  __campusPulseDbUrl?: string;
};

const globalForDb = globalThis as NetlifyGlobal;

function readEnv(name: string): string | null {
  const fromNetlify = globalForDb.Netlify?.env?.get(name)?.trim();
  if (fromNetlify) return fromNetlify;
  const fromProcess = process.env[name]?.trim();
  if (fromProcess) return fromProcess;
  return null;
}

export function withExplicitSslMode(connectionString: string): string {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    return connectionString;
  }
  if (url.searchParams.getAll("uselibpqcompat").at(-1) === "true") {
    return connectionString;
  }
  const sslMode = url.searchParams.getAll("sslmode").at(-1) ?? null;
  if (sslMode === null || !SSL_MODES_TREATED_AS_VERIFY_FULL.has(sslMode)) {
    return connectionString;
  }
  url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}

/**
 * Resolves the active database connection string without throwing.
 * Never invoked at module import time.
 */
export function resolveDatabaseUrl(): string | null {
  try {
    const netlifyUrl = getConnectionString()?.trim();
    if (netlifyUrl) return netlifyUrl;
  } catch {
    // @netlify/database throws MissingDatabaseConnectionError outside a
    // configured Netlify Database environment; fall through to env vars.
  }

  for (const name of SUPPORTED_DATABASE_ENV_VARS) {
    const value = readEnv(name);
    if (value) return value;
  }

  return null;
}

/**
 * Resolves a direct (unpooled) database connection string if available,
 * falling back to the standard connection string. Never throws.
 */
export function resolveDirectDatabaseUrl(): string | null {
  const unpooled = readEnv("NETLIFY_DATABASE_URL_UNPOOLED");
  if (unpooled) return unpooled;
  return resolveDatabaseUrl();
}

/**
 * Resolves and validates the database connection string.
 * Called lazily only when a database pool/query is actually requested.
 */
export function getDatabaseUrl(): string {
  const url = resolveDatabaseUrl();
  if (!url) {
    throw new Error(
      `Database connection string is not configured. Set one of: ${SUPPORTED_DATABASE_ENV_VARS.join(", ")}.`
    );
  }
  return url;
}

export function getPool(): Pool {
  const rawUrl = getDatabaseUrl();
  const connectionString = withExplicitSslMode(rawUrl);

  if (globalForDb.__campusPulseDbPool && globalForDb.__campusPulseDbUrl === connectionString) {
    return globalForDb.__campusPulseDbPool;
  }

  if (globalForDb.__campusPulseDbPool) {
    void globalForDb.__campusPulseDbPool.end().catch(() => {});
    globalForDb.__campusPulseDb = undefined;
  }

  const nextPool = new Pool({ connectionString });
  globalForDb.__campusPulseDbPool = nextPool;
  globalForDb.__campusPulseDbUrl = connectionString;
  return nextPool;
}

export function getDb(): Database {
  const activePool = getPool();
  if (!globalForDb.__campusPulseDb) {
    globalForDb.__campusPulseDb = drizzle(activePool, { schema });
  }
  return globalForDb.__campusPulseDb;
}

/**
 * Closes the cached pg.Pool if one was created. Safe to call even when no
 * connection was ever initialized (e.g. inside a script's finally block).
 */
export async function closePool(): Promise<void> {
  const existing = globalForDb.__campusPulseDbPool;
  globalForDb.__campusPulseDbPool = undefined;
  globalForDb.__campusPulseDb = undefined;
  globalForDb.__campusPulseDbUrl = undefined;
  if (existing) {
    await existing.end();
  }
}

function createLazyProxy<T extends object>(getter: () => T, tag: string): T {
  return new Proxy({} as T, {
    get(_target, prop) {
      if (prop === Symbol.toStringTag) return tag;
      if (IGNORED_PROXY_PROPS.has(prop)) return undefined;
      const instance = getter();
      const value = Reflect.get(instance, prop, instance);
      return typeof value === "function" ? value.bind(instance) : value;
    },
  });
}

export const pool: Pool = createLazyProxy(getPool, "LazyPgPool");
export const db: Database = createLazyProxy(getDb, "LazyDrizzleDatabase");
