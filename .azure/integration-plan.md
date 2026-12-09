# Integration hand-off

- **Mode**: Frontend-only; no backend, API server, database, or migrations. **Seed data: NO seed data** (no datastore).
- **Frontend folder**: repository root.
- **Commands**: `npm install`; `npm run dev`; `npm run build`.
- **API routes / frontend API seam**: none; there is no application API or mock client to repoint. Client integrations are in `src/services/radioBrowser.js`, `youtube.js`, and `spotify.js`.
- **Demo/audio**: `src/audio/vinylAudioFx.js`; unified playback state and native stream controls: `src/hooks/useUnifiedPlayer.js`.
- **Frontend components**: `src/App.jsx`; `src/components/TurntableConsole.jsx`, `SourcePanel.jsx`, `Turntable.jsx`, `SpotifyEmbedController.jsx`, and `YouTubeEmbedController.jsx`.
- **Mock data/files to remove**: none. No mock client, mock datasets, or duplicated shared types.
- **Shared types**: none; application is JavaScript.
- **Environment**: optional empty `VITE_YOUTUBE_API_KEY` documented in `.env.example`; URL/ID embeds do not require it. Never add a real key.
- **Services**: Essential — React/Vite frontend, Web Audio demo, Radio Browser discovery, YouTube embeds, Spotify embeds. Enhancement — YouTube search (requires the optional API key).
- **Integration scope**: No live application backend to wire, no schema to migrate, and no backend endpoints to smoke-test. Verify the frontend build and browser/provider flows if continuing.
