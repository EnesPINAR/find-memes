const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const https = require('https');

const API_FILE_PATH = path.resolve(__dirname, '../src/services/api.ts');

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '192.168.1.101';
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
    console.log(`\n========================================`);
    console.log(`TUNNEL_ONLINE: ${newUrl}`);
    console.log(`LOCAL_LAN_IP: http://${localIp}:3000`);
    console.log(`========================================\n`);
  } catch (err) {
    console.error('Failed to update api.ts:', err.message);
  }
}

let activeUrl = null;

function startTunnel() {
  console.log('[TUNNEL] Starting SSH tunnel via localhost.run...');

  const ssh = spawn(
    'ssh',
    [
      '-R',
      '80:localhost:3000',
      'nokey@localhost.run',
      '-o',
      'StrictHostKeyChecking=no',
      '-o',
      'ServerAliveInterval=20',
      '-o',
      'ServerAliveCountMax=3',
    ],
    { stdio: ['pipe', 'pipe', 'pipe'] }
  );

  let urlFound = false;

  const handleOutput = (data) => {
    const text = data.toString();
    const match = text.match(/https:\/\/[a-zA-Z0-9-]+\.lhr\.life/);
    if (match && !urlFound) {
      urlFound = true;
      activeUrl = match[0];
      updateApiTs(activeUrl);
    }
  };

  ssh.stdout.on('data', handleOutput);
  ssh.stderr.on('data', handleOutput);

  ssh.on('close', (code) => {
    console.log(`[TUNNEL] SSH closed with code ${code}. Reconnecting in 3s...`);
    urlFound = false;
    activeUrl = null;
    setTimeout(startTunnel, 3000);
  });

  ssh.on('error', (err) => {
    console.error('[TUNNEL] SSH error:', err.message);
    urlFound = false;
    activeUrl = null;
    setTimeout(startTunnel, 3000);
  });
}

// Keepalive ping every 30s
setInterval(() => {
  if (activeUrl) {
    https
      .get(`${activeUrl}/api/memes/random`, (res) => {
        // ping success
      })
      .on('error', () => {
        // ping error
      });
  }
}, 30000);

startTunnel();
