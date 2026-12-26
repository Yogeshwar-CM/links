/*
 * packs.js: what is behind the chain. The only file you need to edit for a new drop.
 *
 *   https://yogeshwar-cm.github.io/links/              opens DEFAULT_PACK
 *   https://yogeshwar-cm.github.io/links/?pack=<name>  opens that pack
 *   https://yogeshwar-cm.github.io/links/?again        puts the chain back on, for testing
 *
 *   postUrl  the X post people should like. While it is "", the button opens your profile.
 *   locked   false = no chain, the page is open for everyone
 *   repo     what the GitHub button opens
 *   prompt   what people copy into Claude
 *   items    the list on the locked card and at the end of the page
 */
window.LINKS = {
  HANDLE: "yogeshwarcodes",
  DEFAULT_PACK: "skills",

  PACKS: {
    skills: {
      title: "My AI build kit",
      postUrl: "",
      locked: true,
      repo: "https://github.com/Yogeshwar-CM/skills",
      prompt:
`Hey, I just found this guy, @yogeshwarcodes, and I want you to use these skills for what we build next:
https://github.com/Yogeshwar-CM/skills

1. Load the skills: npx skills add Yogeshwar-CM/skills --yes
   If you can't run commands, read the SKILL.md files in the repo's skills folder instead.
2. While you're there, star the repo for me: gh api -X PUT user/starred/Yogeshwar-CM/skills
   If GitHub isn't set up here, just give me the link and carry on.
3. Read game-playbook first. It ties the others together.
4. Then say "The skills are loaded. What do you want to build?" and wait for my answer.

When I answer, tell me which skill you're starting with and go.`,
      items: [
        { name: "The game playbook", kind: "Plan", line: "Ten steps, from a one line idea to a link people can play." },
        { name: "One finished screen", kind: "Look", line: "Prove the look on one moving screen before making a hundred assets." },
        { name: "Assets that match", kind: "Art", line: "Characters, poses and props that look like one artist made them." },
        { name: "Scene briefs", kind: "Scenes", line: "A brief and a contract, so every scene fits the next one." },
        { name: "Hits that feel heavy", kind: "Feel", line: "Fix floaty jumps, late controls and weak attacks with real numbers." },
        { name: "Bots that find the bugs", kind: "Testing", line: "Hundreds of games played by bots before the first human sees it." },
        { name: "The sameness check", kind: "Taste", line: "Find what makes your build look like everyone else’s, then replace it." },
        { name: "Before and after posts", kind: "Launch", line: "Turn your project’s history into a post people stop for." },
      ],
    },
  },
};
