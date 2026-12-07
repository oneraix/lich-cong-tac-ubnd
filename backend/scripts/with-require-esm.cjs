'use strict';

const { spawn } = require('child_process');
const path = require('path');

const FLAG = '--experimental-require-module';

function buildEnvWithRequireEsm() {
  const env = { ...process.env };
  const currentOptions = env.NODE_OPTIONS || '';
  const hasFlagSupport =
    typeof process.allowedNodeEnvironmentFlags?.has === 'function' &&
    process.allowedNodeEnvironmentFlags.has(FLAG);

  if (hasFlagSupport && !currentOptions.split(/\s+/).includes(FLAG)) {
    env.NODE_OPTIONS = currentOptions ? `${currentOptions} ${FLAG}` : FLAG;
  }
  return env;
}

const [target, ...args] = process.argv.slice(2);
if (!target) {
  console.error('Usage: node scripts/with-require-esm.cjs <nest|entry-script> [...args]');
  process.exit(1);
}

const scriptPath =
  target === 'nest'
    ? path.resolve(__dirname, '..', 'node_modules', '@nestjs', 'cli', 'bin', 'nest.js')
    : path.resolve(process.cwd(), target);

const child = spawn(process.execPath, [scriptPath, ...args], {
  stdio: 'inherit',
  env: buildEnvWithRequireEsm(),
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
