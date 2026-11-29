const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const API_FILE_PATH = path.resolve(__dirname, '../src/services/api.ts');

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(interfaces)) {
    if (/vethernet|hyper-v|wsl|virtual|vmware/i.test(name)) continue;
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        if (iface.address.startsWith('192.168.') || iface.address.startsWith('10.')) {
          return iface.address;
        }
        candidates.push(iface.address);
      }
    }
  }
  return candidates[0] || '192.168.2.137';
}

function updateApiTs(newUrl) {
  try {
    if (!fs.existsSync(API_FILE_PATH)) {
      console.warn('api.ts not found at:', API_FILE_PATH);
      return;
    }
    let content = fs.readFileSync(API_FILE_PATH, 'utf8');
    const regex = /export const TUNNEL_URL = '[^']+';/;
    if (regex.test(content)) {
      content = content.replace(regex, `export const TUNNEL_URL = '${newUrl}';`);
    }
    const localIp = getLocalIp();
    const ipRegex = /export const LOCAL_SERVER_IP = '[^']+';/;
    if (ipRegex.test(content)) {
      content = content.replace(ipRegex, `export const LOCAL_SERVER_IP = '${localIp}';`);
    }
    fs.writeFileSync(API_FILE_PATH, content, 'utf8');
    console.log(`\n>>> [API_TS_UPDATED] TUNNEL_URL set to: ${newUrl} (LAN IP: ${localIp}) <<<\n`);
  } catch (err) {
    console.error('Failed to update api.ts:', err.message);
  }
}

function startCloudflareTunnel() {
  console.log('[TUNNEL] Spawning Cloudflare Quick Tunnel for port 3000...');
  
  const child = spawn('npx', ['--yes', 'cloudflared', 'tunnel', '--url', 'http://127.0.0.1:3000'], {
    shell: true,
  });

  let urlFound = false;

  const onData = (data) => {
    const text = data.toString();
    process.stdout.write(text);
    const match = text.match(/https:\/\/[a-zA-Z0-9-]+\.trycloudflare\.com/);
    if (match && !urlFound) {
      urlFound = true;
      const tunnelUrl = match[0];
      updateApiTs(tunnelUrl);
    }
  };

  child.stdout.on('data', onData);
  child.stderr.on('data', onData);

  child.on('close', (code) => {
    console.log(`[TUNNEL] Exited with code ${code}. Reconnecting in 3s...`);
    setTimeout(startCloudflareTunnel, 3000);
  });

  child.on('error', (err) => {
    console.error('[TUNNEL] Error:', err.message);
    setTimeout(startCloudflareTunnel, 3000);
  });
}

startCloudflareTunnel();

setInterval(() => {}, 60000);
