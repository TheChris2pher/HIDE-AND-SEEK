// Flashlight Hide & Seek — static page + tiny WebSocket relay for rooms.
// Each player sends their own state ("presence"); the server passes it to everyone in the same room.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const MAX_ROOM = 24;          // players per room
const MAX_MSG = 4096;         // bytes per message
const MAX_RATE = 60;          // messages per second per player
const FILES = { '/': 'index.html', '/index.html': 'index.html', '/favicon.svg': 'favicon.svg', '/fgwf-ads.js': 'fgwf-ads.js' };
const TYPES = { html: 'text/html; charset=utf-8', svg: 'image/svg+xml', js: 'application/javascript; charset=utf-8' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  const file = FILES[url.pathname];
  if (req.method !== 'GET' || !file) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
  res.writeHead(200, {
    'Content-Type': TYPES[file.split('.').pop()],
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(path.join(__dirname, file)).pipe(res);
});

const rooms = new Map(); // name -> Map(id -> {ws, d})
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_MSG });

function send(ws, msg) { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); }
function broadcast(room, msg, except) {
  const text = JSON.stringify(msg);
  for (const [id, p] of room) if (id !== except && p.ws.readyState === 1) p.ws.send(text);
}

wss.on('connection', ws => {
  const id = crypto.randomBytes(8).toString('hex');
  let roomName = null, count = 0, windowStart = Date.now();
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', raw => {
    const now = Date.now();
    if (now - windowStart > 1000) { windowStart = now; count = 0; }
    if (++count > MAX_RATE) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;

    if (m.t === 'join' && !roomName) {
      const name = String(m.room || '');
      if (!/^[a-z0-9][a-z0-9_.-]{0,47}$/.test(name)) return ws.close(1008, 'bad room');
      let room = rooms.get(name);
      if (!room) { room = new Map(); rooms.set(name, room); }
      if (room.size >= MAX_ROOM) return ws.close(1008, 'room full');
      roomName = name;
      send(ws, { t: 'room', me: id, peers: [...room].map(([pid, p]) => ({ id: pid, d: p.d })) });
      room.set(id, { ws, d: {} });
      broadcast(room, { t: 'join', id, d: {} }, id);
    } else if (m.t === 'p' && roomName) {
      const room = rooms.get(roomName); if (!room) return;
      const d = m.d && typeof m.d === 'object' && !Array.isArray(m.d) ? m.d : {};
      room.get(id).d = d;
      broadcast(room, { t: 'p', id, d }, id);
    }
  });

  ws.on('close', () => {
    if (!roomName) return;
    const room = rooms.get(roomName); if (!room) return;
    room.delete(id);
    if (room.size) broadcast(room, { t: 'left', id }); else rooms.delete(roomName);
  });
});

// Drop connections that stopped answering (phone locked, tab closed without a goodbye).
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false; ws.ping();
  }
}, 20000);
heartbeat.unref();

server.listen(PORT, '0.0.0.0', () => console.log('Flashlight Hide & Seek on http://localhost:' + PORT));
