# Voice Collaboration Engine

A browser-based real-time collaboration app that lets participants create or join a room for live audio, optional video, and text chat. The project combines **WebRTC** for peer-to-peer media, **Socket.IO** for room events and signalling, and **Node.js + Express** for the application server.

## Live application

**[Open Voice Collaboration Engine](https://voice-collaboration-engine.onrender.com)**

The application is hosted on Render. Allow microphone and camera permissions when prompted. To try a call, open the app on two devices (or in two separate browser profiles), create a room on one device, and join the same room from the other.

## Features

- Create a room or join an existing room with a room code.
- Share a room link to invite another participant.
- Real-time peer-to-peer audio communication.
- Optional camera sharing with start/stop controls.
- Microphone mute and unmute controls.
- In-room text chat.
- Built-in avatar selection and custom avatar upload.
- Participant join/leave updates.
- STUN/TURN ICE configuration using Metered for connectivity across a wider range of networks.
- Basic server response headers, input normalization, room-size limits, and a health endpoint.

## Technology stack

| Technology | Role |
|---|---|
| HTML5, CSS3, JavaScript | Browser interface and client-side application logic |
| Node.js | JavaScript runtime |
| Express.js | HTTP server, static files, and ICE configuration endpoint |
| Socket.IO | Room management, chat events, and WebRTC signalling |
| WebRTC | Peer-to-peer audio/video communication |
| STUN / TURN (Metered) | ICE candidate discovery and media relay when direct connectivity is unavailable |
| GitHub Actions | Automated syntax checks |
| Render | Application hosting and deployment |

## How it works

1. Express serves the browser application from the `public` directory.
2. A participant creates or joins a room. The browser requests microphone access and sends a `join-room` event through Socket.IO.
3. The server maintains active room membership and notifies existing participants when someone joins or leaves.
4. The browser obtains ICE server configuration from the server-side `/api/ice-servers` endpoint. The Metered API key remains on the server and is not sent to the browser.
5. Participants exchange WebRTC offers, answers, and ICE candidates through Socket.IO. The client uses a perfect-negotiation pattern to handle simultaneous offer creation.
6. Once ICE and session negotiation succeed, media travels between participants over WebRTC. Socket.IO carries signalling and chat events, not the audio/video stream.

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

3. (Optional) Configure Metered TURN credentials. Create a `.env` file only if you use a local environment-variable loader, or set the variables in your shell. The application reads:

   ```text
   METERED_APP_NAME=your-metered-app-name
   METERED_TURN_API_KEY=your-metered-api-key
   ```

   Keep the API key private. Do not commit it or place it in browser-side JavaScript. If these variables are unavailable, the client retains its public STUN fallback, which may not work on every network.

4. Start the server:

   ```bash
   npm start
   ```

5. Open [http://localhost:5000](http://localhost:5000).

Microphone and camera access are available on localhost for development and require HTTPS when deployed. Use two browser windows or two devices to test a call.

## Configuration and API

### Environment variables

| Variable | Description |
|---|---|
| `PORT` | HTTP port. Render supplies this automatically; local default is `5000`. |
| `METERED_APP_NAME` | Metered application subdomain/name. |
| `METERED_TURN_API_KEY` | Secret API key used by the server to request ICE credentials. |

### Health check

```http
GET /health
```

Example response:

```json
{
  "status": "ok",
  "service": "voice-collaboration-engine"
}
```

### ICE configuration

```http
GET /api/ice-servers
```

The endpoint requests the current ICE server configuration from Metered and returns it to the browser. It returns a service error if the TURN configuration is missing or the provider request fails. The API key is never included in the response.

## Quality checks

Run the repository's syntax checks with:

```bash
npm run check
```

The check validates the server JavaScript and parses the inline client script. GitHub Actions runs this check on pushes and pull requests.

## Deployment

The project includes a Render Blueprint configuration in `render.yaml`. Connect the GitHub repository to Render and configure the following secret environment variables in the web service's Environment settings:

- `METERED_APP_NAME`
- `METERED_TURN_API_KEY`

Render supplies `PORT`. Keep secrets in Render's environment settings; never commit them to GitHub. A new deployment is triggered when the configured branch is updated.

## Architecture and current limitations

- **Small-room mesh:** Each participant creates a peer connection to every other participant. This is suitable for small rooms but becomes more bandwidth- and CPU-intensive as the room grows. The server currently limits a room to eight participants; this is not a guarantee of smooth media at that size.
- **In-memory room state:** Room membership is stored in the Node.js process memory. Restarting or scaling to multiple server instances will require shared state and a Socket.IO adapter.
- **No account system:** The current app uses display names and room codes; it does not implement persistent user accounts or authenticated room access.
- **Network-dependent media:** TURN improves connectivity on restrictive networks, but cannot guarantee a successful call on every device, browser, firewall, or network.
- **Mobile lifecycle:** Backgrounding a browser tab, switching apps, battery-saving settings, and mobile permission behaviour can interrupt media. Automatic reconnection and robust recovery after network changes are future improvements.
- **Production hardening:** Before public, large-scale use, add authenticated/private rooms, rate limiting and abuse controls, observability, stronger automated browser tests, and a scalable SFU-based media architecture.

## Repository

[View the source code on GitHub](https://github.com/pallavi-karna/voice-collaboration-engine)
