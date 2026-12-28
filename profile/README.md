# Nansel's GitHub profile generator

An original visual system inspired by the silver / black portfolio identity at nansel.online. All images are locally generated standalone SVGs, with light and dark variants, accessible descriptions and reduced-motion support. No third-party card services or npm dependencies.

- **profile/data/profile.json**: edit name, work, writing, links and toolkit.
- **profile/templates/README.md**: adjust section order and placement.
- **profile/src/collect.mjs**: collects public GitHub repositories, profile-visible contribution activity, PRs and sampled public language bytes.
- **profile/src/stats.mjs**: validates data and calculates summaries (no network).
- **profile/src/svg.mjs** and **cards.mjs**: shared visual system and independent cards.
- **profile/data/stats.json**: latest validated snapshot, generated automatically.
- **profile/dist/**: generated image files, do not edit directly.

The existing public-profile GitHub Action tests, generates and commits changed output every three hours, on dispatch or source changes. The workflow token is used only at runtime. No credential is stored in this repository. Failed collection or validation cannot publish a replacement profile.

From the profile directory:

```sh
npm test
GITHUB_TOKEN=... npm run generate
npm run offline
```

Offline regeneration requires an existing live snapshot. Interactive cards link to portfolio, GitHub activity, repositories and contact destinations; GitHub READMEs do not support arbitrary interactive JavaScript.
