# rayanetayache.com

A plain, one-page academic homepage built with Next.js. All content lives in
`src/data/` (`profile.js`, `cards.js`, `bucketlist.js`).

The only animation is a small rubber ball (`src/components/BouncyBall.jsx`). It drops
onto the name when the page loads, bounces off the window edges and off any element
marked `data-solid`, and can be picked up and thrown with the mouse or a finger. Hard
hits make it wince and nudge the block it hit. With reduced motion turned on it starts
at rest in the corner.

```bash
npm install
npm run dev
```
