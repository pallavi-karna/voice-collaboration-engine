# Voice Collaboration Engine

A browser-based real-time collaboration app for small rooms. Participants can join a shared room, talk using peer-to-peer WebRTC audio, optionally share video, and exchange text messages.

**Live demo:** [https://voice-collaboration-engine.onrender.com](https://voice-collaboration-engine.onrender.com)  
**Repository:** [pallavi-karna/voice-collaboration-engine](https://github.com/pallavi-karna/voice-collaboration-engine)

> The Render URL is deployed. The multi-device media flow should be tested before treating the demo as fully verified.

## Features

- Create a room or join with a room code.
- Share a room URL to invite participants.
- Peer-to-peer audio using WebRTC.
- Optional camera sharing.
- Room text chat using Socket.IO.
- Microphone mute/unmute and camera start/stop controls.
- Built-in avatars and custom avatar upload.
- Peer join/leave notifications.
- HTTP health endpoint at `/health`.
- Optional TURN ICE configuration through Metered environment variables (see [TURN setup](#optional-turn-setup)).

## Screenshots

Screenshots are intentionally not embedded yet. Add current screenshots of the entry screen, an active room with two participants, and the chat panel after verifying the live demo. Avoid using mockups as proof of working functionality.

## Tech stack

| Technology | Role |
|---|---|
| Node.js | Server runtime |
| Express 5 | Static file hosting and HTTP endpoints |
| Socket.IO 4 | Room events, chat, and WebRTC signalling |
| WebRTC | Peer-to-peer audio/video |
| HTML, CSS, JavaScript | Browser interface and client logic |
| Render | Web service hosting |

## Architecture

```text
Browser A  <----- Socket.IO signalling ----->  Node.js / Express / Socket.IO
    |                                                |
    +------------ WebRTC media ----------------------+
    |
Browser B

HTTP: browser loads public/ and calls /health or /api/turn-servers
```

1. Express serves the browser application from `public/`.
2. A participant creates or joins a room. The browser requests microphone access and sends a `join-room` event.
3. Socket.IO maintains active room membership in an in-memory map and notifies room members when peers join or leave.
4. Participants exchange WebRTC offers, answers, and ICE candidates through Socket.IO.
5. Audio/video streams flow peer-to-peer after negotiation. Socket.IO carries room chat messages.

## Run locally

**Requirements:** Node.js 18 or later and npm. Use `npm ci` to install the exact dependency tree recorded in the lockfile.

```bash
git clone https://github.com/pallavi-karna/voice-collaboration-engine.git
cd voice-collaboration-engine
npm install
npm start
```

Open [http://localhost:5000](http://localhost:5000). Use two browser windows or two devices to test room joining, chat, and media. Allow microphone/camera permissions when prompted.

Run the syntax check:

```bash
npm run check
```

## Optional TURN setup

The application can request ICE server configuration from the server endpoint `/api/turn-servers`. Configure these environment variables on the server:

- `METERED_APP_NAME`: Metered application/subdomain name.
- `METERED_TURN_API_KEY`: Metered credential-scoped TURN API key.

Do not commit TURN keys or account-wide secrets to GitHub. The endpoint returns `503` when TURN is not configured; the browser then retains its public STUN fallback. Configure and test credentials with your Metered account before expecting relay connectivity.

## Deployment

The Render blueprint is in `render.yaml`.

- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/health`
- Runtime: Node.js

Live URL: https://voice-collaboration-engine.onrender.com

The Render service must have its health-check setting confirmed in the dashboard. TURN environment variables are optional and should only be added after obtaining valid provider credentials.

## Health check

Request:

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

## Known limitations

- Room membership is stored in memory and is lost when the server restarts.
- The app uses a peer-to-peer mesh. Network and CPU usage increase as room size grows; it is intended for small rooms.
- Restrictive NATs and firewalls may require a working TURN service.
- Browser microphone/camera access requires HTTPS in deployment or localhost in development.
- Automated browser integration tests and persistent room storage are not currently included.
- Reconnection and production abuse/rate-limit protections can be improved.

## Suggested live-demo checklist

- Open the live URL in two separate browsers/devices.
- Create a room on one device and join using its invite link on the other.
- Confirm both participants appear in the room.
- Test two-way audio, mute/unmute, camera start/stop, and text chat.
- Test a participant leaving and rejoining.
- Test from a restrictive network to verify TURN relay candidates when TURN is configured.

## License

This project currently declares the ISC license in `package.json`.
