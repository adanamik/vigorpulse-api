import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const release = path.dirname(fileURLToPath(import.meta.url));
const entry = path.join(release, 'dist/src/main.js');
const processName = 'VigorPulse API';
const port = 3000;
const secretDir = path.join(process.env.HOME, 'server/secrets');
const envFile = path.join(secretDir, 'vigorpulse-api.env');
const secret = process.env.VIGORPULSE_API_ENV;

if (!secret?.trim()) throw new Error('VIGORPULSE_API_ENV is empty');
delete process.env.VIGORPULSE_API_ENV;
if (!fs.existsSync(entry)) throw new Error(`Missing API entrypoint: ${entry}`);

function pm2(args) {
  return execFileSync('pm2', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function findProcess() {
  const matches = JSON.parse(pm2(['jlist'])).filter(item => item.name === processName);
  if (matches.length > 1) throw new Error(`Duplicate PM2 process: ${processName}`);
  return matches[0] ?? null;
}

function start(script, cwd, env, nodeArgs = []) {
  const configPath = path.join(release, `.pm2-${process.pid}.json`);
  const config = {
    apps: [{
      name: processName,
      script,
      cwd,
      interpreter: process.execPath,
      node_args: nodeArgs,
      exec_mode: 'fork',
      instances: 1,
      env: { ...env, PORT: String(port) },
    }],
  };
  try {
    fs.writeFileSync(configPath, JSON.stringify(config), { mode: 0o600 });
    pm2(['start', configPath]);
  } finally {
    fs.rmSync(configPath, { force: true });
  }
}

async function healthy() {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(2000) });
      if (response.status < 500) return true;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  return false;
}

fs.mkdirSync(secretDir, { recursive: true });
const previousSecret = fs.existsSync(envFile) ? fs.readFileSync(envFile) : null;
const temporaryEnv = `${envFile}.next-${process.pid}`;
fs.writeFileSync(temporaryEnv, secret.endsWith('\n') ? secret : `${secret}\n`, { mode: 0o600 });
fs.renameSync(temporaryEnv, envFile);

const previous = findProcess();
try {
  if (previous) pm2(['delete', processName]);
  start(entry, release, {}, [`--env-file=${envFile}`]);
  if (!(await healthy())) throw new Error(`Health check failed on port ${port}`);
  pm2(['save']);
  console.log(`Activated ${processName} on ${port}`);
} catch (error) {
  const running = findProcess();
  if (running) pm2(['delete', processName]);
  if (previousSecret) fs.writeFileSync(envFile, previousSecret, { mode: 0o600 });
  else fs.rmSync(envFile, { force: true });
  if (previous) {
    start(
      previous.pm2_env.pm_exec_path,
      previous.pm2_env.pm_cwd,
      previous.pm2_env.env ?? {},
      previous.pm2_env.node_args ?? [],
    );
    pm2(['save']);
  }
  throw error;
}
