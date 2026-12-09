# Needle & Groove

A frontend-only vinyl listening room built with React, Vite, and Tailwind CSS.

## Run locally

```sh
npm install
npm run dev
```

Create a `.env` from `.env.example` only if you want YouTube search. `VITE_YOUTUBE_API_KEY` is optional, is exposed in the browser, and should be restricted to the YouTube Data API and your site's referrers. You can play YouTube videos by URL or ID without a key.

## Listening sources

- **Demo** — a generated lo-fi sound bed using Web Audio; no media file, account, or network request is needed. Browser audio starts only after a user gesture.
- **Radio** — search by station name, city, postal code, or country; place lookup uses OpenStreetMap and stations come from Radio Browser. Device location is optional and requires browser permission plus a secure context. Stations and streams can be offline, blocked, or incompatible with a browser.
- **YouTube / YouTube Music** — load a video URL or playlist URL into the YouTube IFrame Player API, or search when an optional API key is configured. Playback and availability remain subject to YouTube and browser policies.
- **Spotify** — loads supported track, album, playlist, artist, and podcast URLs or Spotify URIs through Spotify's IFrame API; oEmbed metadata supplies artwork when available. Playback availability and login requirements are determined by Spotify.

The single turntable view uses unified playback state for the demo, radio, and provider players. The source drawer can be collapsed without unmounting loaded embeds. Playlist track changes update the center label while keeping the platter spinning. The turntable's 33/45 RPM, pitch, and level controls affect the generated demo and compatible radio streams; third-party embeds retain provider-controlled volume and speed.

## Build

```sh
npm run build
```
