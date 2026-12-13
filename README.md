# MORE SURE  默许视觉

An interactive autumn/winter photography lookbook with three stories, an original electronic score and downloadable postcards.

## Local preview

Use Node.js 22. Run `npm ci`, then `npm run dev`. The frontend runs on Vite and React. All photographs, lettering, cursors, type and sound are served locally.

- Scroll down from a cover or choose **Explore lookbook**. Use the arrow keys, swipe, or drag to browse.
- Click a cover title or gallery photograph to open its chapter. Select any chapter image for a larger view. Escape closes the viewer or returns to the rail.
- **Studio** introduces the collection. **Index** shows all fifteen looks. **Sound** is opt-in.
- Scroll to the end of a chapter to download its signed postcard.

## Development

- `src/config.ts` contains the chapter order, captions and photo IDs. The web project ships with the optimized images used in this edition.
- `src/motion.js` handles the damped gallery response and minimum spacing. `src/Snow.jsx` handles the light snowfall.
- `npm run build` writes the site to `dist/client`. Run `npm test` to check motion and packaging.
- `npm run score` synthesizes the music locally. `npm run render` exports one 32.5 s film using Remotion and the same React layouts. Set `CHROME` to a compatible Chrome executable if needed. The optional `FFMPEG` variable selects a local FFmpeg installation.
- Replacing photographs in `public/photos` and running `node scripts/previews.mjs` does not require the camera originals. The optional `npm run photos` import script expects the original ordered set in a sibling `pic` folder, excluded from this repository.

The photographs and studio identity belong to their respective rights holders.
