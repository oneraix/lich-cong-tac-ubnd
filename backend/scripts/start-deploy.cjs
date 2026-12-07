'use strict';

const { execFileSync, spawn } = require('child_process');
const path = require('path');

const backendRoot = path.resolve(__dirname, '..');

function resolveDirectUrl(databaseUrl) {
  if (!databaseUrl) return undefined;
  try {
    const parsed = new URL(databaseUrl);
    // Supabase Transaction Pooler (6543) does not support DDL/prisma db push;
    // fall back to Session Pooler (5432) if DIRECT_URL was not set explicitly.
    if (parsed.hostname.endsWith('.pooler.supabase.com') && parsed.port === '6543') {
      parsed.port = '5432';
      parsed.searchParams.delete('pgbouncer');
      return parsed.toString();
    }
  } catch {
    // Keep original string if URL parsing fails
  }
  return databaseUrl;
}

function syncPrismaSchema() {
  if (!process.env.DATABASE_URL) {
    console.warn('[start:deploy] DATABASE_URL is not set; skipping prisma db push.');
    return;
  }

  const env = { ...process.env };
  if (!env.DIRECT_URL) {
    env.DIRECT_URL = resolveDirectUrl(env.DATABASE_URL);
  }

  const prismaEntry = require.resolve('prisma/build/index.js', { paths: [backendRoot] });
  console.log('[start:deploy] Syncing Prisma schema to PostgreSQL...');
  execFileSync(process.execPath, [prismaEntry, 'db', 'push', '--skip-generate'], {
    cwd: backendRoot,
    env,
    stdio: 'inherit',
  });
  console.log('[start:deploy] Prisma schema sync completed.');
}

function startApp() {
  const wrapper = path.join(__dirname, 'with-require-esm.cjs');
  const child = spawn(process.execPath, [wrapper, 'dist/main'], {
    cwd: backendRoot,
    env: process.env,
    stdio: 'inherit',
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      if (!child.killed) {
        child.kill(signal);
      }
    });
  }

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });
}

syncPrismaSchema();
startApp();
