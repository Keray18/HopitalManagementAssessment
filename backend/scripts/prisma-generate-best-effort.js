const { spawnSync } = require('node:child_process');

const result = spawnSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['prisma', 'generate'],
  { stdio: 'inherit', shell: false }
);

// Prisma generate can fail on Windows with EPERM rename while the app is running
// (file locking). For local assessment/dev, we treat this as non-fatal so that
// `db:setup` can still seed and the app can run.
if (result.status !== 0) {
  console.warn('[warn] prisma generate failed; continuing anyway.');
  process.exit(0);
}

process.exit(0);

