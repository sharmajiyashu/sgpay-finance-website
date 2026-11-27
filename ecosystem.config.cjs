const path = require('path');
const fs = require('fs');

// Ensure logs directory exists
try {
  const logsDir = path.join(__dirname, 'logs');
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }
} catch (e) {
  // Ignore if logs directory creation is not permitted
}

// Read PORT from .env if present
let port = 3000;
try {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const match = envContent.match(/^\s*PORT\s*=\s*['"]?(\d+)['"]?/m);
    if (match && match[1]) {
      port = parseInt(match[1], 10);
    }
  }
} catch (e) {
  // fallback to 3000
}

const nextBin = path.join(__dirname, 'node_modules/next/dist/bin/next');
const useDirectNext = fs.existsSync(nextBin);

module.exports = {
  apps: [
    {
      name: 'sg_website',
      // Run next directly if node_modules exists, otherwise fallback to npm
      script: useDirectNext ? nextBin : 'npm',
      args: useDirectNext ? `start -p ${port}` : `run start -- -p ${port}`,
      interpreter: useDirectNext ? 'node' : 'none',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: port
      },
      error_file: path.join(__dirname, 'logs/pm2-error.log'),
      out_file: path.join(__dirname, 'logs/pm2-out.log'),
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_restarts: 10,
      min_uptime: '10s'
    }
  ]
};
