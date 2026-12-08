# Responsive Vinyl Turntable — Project Plan

**Status**: Approved
**Created**: 2026-12-08
**Mode**: Replace existing application

## 1. Project Overview

Create a polished, responsive, frontend-only vinyl turntable web application. The experience centers on a tactile virtual record player, with synthesized interaction sounds and the ability to play a demo source, browse Radio Browser stations, and use YouTube or Spotify embeds.

The application must work without signing in, a backend, or a datastore. Start on the demo source and let users switch sources. Station search is in scope; account-based favorites and recent-source history are not.

## 2. Goals & Scope

- Deliver a cohesive turntable interface that works across desktop and mobile layouts.
- Provide accessible playback controls and visible playback/source states.
- Support a demo source, Radio Browser discovery, YouTube playback, and Spotify embeds.
- Use Web Audio for optional synthesized turntable interaction effects.
- Keep third-party integrations optional and handle unavailable, blocked, or invalid sources gracefully.
- Replace the existing application files when present. Repository inspection found no tracked application files in the current workspace, so scaffold should create the app structure from scratch here.

Out of scope: backend services, user accounts, persistent storage, user-uploaded media, favorites, and history.

## 3. Services & Architecture

| Service | Type | Technology | Responsibility |
|---|---|---|---|
| Frontend | Frontend | React, TypeScript, Vite, Tailwind CSS | Turntable UI, source selection and search, audio effects, and third-party embeds |

This is a single-page client application. Radio Browser and media providers are called or embedded directly from the browser; there is no application API or server-side proxy in this plan. Keep provider-specific behavior behind small frontend service modules so UI components do not depend on raw provider response formats.

## 4. Data Stores & Integrations

**Data Stores**: No datastore required

- **Demo source**: Provide a usable first-run experience without credentials or external account setup.
- **Radio Browser**: Search/browse stations and play compatible station streams. Show loading, empty, unavailable, and playback-error states.
- **YouTube**: Use the YouTube IFrame Player for playback. An optional YouTube API key may be supplied by the developer through `VITE_YOUTUBE_API_KEY`; document only an empty placeholder in `.env.example`. Do not commit or populate a real key. Core app startup and non-YouTube features must work when the variable is absent.
- **Spotify**: Use supported Spotify embed URLs; do not imply that embedding bypasses Spotify account, availability, or playback restrictions.
- **Web Audio**: Create and release audio resources in response to user interaction; provide a way to disable synthesized effects and respect browser autoplay restrictions.

No application data is persisted between sessions.

## 5. Key User Flows

1. A visitor opens the app and sees the turntable with the demo source ready to use.
2. The visitor starts, pauses, or stops playback using clearly labeled controls; the UI reflects the actual player state.
3. The visitor searches for a station, selects an available result, and sees useful feedback if it cannot be played.
4. The visitor switches to YouTube or Spotify, supplies or selects a supported source, and plays it in an embedded player.
5. The visitor adjusts or disables synthesized sound effects without interrupting the selected source.

## 6. Design System & UI

**Component Library**: Purpose-built React components; no additional component library.
**Styling**: Tailwind CSS with a small set of design tokens and custom styles for the turntable, record, and tonearm.
**Visual direction**: Warm analog listening room with a walnut plinth, brushed aluminum, amber status accents, film grain, a grooved rotating record, tonearm, and tactile controls.
**Responsive behavior**: Preserve the turntable as the visual focus on small screens; stack source discovery and playback controls without horizontal overflow.

Use semantic native controls and purpose-built React/CSS components. Implement accessible keyboard-operable playback, pitch, speed, and volume controls; include focus states, semantic labels, sufficient contrast, and reduced-motion support. Motion must not be required to understand playback state.

## 7. Configuration & Safety

- Provide `.env.example` with `VITE_YOUTUBE_API_KEY=` and a short note that the value is optional; never include a real credential.
- Do not add a populated local `.env` file or expose credentials in source, logs, screenshots, or documentation.
- A `VITE_` variable is delivered to the browser and is not secret. If a key is used, restrict it to the required YouTube API and appropriate website referrers, and apply provider quota limits.
- Validate and encode external URLs before embedding; use provider-supported embed origins and safe iframe permissions.
- Treat provider responses and station metadata as untrusted input. Render text as text, not HTML.
- Handle network errors, unsupported media, autoplay denial, and browser permission limits without leaving controls in a misleading state.

## 8. Delivery & Verification

Scaffold a maintainable React + Vite + Tailwind CSS project with the requested `src/components/`, `src/audio/vinylAudioFx.js`, `src/services/`, and `src/hooks/` structure. Include the synthesized demo source and separate provider adapters for Radio Browser, YouTube, and Spotify. Replace existing app entry points and styles where present; preserve no unrelated files by assumption, and do not add backend or persistence dependencies.

Verify during implementation:

- The app installs, builds, and runs without a YouTube key.
- The demo source and all local UI controls work without provider credentials.
- Radio Browser, YouTube, and Spotify flows show loading, success, empty, and failure states appropriate to each integration.
- Playback state remains synchronized with the active player; switching sources cleans up prior playback and audio resources.
- Layout and controls remain usable at narrow viewport widths and with keyboard navigation.
- Reduced-motion preferences and disabled sound effects are respected.
- `.env.example` contains only an empty key placeholder, and no real key is present in generated files.

## 9. Approval

The user requested the complete application and, when unavailable to respond to the plan approval prompt, directed us to choose the pragmatic option aligned with that request. Proceed with this plan.
