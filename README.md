# rayanetayache.com

A plain, one-page academic homepage built with Next.js. All content lives in
`src/data/` (`profile.js`, `cards.js`, `bucketlist.js`).

The only animation is Figure 1 (`src/components/GradientDescent.jsx`): a one-dimensional
loss curve with a local minimum, a plateau and a global minimum. Clicking the curve sets
the starting point θ₀ and a small ball runs plain gradient descent, θ ← θ − η·L′(θ), one
hop per iteration, leaving its iterates behind as dots. Three learning rates (timid,
textbook, ambitious) and a momentum toggle show the usual outcomes: crawling, getting
stuck, oscillating, or diverging off the chart. The caption reports the result in a
suitably dry tone. Hovering shows the tangent and the gradient under the cursor. With
reduced motion turned on the run is computed at once and drawn without animation.

```bash
npm install
npm run dev
```
