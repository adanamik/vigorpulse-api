import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const envFile = path.join(root, '.env');
if (!fs.existsSync(envFile) || !fs.statSync(envFile).isFile()) throw new Error(`Local environment file not found: ${envFile}`);

const contents = fs.readFileSync(envFile);
const text = contents.toString('utf8');
if (!text.trim()) throw new Error(`Local environment file is empty: ${envFile}`);
for (const key of ['DB_HOST', 'DB_USER', 'DB_PASS', 'DB_NAME', 'JWT_SECRET']) {
  if (!new RegExp(`^${key}\\s*=\\s*.+$`, 'm').test(text)) throw new Error(`Local .env must contain ${key}`);
}

const remote = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8' }).trim();
const repository = remote.match(/github\.com(?::|\/)([^/]+\/[^/]+?)(?:\.git)?$/)?.[1];
if (!repository) throw new Error('The origin remote is not a GitHub repository');

const result = spawnSync(
  'gh',
  ['secret', 'set', 'VIGORPULSE_API_ENV', '--repo', repository],
  { cwd: root, input: contents, stdio: ['pipe', 'inherit', 'inherit'] },
);
if (result.error?.code === 'ENOENT') throw new Error('GitHub CLI is required: install gh and run gh auth login');
if (result.error) throw result.error;
if (result.status !== 0) throw new Error('Could not synchronize the local environment to GitHub Actions');

console.log('Synchronized local .env for VigorPulse API deployment');
