# Voice Collaboration Engine

A browser-based real-time collaboration application for room-based voice/video communication and text chat. It uses **WebRTC** for peer-to-peer media, **Socket.IO** for room coordination and signalling, and **Node.js + Express** to serve the application.

## Live demo

**[Open Voice Collaboration Engine](https://voice-collaboration-engine.onrender.com)**

The hosted app is deployed on Render. Browser microphone and camera permissions are required to use media features. For a two-person call, open the demo in two browser windows or on two devices and join the same room code.

## Features

- Create a room or join an existing room using a room code.
- Share a room link so another participant can join directly.
- Peer-to-peer audio communication through WebRTC.
- Optional camera sharing with start/stop controls.
- In-room text chat through Socket.IO.
- Mute/unmute microphone controls.
- Built-in avatar selection and custom avatar upload.
- Participant updates when peers join or leave.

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

Use two browser windows or two devices to test room joining, chat and media connections. Allow microphone/camera permissions when prompted. Microphone and camera access require HTTPS in deployment or localhost during local development.

## How it works

1. Express serves the static client from the `public` directory.
2. A participant creates or joins a room. The browser requests microphone permission and emits a `join-room` event through Socket.IO.
3. The server tracks active room members in an in-memory `Map` and notifies participants when peers join or leave.
4. Peers exchange WebRTC offers, answers and ICE candidates through Socket.IO signalling events.
5. After negotiation, audio/video media flows peer-to-peer. Socket.IO carries room events, signalling and chat messages, not the media stream.

## Deployment

The application is configured for Render using `render.yaml`. The service runs `npm install` during the build and `npm start` to launch the Express server. Render provides the `PORT` environment variable.

For reliable peer connectivity on restrictive networks, configure a TURN provider and supply its credentials through server-side environment variables. Do not expose TURN provider secrets in browser code or commit them to the repository.

## Health check

The server exposes:

```http
GET /health
```

Expected response:

```json
{
  "status": "ok",
  "service": "voice-collaboration-engine"
}
```

## Current architecture notes

- Room membership is held in server memory and is reset when the process restarts.
- The app uses a peer-to-peer mesh topology intended for small rooms; each participant establishes a connection with each other participant.
- STUN helps peers discover public-facing network addresses. Some NAT/firewall combinations require a TURN relay.
- This repository includes the source and deployment configuration; actual media quality depends on browser permissions, network conditions and ICE connectivity.

## Repository

[GitHub source code](https://github.com/pallavi-karna/voice-collaboration-engine)
