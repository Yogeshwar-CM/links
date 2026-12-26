# links

Link packs by [@yogeshwarcodes](https://x.com/yogeshwarcodes), wrapped in a chain. One follow drops it.

**Live:** https://yogeshwar-cm.github.io/links/

## Add a pack

Open `packs.js`, copy the block at the bottom, give it a name and fill in your links. Push, wait about a minute, then share:

`https://yogeshwar-cm.github.io/links/?pack=your-pack-name`

- `postUrl`: the X post the pack belongs to. The share button then turns into a repost button.
- `askForPost: true`: visitors paste the link to that post before they follow.
- `locked: false`: no chain, the links are open for everyone.

## Good to know

- The page can't see who follows on X, so it trusts people. The links are readable in `packs.js`, so don't put anything secret there.
- No accounts, no cookies, no server. It remembers in the visitor's own browser that they opened a pack. Visits and button taps are counted anonymously with [GoatCounter](https://www.goatcounter.com) (`stats.js`).
- The chain is real 3D with simple rope physics (`src/chain.js`, built on [three.js](https://threejs.org), MIT). After a change, rebuild it with:

```
npm install three@0.188 esbuild
npx esbuild src/chain.js --bundle --minify --format=iife --global-name=Chain --outfile=chain.js
```

Fonts: Sofia Sans and Sofia Sans Extra Condensed, SIL Open Font License.
