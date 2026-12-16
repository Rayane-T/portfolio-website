# rayanetayache.com

A plain, one-page academic homepage built with Next.js. All content lives in
`src/data/` (`profile.js`, `cards.js`, `bucketlist.js`).

The only animation is Figure 1 (`src/components/NextToken.jsx`): a trigram language
model trained in the browser on the page's own text and the bucket list. It writes a
sentence one token at a time, shows the probabilities of the most likely next tokens, and
has a temperature slider that goes from greedy (it loops) to gibberish. The bio itself is
never generated. With reduced motion turned on it waits for the Step button.

```bash
npm install
npm run dev
```
