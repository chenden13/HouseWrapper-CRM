const { execSync } = require('child_process');
const fs = require('fs');

const webRoot = 'C:\\housewrapper-web-app';

function run(cmd, opts = {}) {
  return execSync(cmd, {
    cwd: webRoot,
    encoding: 'utf8',
    stdio: 'pipe',
    ...opts,
  });
}

try {
  console.log('1. Checking existing Git Credential Manager accounts...');
  try {
    const accounts = run('git credential-manager github list');
    console.log('Stored GitHub accounts:\n' + (accounts.trim() || '(none)'));
  } catch (e) {
    console.log('Could not list accounts:', e.stderr || e.message);
  }

  console.log('2. Attempting non-interactive push with origin (housewrapper2022@github.com)...');
  let pushed = false;
  try {
    const out = run('git push origin main', {
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' },
    });
    console.log('Push succeeded immediately!\n' + out);
    pushed = true;
  } catch (e) {
    console.log('Non-interactive push failed:', (e.stderr || e.message).trim());
  }

  if (!pushed) {
    console.log('3. Launching browser authentication for housewrapper2022...');
    try {
      execSync('git credential-manager github login --username housewrapper2022 --web', {
        cwd: webRoot,
        stdio: 'inherit',
      });
      console.log('4. Browser login finished! Pushing to origin/main...');
      execSync('git push origin main', {
        cwd: webRoot,
        stdio: 'inherit',
      });
      pushed = true;
      console.log('5. Push succeeded after browser login!');
    } catch (loginErr) {
      console.error('Login/Push error:', loginErr.message);
      process.exit(1);
    }
  }
} finally {
  try {
    fs.unlinkSync(__filename);
  } catch (e) {}
}

