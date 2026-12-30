const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const socketOptions = { maxHttpBufferSize: 1e6 };

// The browser client is served by this same Express origin. No permissive CORS
// setting is needed for the first-party Socket.IO connection.
const io = new Server(server, socketOptions);

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

// Return this app's Metered TURN ICE server configuration without exposing the API key to the browser.
app.get('/api/ice-servers', async (_req, res) => {
  const appName = process.env.METERED_APP_NAME;
  const apiKey = process.env.METERED_TURN_API_KEY;
  if (!appName || !apiKey) {
    return res.status(503).json({ error: 'TURN service is not configured.' });
  }

  try {
    const endpoint = new URL(`https://${appName}.metered.live/api/v1/turn/credentials`);
    endpoint.searchParams.set('apiKey', apiKey);
    const response = await fetch(endpoint);
    if (!response.ok) {
      console.error('Metered TURN credential request failed:', response.status);
      return res.status(502).json({ error: 'Unable to retrieve TURN configuration.' });
    }
    const iceServers = await response.json();
    if (!Array.isArray(iceServers) || iceServers.length === 0) {
      return res.status(502).json({ error: 'Metered returned an invalid TURN configuration.' });
    }
    return res.json(iceServers);
  } catch (error) {
    console.error('Metered TURN configuration error:', error.message);
    return res.status(502).json({ error: 'Unable to retrieve TURN configuration.' });
  }
});

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'voice-collaboration-engine' });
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

function normalizeRoomId(value) {
  return String(value || 'MAIN-ROOM')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32) || 'MAIN-ROOM';
}

function normalizeDisplayName(value) {
  const name = String(value || 'Anonymous')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 24);
  return name || 'Anonymous';
}

function normalizeAvatar(value) {
  if (typeof value !== 'string' || value.length > 400000) return null;
  if (/^(OPERATOR|[A-Z0-9_-]+)$/.test(value)) return value;
  if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)) return value;
  return null;
}

io.on('connection', (socket) => {
  socket.on('join-room', (payload = {}) => {
    const roomId = normalizeRoomId(payload.rawRoomId);
    const currentRoomUsers = activeRooms.get(roomId);

    // Check capacity before leaving the user's current room, so a failed join
    // does not unexpectedly disconnect the participant from their existing room.
    if (currentRoomUsers && currentRoomUsers.size >= MAX_ROOM_SIZE && !currentRoomUsers.has(socket.id)) {
      socket.emit('room-error', { message: 'This room is full. Try another room.' });
      return;
    }

    leaveCurrentRoom(socket);

    const userProfile = {
      id: socket.id,
      name: normalizeDisplayName(payload.username),
      avatar: normalizeAvatar(payload.avatar)
    };
    socket.data.roomId = roomId;
    socket.data.userName = userProfile.name;
    socket.join(roomId);

    if (!activeRooms.has(roomId)) activeRooms.set(roomId, new Map());
    const roomUsers = activeRooms.get(roomId);
    const existingPeers = [...roomUsers.values()];

    roomUsers.set(socket.id, userProfile);
    socket.emit('current-peers', existingPeers);
    socket.to(roomId).emit('user-joined', userProfile);
  });

  socket.on('signal', (data = {}) => {
    const roomId = socket.data.roomId;
    if (!roomId || typeof data.target !== 'string' || !data.signal || typeof data.signal !== 'object') return;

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
