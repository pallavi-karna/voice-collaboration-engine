# Voice Collaboration Engine

A browser-based real-time collaboration application with room-based voice/video communication and text chat. The project uses **WebRTC** for peer-to-peer media, **Socket.IO** for room coordination and signalling, and **Node.js + Express** to serve the application.

## Features

- Create a room or join an existing room using a room code.
- Share a room link with another participant.
- Peer-to-peer audio communication through WebRTC.
- Optional camera sharing.
- In-room text chat through Socket.IO.
- Mute/unmute microphone and start/stop camera controls.
- Built-in avatar selection and custom avatar upload.
- Active room membership and peer-disconnect notifications.

## Technology stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime for the server |
| Express.js | Serves the web client and health endpoint |
| Socket.IO | Room events, chat messages and WebRTC signalling |
| WebRTC | Peer-to-peer audio/video streams |
| HTML, CSS, JavaScript | Browser interface and client-side logic |

## Run locally

**Requirements:** Node.js 18 or later and npm.

1. Clone the repository:
   ```bash
   git clone https://github.com/pallavi-karna/voice-collaboration-engine.git
   cd voice-collaboration-engine
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open [http://localhost:5000](http://localhost:5000).

Use two browser windows or two devices to test room joining, chat and media connections. Allow microphone/camera permissions when prompted.

## How it works

1. Express serves the static client from the `public` directory.
2. A participant creates or joins a room. The browser requests microphone permission and emits a `join-room` event through Socket.IO.
3. The server tracks active room members in an in-memory `Map` and notifies participants when peers join or leave.
4. Peers exchange WebRTC offers, answers and ICE candidates through Socket.IO signalling events.
5. After negotiation, audio/video media flows peer-to-peer using WebRTC. Socket.IO also relays room chat messages.

## Important implementation notes

- The current room registry is in memory. Active rooms and membership are lost when the server restarts; this project does not currently use a persistent database.
- The configured ICE server is a public STUN server. Some restrictive networks may require a TURN server for reliable connectivity.
- Microphone and camera access require a secure browser context: HTTPS in deployment, or localhost during local development.
- WebRTC media is peer-to-peer; Socket.IO is used for signalling and chat, not for transporting the media stream.
- The application is currently designed for small rooms. Each participant establishes a peer connection with other participants, so mesh traffic grows as room size increases.

## Deployment

Deploy the Node.js application on a host that supports long-lived WebSocket connections. Configure the service to run `npm start` and expose the assigned `PORT`. Use an HTTPS domain, configure a TURN service if needed, and set `CLIENT_ORIGIN` to the deployed origin when restricting cross-origin Socket.IO access.

A live demo is not currently configured in this repository.

## Health check

Once the server is running, visit:

`GET /health`

Expected response:

```json
{
  "status": "ok",
  "service": "voice-collaboration-engine"
}
```

## Limitations / future improvements

- Persistent room and user state.
- TURN server configuration for difficult NAT/firewall environments.
- Automated unit and browser-based integration tests.
- Improved reconnect and WebRTC negotiation handling.
- Production-grade rate limiting and abuse protection.
