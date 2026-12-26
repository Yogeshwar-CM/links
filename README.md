# links

The page behind my X posts, [@yogeshwarcodes](https://x.com/yogeshwarcodes). Like the post, follow, come back, and the chain drops. Behind it: who I am, what AI builds usually get wrong, and a prompt that loads [my skills](https://github.com/Yogeshwar-CM/skills) into your agent.

**Live:** https://yogeshwar-cm.github.io/links/

## Change it

- `packs.js`: the list on the locked card, the prompt people copy, the GitHub link and the X post (`postUrl`). While `postUrl` is empty, the button opens my profile.
- `index.html`: the words on the page. `home.js`: the four tools (better prompts, the done check, house rules, the timing sliders).
- Add a second pack in `packs.js` and share it with `?pack=its-name`.
- Open `?again` to put the chain back on and test it.

## Good to know

- The page can't see likes or follows on X, so it trusts people. Everything here is readable in the source, so don't put anything secret in it.
- No accounts, no cookies, no server. It remembers in the visitor's own browser that they opened it. Visits and button taps are counted anonymously with [GoatCounter](https://www.goatcounter.com) (`stats.js`).
- The chain is real 3D with simple rope physics (`src/chain.js`, built on [three.js](https://threejs.org), MIT). After a change, rebuild it with:

```
npm install three@0.188 esbuild
npx esbuild src/chain.js --bundle --minify --format=iife --global-name=Chain --outfile=chain.js
```

Fonts: Sofia Sans and Sofia Sans Extra Condensed, SIL Open Font License.
