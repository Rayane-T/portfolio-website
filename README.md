# rayanetayache.com

A plain, one-page academic homepage built with Next.js. All content lives in
`src/data/` (`profile.js`, `cards.js`, `bucketlist.js`).

The only animation is Figure 1 (`src/components/GaussianProcess.jsx`), a Gaussian
process regression you can poke. Click the plot to add an observation (click a point
again to remove it) and the posterior updates: the 95% band tightens around the data
and three sample functions keep wobbling inside it. The wobble moves each sample along a
great circle of Gaussian draws (Hennig, 2013), so every frame is still a valid posterior
sample. "Ask where it's least sure" queries the point of highest variance against a
hidden function. With reduced motion on, the samples hold still.

```bash
npm install
npm run dev
```
