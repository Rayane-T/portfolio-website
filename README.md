# rayanetayache.com

A plain, one-page academic homepage built with Next.js. All content lives in
`src/data/` (`profile.js`, `cards.js`, `bucketlist.js`).

The only animation is Figure 1 (`src/components/QAgent.jsx`): a small grid world in
which a round agent learns by tabular Q-learning (epsilon-greedy, plus Dyna-Q
planning from a remembered model of the grid) to walk from its start cell to a +1 reward. Visitors
click a cell, or use the arrow keys, to move the reward; the shading shows the learned
value of each cell and the ticks show the greedy action. With reduced motion turned on,
training runs instantly and the figure stays still.

```bash
npm install
npm run dev
```
