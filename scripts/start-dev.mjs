import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const BACKEND_DIR = path.join(ROOT_DIR, 'backend');

const rawArgs = process.argv.slice(2);
const useTunnel = rawArgs.includes('--tunnel');
const expoArgs = rawArgs.filter((arg) => arg !== '--tunnel');

function killProcessTree(proc) {
  if (!proc || proc.killed || !proc.pid) return;
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(proc.pid), '/t', '/f'], {
        stdio: 'ignore',
      });
    } else {
      proc.kill('SIGTERM');
    }
  } catch {
    // ignore cleanup errors
  }
}

function prefixStream(stream, prefix, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        target.write(`${prefix} ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`${prefix} ${buffer}\n`);
      buffer = '';
    }
  });
}

function main() {
  console.log(
    useTunnel
      ? '🚀 Backend + Frontend (Cloudflare Tünel) tek komutla başlatılıyor...\n'
      : '🚀 Backend + Frontend tek komutla başlatılıyor...\n'
  );

  const backendProc = spawn('npm', ['run', 'start:dev'], {
    cwd: BACKEND_DIR,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  prefixStream(backendProc.stdout, '[backend]', process.stdout);
  prefixStream(backendProc.stderr, '[backend]', process.stderr);

  const frontendCmd = useTunnel ? 'node' : 'npx';
  const frontendArgs = useTunnel
    ? ['scripts/start-tunnel.mjs', ...expoArgs]
    : ['expo', 'start', ...expoArgs];

  const frontendProc = spawn(frontendCmd, frontendArgs, {
    cwd: ROOT_DIR,
    shell: true,
    stdio: 'inherit',
  });

  let shuttingDown = false;
  const cleanup = (exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;

    killProcessTree(frontendProc);
    killProcessTree(backendProc);
    process.exit(exitCode);
  };

  process.on('SIGINT', () => cleanup(0));
  process.on('SIGTERM', () => cleanup(0));

  backendProc.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`\n❌ Backend kapandı (çıkış kodu: ${code ?? 1}).`);
      cleanup(code ?? 1);
    }
  });

  frontendProc.on('exit', (code) => {
    if (!shuttingDown) {
      cleanup(code ?? 0);
    }
  });
}

main();
