# Franky Fu Portfolio

Personal portfolio for Franky Fu, a software developer in Edmonton building modern web experiences with AI-assisted workflows.

## Tech stack

- React 19
- TypeScript
- Vite
- Framer Motion

## Local development

```bash
npm install
npm run dev
```

## Astral Atelier

The home page uses a responsive portrait, an original WebGL2 particle field, an animated SVG glass star, five illustrated projects and a moonlit closing card. The particles fall back to Canvas 2D when WebGL2 is unavailable. Existing bookmarks to /2d still work. The full project archive is at /works.

The optional dev:hydra and setup:hydra scripts require a separate private preview directory. Its engine, shaders, scene files and fonts stay out of Git and the production build. The public website runs independently of the preview.

## Production build

```bash
npm test
npm run build
```

## Background audio

The optional looping soundtrack lives at `public/audio/title-arcana-ver2.mp3` and is controlled by `src/components/BackgroundMusic.tsx`. It starts only after user interaction, uses 22% volume, remembers a muted preference, and pauses while the page is hidden.

Replace the MP3 at the same public path to change the soundtrack, then rerun `npm test` and `npm run build`.

## Video assets

The gallery plays the local Monica Everett film on request. Legacy development videos in src/data/media.ts are placeholders for isolated component tests. Keep these URLs out of the public site.
