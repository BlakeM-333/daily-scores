# Daily Game League roadmap

Working roadmap approved December 13, 2026. Future scope is provisional; every production release requires explicit approval of the tested commit. Keep operating costs at $0; no paid resources, payment methods or automatic upgrades. Protect historical scores, official rolls, existing character artwork, mobile usability and reduced-motion accessibility. Use isolated development, regression and browser QA, user acceptance, then pre/post-production checks.

| Version | Scope |
|---|---|
| V1.4 | Released: dynamic time-of-day environments, Winter Festival, champion effects |
| V1.5A | Centralized presentation registries, game integration audit, onboarding playbooks |
| V1.5E | Current priority before V1.5B — Hall of Fortune, four official roll boards and profile statistics. Apply fortune_history.sql separately in each authorized environment before release. |
| V1.5B | Five existing characters: custom victory and humorous inactive poses |
| V1.5C | Lightweight idle and victory animation, pose selection, inactive players outside the ranked race |
| V1.5D | Rare dominant-victory Easter eggs; calibrate against historical margins; preserve scoring |
| V1.6 | Seasonal time-of-day artwork, winter first; layered snowfall, wind, ambient kingdom activity; extended foreground and soft seamless blend into content on desktop/mobile |
| V1.7 | Cosmetic character progression, equipment unlocks, personal trophy rooms |
| V1.8 | Competitive Arena: weekly/monthly championships, rivalries, head-to-head, mastery, optional weekly quests, seasons and power rankings |
| V1.9 | Hall of Legends: records, historic streaks, legendary moments, league milestones |
| V2.0 | Daily Gaming Hub: personal dashboard, game launcher/discovery, Adventurers' Guild, optional integrations and other leagues subject to feasibility |

## Design constraints
- Separate winter landscape duration from festive decorations; dates TBD. Support morning/daytime/sunset/night within seasonal worlds.
- Blend foreground stone/grass/snow into navy page background behind content rather than stretching artwork or obscuring controls.
- Inactive means no submitted score, not zero points; never fabricate rankings. Rare poses cosmetic only, no scoring impact. Public frontend rules cannot be truly secret.
- Adventurers' Guild is separate from daily competitive scoring; personal step goals, language learning/streaks, custom and collaborative quests, consistency rewards. Aim for under ten seconds per daily submission. Prototype opt-in Apple Shortcuts/Health, Android Health Connect, Discord commands and quick check-in; no unsupported Duolingo API dependency. Assess consent, privacy, revocation, data minimization, retroactive submissions and free-tier feasibility before implementation.
- Keep the onboarding playbooks current: [players](onboarding/PLAYER.md) and [games](onboarding/GAME.md).
