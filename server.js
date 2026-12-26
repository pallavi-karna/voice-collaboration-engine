const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  // The browser client is served by this same origin; do not enable wildcard CORS.
  maxHttpBufferSize: 1e6
});

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'voice-collaboration-engine' });
});
app.get('/api/turn-servers', async (_req, res) => {
  const appName = process.env.METERED_APP_NAME;
  const apiKey = process.env.METERED_TURN_API_KEY;

  if (!appName || !apiKey) {
    return res.status(503).json({ error: 'TURN service is not configured' });
  }

  try {
    const endpoint = new URL(
      `https://${appName}.metered.live/api/v1/turn/credentials`
    );
    endpoint.searchParams.set('apiKey', apiKey);
    // Let Metered use the credential's configured/default region.

    const response = await fetch(endpoint);
    if (!response.ok) {
      return res.status(502).json({ error: 'Unable to retrieve TURN configuration' });
    }

    const iceServers = await response.json();
    if (!Array.isArray(iceServers) || iceServers.length === 0) {
      return res.status(502).json({ error: 'Invalid TURN configuration received' });
    }

    res.set('Cache-Control', 'no-store');
    res.json({ iceServers });
  } catch (error) {
    console.error('TURN configuration error:', error.message);
    res.status(502).json({ error: 'TURN configuration unavailable' });
  }
});
app.use((_req, res) => res.status(404).sendFile(path.join(__dirname, 'public', 'index.html')));

// Active room membership is intentionally in memory; rooms reset when the server restarts.
const activeRooms = new Map();
const MAX_ROOM_SIZE = 8;

function leaveCurrentRoom(socket) {
  const roomId = socket.data.roomId;
  if (!roomId) return;

  const roomUsers = activeRooms.get(roomId);
  if (roomUsers) {
    roomUsers.delete(socket.id);
    if (roomUsers.size === 0) activeRooms.delete(roomId);
  }

  socket.to(roomId).emit('user-left', socket.id);
  socket.leave(roomId);
  socket.data.roomId = null;
}

io.on('connection', (socket) => {
  socket.on('join-room', (payload = {}) => {
    leaveCurrentRoom(socket);

    const roomId = String(payload.rawRoomId || 'MAIN-ROOM')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 32) || 'MAIN-ROOM';
    const cleanName = String(payload.username || 'Anonymous')
      .replace(/[\\u0000-\\u001F\\u007F]/g, '')
      .trim()
      .slice(0, 24) || 'Anonymous';
    const avatar = typeof payload.avatar === 'string' &&
      payload.avatar.length <= 400000 &&
      /^(OPERATOR|[A-Z0-9_-]+|data:image\\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+)$/.test(payload.avatar)
      ? payload.avatar
      : null;

    if (!activeRooms.has(roomId)) activeRooms.set(roomId, new Map());
    const roomUsers = activeRooms.get(roomId);
    if (roomUsers.size >= MAX_ROOM_SIZE) {
      if (roomUsers.size === 0) activeRooms.delete(roomId);
      socket.emit('room-error', { message: 'This room is full. Try another room.' });
      return;
    }

    const userProfile = { id: socket.id, name: cleanName, avatar };
    socket.data.roomId = roomId;
    socket.data.userName = cleanName;
    socket.join(roomId);
    const existingPeers = [...roomUsers.values()];

    roomUsers.set(socket.id, userProfile);
    socket.emit('current-peers', existingPeers);
    socket.to(roomId).emit('user-joined', userProfile);
  });

  socket.on('signal', (data = {}) => {
    const roomId = socket.data.roomId;
    if (!roomId || typeof data.target !== 'string' ||
      !data.signal || typeof data.signal !== 'object' || Array.isArray(data.signal)) return;

    // Only relay WebRTC signalling to a peer in the sender's current room.
    const roomUsers = activeRooms.get(roomId);
    if (!roomUsers || !roomUsers.has(data.target)) return;

    io.to(data.target).emit('signal', {
      sender: socket.id,
      signal: data.signal
    });
  });

  socket.on('send-message', (data = {}) => {
    const roomId = socket.data.roomId;
    if (!roomId || typeof data.text !== 'string') return;

    const cleanText = data.text.trim().slice(0, 500);
    if (!cleanText) return;

    io.to(roomId).emit('receive-message', {
      senderId: socket.id,
      senderName: socket.data.userName || 'Anonymous',
      text: cleanText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
  });

  socket.on('disconnect', () => leaveCurrentRoom(socket));
});

const PORT = Number(process.env.PORT) || 5000;
server.listen(PORT, () => {
  console.log(`Voice Collaboration Engine listening on port ${PORT}`);
});
