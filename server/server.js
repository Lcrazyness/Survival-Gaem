import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = Number(process.env.PORT || 8787);
const MAX_PLAYERS = Math.max(2, Math.min(24, Number(process.env.MAX_PLAYERS || 24)));
const rooms = new Map();
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map(v => v.trim()).filter(Boolean);

function send(socket, payload) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
}
function publicPlayer(player) {
  return { id: player.id, name: player.name, x: player.x, y: player.y, z: player.z,
    yaw: player.yaw, moving: player.moving, running: player.running };
}
function broadcast(room, payload, except = null) {
  const packet = JSON.stringify(payload);
  for (const player of room.players.values()) {
    if (player.socket !== except && player.socket.readyState === WebSocket.OPEN) player.socket.send(packet);
  }
}
function cleanName(value) {
  const name = String(value || 'Wanderer').replace(/[<>]/g, '').trim().slice(0, 20);
  return name || 'Wanderer';
}
function cleanRoom(value) {
  const room = String(value || 'valley').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
  return room || 'valley';
}
function finite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(-250, Math.min(250, number)) : fallback;
}
function removePlayer(player) {
  if (!player?.room || player.removed) return;
  player.removed = true;
  const room = rooms.get(player.room);
  if (!room) return;
  room.players.delete(player.id);
  player.room = null;
  broadcast(room, { type: 'player:left', id: player.id });
  if (!room.players.size) rooms.delete(player.room);
}

const server = http.createServer((request, response) => {
  if (request.url === '/health' || request.url === '/') {
    const players = [...rooms.values()].reduce((sum, room) => sum + room.players.size, 0);
    response.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    response.end(JSON.stringify({ ok: true, service: 'survival-gaem-realtime', players, rooms: rooms.size }));
    return;
  }
  response.writeHead(404, { 'content-type': 'text/plain' });
  response.end('Not found');
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
server.on('upgrade', (request, socket, head) => {
  const origin = request.headers.origin || '';
  if (allowedOrigins.length && origin && !allowedOrigins.includes(origin)) {
    socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return;
  }
  if (new URL(request.url, 'http://localhost').pathname !== '/play') {
    socket.write('HTTP/1.1 404 Not Found\r\n\r\n'); socket.destroy(); return;
  }
  wss.handleUpgrade(request, socket, head, ws => wss.emit('connection', ws, request));
});

wss.on('connection', socket => {
  let player = null;
  socket.isAlive = true;
  socket.on('pong', () => { socket.isAlive = true; });
  socket.on('message', raw => {
    let message;
    try { message = JSON.parse(raw.toString()); }
    catch { send(socket, { type: 'error', message: 'Invalid JSON packet.' }); return; }

    if (message.type === 'join') {
      if (player) return;
      const roomId = cleanRoom(message.room);
      let room = rooms.get(roomId);
      if (!room) { room = { players: new Map() }; rooms.set(roomId, room); }
      if (room.players.size >= MAX_PLAYERS) {
        send(socket, { type: 'room:full' }); socket.close(1008, 'Room full'); return;
      }
      player = {
        id: randomUUID(), socket, room: roomId, name: cleanName(message.name),
        x: 0, y: 0, z: 0, yaw: 0, moving: false, running: false, lastStateAt: 0
      };
      room.players.set(player.id, player);
      send(socket, {
        type: 'welcome', id: player.id, room: roomId,
        players: [...room.players.values()].filter(other => other.id !== player.id).map(publicPlayer),
        maxPlayers: MAX_PLAYERS
      });
      broadcast(room, { type: 'player:joined', player: publicPlayer(player) }, socket);
      return;
    }

    if (message.type === 'state') {
      if (!player) return;
      const now = Date.now();
      if (now - player.lastStateAt < 45) return;
      player.lastStateAt = now;
      player.x = finite(message.x, player.x);
      player.y = finite(message.y, player.y);
      player.z = finite(message.z, player.z);
      player.yaw = finite(message.yaw, player.yaw);
      player.moving = !!message.moving;
      player.running = !!message.running;
      const room = rooms.get(player.room);
      if (room) broadcast(room, { type: 'player:state', player: publicPlayer(player) }, socket);
    }
  });
  socket.on('close', () => removePlayer(player));
  socket.on('error', () => removePlayer(player));
});

const heartbeat = setInterval(() => {
  for (const socket of wss.clients) {
    if (socket.isAlive === false) { socket.terminate(); continue; }
    socket.isAlive = false;
    socket.ping();
  }
}, 30000);
heartbeat.unref();
server.listen(PORT, '0.0.0.0', () => console.log('[Survival Gaem] realtime server listening on ' + PORT));
