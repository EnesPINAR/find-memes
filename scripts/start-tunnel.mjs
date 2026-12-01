import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const ENV_LOCAL_PATH = path.join(ROOT_DIR, '.env.local');
const BACKEND_URL = 'http://localhost:3000';
const TUNNEL_URL_REGEX = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i;
const STARTUP_TIMEOUT_MS = 30000;

function hasGlobalCloudflared() {
  const probe = spawnSync('cloudflared', ['--version'], {
    stdio: 'ignore',
    shell: true,
  });
  return probe.status === 0;
}

function upsertEnvLocal(tunnelUrl) {
  let content = '';
  if (fs.existsSync(ENV_LOCAL_PATH)) {
    content = fs.readFileSync(ENV_LOCAL_PATH, 'utf8');
  }

  const line = `EXPO_PUBLIC_TUNNEL_URL=${tunnelUrl}`;
  const keyRegex = /^EXPO_PUBLIC_TUNNEL_URL=.*$/m;

  if (keyRegex.test(content)) {
    content = content.replace(keyRegex, line);
  } else {
    const trimmed = content.trimEnd();
    content = trimmed ? `${trimmed}\n${line}\n` : `${line}\n`;
  }

  fs.writeFileSync(ENV_LOCAL_PATH, content, 'utf8');
}

function main() {
  const useGlobal = hasGlobalCloudflared();
  const cmd = useGlobal ? 'cloudflared' : 'npx';
  const args = useGlobal
    ? ['tunnel', '--url', BACKEND_URL]
    : ['--yes', 'cloudflared', 'tunnel', '--url', BACKEND_URL];

  console.log('🚇 Cloudflare backend tüneli başlatılıyor...');

  const tunnelProc = spawn(cmd, args, {
    cwd: ROOT_DIR,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let expoProc = null;
  let resolvedUrl = null;
  let shuttingDown = false;

  const cleanup = (exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;

    if (expoProc && !expoProc.killed) {
      expoProc.kill();
    }
    if (tunnelProc && !tunnelProc.killed) {
      tunnelProc.kill();
    }
    process.exit(exitCode);
  };

  process.on('SIGINT', () => cleanup(0));
  process.on('SIGTERM', () => cleanup(0));

  const timeoutId = setTimeout(() => {
    if (!resolvedUrl) {
      console.error(
        '❌ 30 saniye içinde Cloudflare tünel adresi alınamadı. İnternet bağlantınızı ve cloudflared kurulumunu kontrol edin.'
      );
      cleanup(1);
    }
  }, STARTUP_TIMEOUT_MS);

  const handleOutput = (chunk) => {
    const text = chunk.toString();
    if (resolvedUrl) return;

    const match = text.match(TUNNEL_URL_REGEX);
    if (!match) return;

    resolvedUrl = match[0];
    clearTimeout(timeoutId);

    upsertEnvLocal(resolvedUrl);
    console.log(`✅ Backend tüneli hazır: ${resolvedUrl}`);
    console.log('📝 .env.local güncellendi, Expo tüneli başlatılıyor...\n');

    expoProc = spawn('npx', ['expo', 'start', '--tunnel'], {
      cwd: ROOT_DIR,
      shell: true,
      stdio: 'inherit',
      env: {
        ...process.env,
        EXPO_PUBLIC_TUNNEL_URL: resolvedUrl,
      },
    });

    expoProc.on('exit', (code) => {
      cleanup(code ?? 0);
    });
  };

  tunnelProc.stdout.on('data', handleOutput);
  tunnelProc.stderr.on('data', handleOutput);

  tunnelProc.on('exit', (code) => {
    clearTimeout(timeoutId);
    if (!shuttingDown) {
      console.error(`❌ Cloudflare tüneli kapandı (çıkış kodu: ${code ?? 1}).`);
      cleanup(code ?? 1);
    }
  });
}

main();
