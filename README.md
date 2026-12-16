## Portfolio — dark physics lab direction

Next.js site for Rayane Tayache, styled as a researcher profile.

- Hero: a damped spring lattice (`src/components/FieldCanvas.jsx`) that bends toward the cursor like a gravitational well. Click emits a radial pulse. When idle, a probe drifts on a Lissajous path. Pauses off-screen and respects `prefers-reduced-motion`.
- Content lives in `src/data/cards.js` (projects, experience, leadership) and `src/data/profile.js` (links, education, research, certifications, bucket list).
- CV link: `src/config/links.js`.

```
npm install
npm run dev
```
