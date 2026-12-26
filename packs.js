/*
 * packs.js: the only file you edit to add or change a pack.
 *
 *   https://yogeshwar-cm.github.io/links/             opens DEFAULT_PACK
 *   https://yogeshwar-cm.github.io/links/?pack=<name>  opens that pack
 *
 * Each pack:
 *   title       shown on the card and in the browser tab
 *   subtitle    one line under the big headline
 *   postUrl     the X post this pack belongs to. Can stay "" until you have posted.
 *   askForPost  true = visitors paste the link to your post before they follow (needs postUrl)
 *   locked      false = no chain, the links are open for everyone
 *   items       the links: name, kind, summary, catch, url, and an optional prompt to copy
 */
window.LINKS = {
  HANDLE: "yogeshwarcodes",
  DEFAULT_PACK: "ai-games",

  PACKS: {
    "ai-games": {
      title: "Free stuff for building games with AI",
      subtitle: "Free art, sound, animation, and the prompts to put them together.",
      postUrl: "",
      askForPost: false,
      locked: true,
      items: [
        {
          name: "The game playbook",
          kind: "Prompts",
          summary: "Ten steps with ten prompts, from a one line idea to a link people can play.",
          catch: "Three steps make you stop and choose. Those are the ones that matter.",
          url: "https://yogeshwar-cm.github.io/skills/game-playbook/",
          prompt:
`You are the lead developer and art director on a new game. I make the taste decisions, you make the technical ones.

The idea: [one sentence]
Where people play it: [browser link / desktop / phone]
A game I love, and what I would change about it: [game, change]
What I am tired of seeing: [list]

Work in this order and do not skip ahead:
1. Ask me at most 3 questions, only about things you cannot decide yourself.
2. Show me 4 looks that share no palette, no hero type and no setting. STOP. I pick one or reject all four.
3. Write a one page plan: modes, core loop, systems, tech, quality checks. STOP.
4. Build ONE finished screen: hero, one enemy, one background, real animation, sound. STOP.
5. Only after I say yes: the asset set, then the scenes, then the full build.
6. Keep the game rules and the drawing code in separate files, so the art can be replaced without touching the rules.
7. Write a bot that plays the game and run it hundreds of times. Fix what breaks.
8. Look at your own screenshots and list the 5 weakest things. Fix them. Do this at least 3 times.
9. Publish it and send me the link.

Rules: original characters only. No placeholder art in anything you call finished. Tell me plainly what you did not test.`,
        },
        {
          name: "One finished screen",
          kind: "Prompt",
          summary: "Make the agent prove the look on one moving screen before it makes a hundred assets.",
          catch: "You have to say no if it isn't good yet.",
          url: "https://yogeshwar-cm.github.io/skills/look-test/",
        },
        {
          name: "Poly Haven",
          kind: "3D and light",
          summary: "Skies for lighting, textures and 3D models. One good sky fixes most flat scenes.",
          catch: "Files are big. Grab the 1K or 2K size for browser games.",
          url: "https://polyhaven.com/",
        },
        {
          name: "ambientCG",
          kind: "Textures",
          summary: "Wood, metal, stone and cloth surfaces, ready to drop on a 3D model.",
          catch: "Mix too many and the style falls apart. Pick a few.",
          url: "https://ambientcg.com/",
        },
        {
          name: "Kenney",
          kind: "Game art",
          summary: "Huge packs of sprites, 3D pieces, buttons and sounds made for games.",
          catch: "Lots of people use them. Great to start, easy to recognise.",
          url: "https://kenney.nl/assets",
        },
        {
          name: "Mixamo",
          kind: "Animation",
          summary: "Punches, runs, falls and dances you can put on your own 3D character.",
          catch: "Needs a free Adobe account.",
          url: "https://www.mixamo.com/",
        },
        {
          name: "three.js examples",
          kind: "3D code",
          summary: "Hundreds of working 3D demos with the source. Point your agent at one instead of describing it.",
          catch: "Some models in the demos have their own licence.",
          url: "https://threejs.org/examples/",
        },
        {
          name: "jsfxr",
          kind: "Sound",
          summary: "Make hits, jumps and pickups in the browser. Press a button until it sounds right.",
          catch: "It sounds retro, on purpose.",
          url: "https://sfxr.me/",
        },
        {
          name: "Freesound",
          kind: "Sound",
          summary: "Real recorded sounds, from rain on a roof to a sword leaving its case.",
          catch: "Check the licence on each sound. Some don't allow commercial use.",
          url: "https://freesound.org/",
        },
        {
          name: "Moonfang Dojo",
          kind: "Play it",
          summary: "A 3D fighting game built with an AI agent. Runs in your browser.",
          catch: "The hardest bot does not feel sorry for you.",
          url: "https://yogeshwar-cm.github.io/moonfang-dojo/",
        },
      ],
    },

    // Copy this block for your next pack, then share ?pack=my-next-pack
    // "my-next-pack": {
    //   title: "What is in it",
    //   subtitle: "One line about why it is worth opening.",
    //   postUrl: "https://x.com/yogeshwarcodes/status/123",
    //   askForPost: false,
    //   locked: true,
    //   items: [
    //     { name: "", kind: "", summary: "", catch: "", url: "https://", prompt: "" },
    //   ],
    // },
  },
};
