// The site on this computer, with a stand-in for Google and GitHub. For tools/accounts.ts. Never use this for a real site.
import { spawn } from 'node:child_process';
const port = '3218', fake = new URL('./fake-sign-in.mjs', import.meta.url).href;
spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-p', port], { stdio: 'inherit',
  env: { ...process.env, NODE_OPTIONS: `--import ${fake}`, BETTER_AUTH_URL: `http://localhost:${port}`,
    GOOGLE_CLIENT_ID: 'test-google', GOOGLE_CLIENT_SECRET: 'test', GITHUB_CLIENT_ID: 'test-github', GITHUB_CLIENT_SECRET: 'test' } });
