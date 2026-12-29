# ProCam Ultra

A professional camera UI prototype built for Android phones. React + Vite + TypeScript + Tailwind CSS, packaged as a single-file HTML app for easy sideloading.

## Tech stack

- [React 19](https://react.dev/)
- [Vite](https://vitejs.dev/) + [vite-plugin-singlefile](https://github.com/richardtallent/vite-plugin-singlefile)
- [TypeScript](https://www.typescriptlang.org/) (strict)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [lucide-react](https://lucide.dev/) icons
- [Vitest](https://vitest.dev/) + React Testing Library

## Requirements

- Node.js 22.12 or newer (CI uses Node.js 24)
- npm

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start the dev server on `127.0.0.1` |
| `npm run build` | Production build (single-file `dist/index.html`) |
| `npm run preview` | Preview the production build locally on `127.0.0.1` |
| `npm test` | Run the Vitest test suite |
| `npm run typecheck` | Run `tsc --noEmit` in strict mode |
| `npm run lint` | Run ESLint over `src` |
| `npm run audit` | Fail on high or critical dependency vulnerabilities |

## Project structure

```
src/
  App.tsx                # Shell, tabs, bottom navigation
  main.tsx               # React entry point
  index.css              # Tailwind imports
  types/camera.ts        # Shared TypeScript types
  lib/modes.ts           # Single source of truth for shooting-mode metadata
  lib/camera.ts          # Camera constants, validators, and display formatters
  hooks/useCameraSettings.ts   # Camera state, presets, shutter/recording (localStorage persisted)
  components/
    Viewfinder.tsx       # Live camera viewfinder + shutter row
    ViewfinderOverlays.tsx     # Grid, focus peaking, zebra, horizon, EV scale
    ProControlBar.tsx    # Pro manual-control panels
    ModeCarousel.tsx     # Shooting-mode switcher
    ZoomSlider.tsx       # Log-scale zoom control
    GalleryView.tsx      # Shot gallery with detail view
    ShotLog.tsx          # Shooting-session log
    SettingsPanel.tsx    # Overlays, presets, video, system, geo settings
    Histogram.tsx        # Simulated live histogram
```

## Testing

Tests use [Vitest](https://vitest.dev/) + [React Testing Library](https://testing-library.com/) with `jsdom`. Run them with:

```sh
npm test
```

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main` and on pull requests:

1. `npm ci` — install dependencies
2. `npm run typecheck` — strict type-check
3. `npm run lint` — ESLint
4. `npm test` — test suite
5. `npm run audit` — dependency audit (high and critical)
6. `npm run build` — production build

CI uses Node.js 24, read-only repository permissions, SHA-pinned actions, a 15-minute job timeout, and cancels superseded pull-request runs.

## Security and privacy

- The app is a frontend simulation: camera capture, image assets, geolocation, and EXIF embedding are mocked. No real device camera, location, or file APIs are used.
- Settings, presets, and mode persist only in this browser's `localStorage`. Stored values are validated on load. Use **Settings → System → Reset local data** to clear them and return to defaults.
- The page sets a Content-Security-Policy meta tag that blocks network connections and third-party content. Inline scripts and styles are allowed because the production build is a single inline HTML file. `frame-ancestors` is ignored in meta CSP; host-level headers are still needed to prevent embedding.
- The page sends `no-referrer`.
- Share uses the Web Share API with only a title, never the current page URL.
