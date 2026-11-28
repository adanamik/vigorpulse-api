import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = file => fs.readFileSync(new URL(file, import.meta.url), 'utf8');

test('API workflow uses the protected self-hosted release path', () => {
  const workflow = read('../workflows/deploy.yml');
  const deploy = read('./deploy.sh');
  const activate = read('./activate.mjs');
  const nodeSelector = read('./run-node22.sh');
  const syncEnv = read('./sync-env.mjs');
  const packageJson = JSON.parse(read('../../package.json'));

  assert.match(workflow, /macbook-vigorpulse-api/);
  assert.match(workflow, /secrets\.VIGORPULSE_API_ENV/);
  assert.match(workflow, /with-lock\.rb/);
  assert.match(deploy, /npm ci --no-audit --no-fund/);
  assert.match(deploy, /server\/data\/vigorpulse-api\/uploads/);
  assert.match(nodeSelector, /requires Node\.js 22/);
  assert.equal(packageJson.engines.node, '22.x');
  assert.match(syncEnv, /secret', 'set', 'VIGORPULSE_API_ENV/);
  assert.match(syncEnv, /input: contents/);
  assert.match(activate, /delete process\.env\.VIGORPULSE_API_ENV/);
  assert.match(activate, /Health check failed/);
  assert.match(activate, /previous\.pm2_env\.pm_exec_path/);
});
