const localtunnel = require('localtunnel');
const fs = require('fs');
const path = require('path');
const os = require('os');
const https = require('https');

const API_FILE_PATH = path.resolve(__dirname, '../src/services/api.ts');

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal && iface.address.startsWith('192.168.')) {
        return iface.address;
      }
    }
  }
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '192.168.1.40';
}

function updateApiTs(newUrl) {
  try {
    if (!fs.existsSync(API_FILE_PATH)) return;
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
    console.log(`\n========================================`);
    console.log(`TUNNEL_ONLINE: ${newUrl}`);
    console.log(`LOCAL_LAN_IP: http://${localIp}:3000`);
    console.log(`========================================\n`);
  } catch (err) {
    console.error('Failed to update api.ts:', err.message);
  }
}

let activeTunnel = null;
let pingFailCount = 0;

async function startTunnel() {
  if (activeTunnel) {
    try {
      activeTunnel.close();
    } catch {}
    activeTunnel = null;
  }

  console.log('[TUNNEL] Connecting to localtunnel...');
  try {
    const tunnel = await localtunnel({ port: 3000, local_host: '127.0.0.1' });
    activeTunnel = tunnel;
    pingFailCount = 0;
    updateApiTs(tunnel.url);

    tunnel.on('close', () => {
      console.log('[TUNNEL] Closed. Reconnecting in 2s...');
      activeTunnel = null;
      setTimeout(startTunnel, 2000);
    });

    tunnel.on('error', (err) => {
      console.log('[TUNNEL] Error:', err.message);
      activeTunnel = null;
      setTimeout(startTunnel, 2000);
    });
  } catch (err) {
    console.error('[TUNNEL] Connect error:', err.message, 'Retrying in 3s...');
    setTimeout(startTunnel, 3000);
  }
}

// Keepalive ping every 12 seconds
setInterval(() => {
  if (!activeTunnel || !activeTunnel.url) return;
  const pingUrl = `${activeTunnel.url}/api/memes/random`;
  const req = https.get(
    pingUrl,
    { headers: { 'bypass-tunnel-reminder': 'true' }, timeout: 8000 },
    (res) => {
      if (res.statusCode >= 500) {
        pingFailCount++;
        console.warn(`[TUNNEL] Ping returned status ${res.statusCode} (fail #${pingFailCount})`);
        if (pingFailCount >= 2) {
          console.warn('[TUNNEL] Tunnel unhealthy. Restarting...');
          startTunnel();
        }
      } else {
        pingFailCount = 0;
      }
    }
  );
  req.on('error', (err) => {
    pingFailCount++;
    console.warn(`[TUNNEL] Ping error: ${err.message} (fail #${pingFailCount})`);
    if (pingFailCount >= 2) {
      console.warn('[TUNNEL] Tunnel unresponsive. Restarting...');
      startTunnel();
    }
  });
  req.on('timeout', () => {
    req.abort();
  });
}, 12000);

startTunnel();
