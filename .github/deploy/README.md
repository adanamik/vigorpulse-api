# Deployment

Pushes to `main` deploy on the self-hosted `macbook-vigorpulse-api` runner. Configure:

- Actions secret `VIGORPULSE_API_ENV`: the complete production `.env` contents.
- Actions variable `DEPLOY_NODE_BIN` only when Node.js 22 is outside the detected paths.
- PM2 on the runner account. Port `3000` must be available and routed by Cloudflare/Nginx.

The deploy keeps immutable releases under `~/server/releases/vigorpulse-api`, stores the runtime environment at `~/server/secrets/vigorpulse-api.env`, performs an HTTP health check, and restores the previous PM2 process and secret if activation fails.

Install and authenticate GitHub CLI, then enable automatic secret synchronization once:

```sh
gh auth login
git config core.hooksPath .githooks
npm run sync:deploy-env
```

After that, pushes to `main` synchronize the local `.env` to `VIGORPULSE_API_ENV` before GitHub Actions starts. A missing `.env` or failed secret update blocks the push.
