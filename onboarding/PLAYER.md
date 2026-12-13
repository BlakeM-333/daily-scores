# New player onboarding

Use a new checklist per player. Do not enroll a real player merely to test a feature.

- [ ] Obtain player consent and preferred display name; verify immutable Discord user ID privately. Invite to server and grant only appropriate channel/role permissions; confirm bot can read submissions.
- [ ] Explain eligible games, share formats, Central Time day boundaries, ranking, Daily Roll rules and privacy.
- [ ] Obtain character reference/preferences and approval; match the existing fantasy pixel-art style. Preserve original roster artwork.
- [ ] Prepare portrait and podium PNGs, then applicable victory, inactive, idle animation and rare victory assets as supported by the current release. Optimize transparent assets and verify mobile crops; use existing fallback for unimplemented poses.
- [ ] Add canonical character ID, name, aliases, class, metadata and paths to docs/league-registry.js; check unique aliases case-insensitively. Display names are not authentication identities.
- [ ] Verify bot recognizes the Discord player's submissions and that profile key generation uses immutable ID. Do not publish new sensitive identity mappings.
- [ ] If Daily Roll eligibility is approved, separately enroll the actual Discord identity in development and production allowlists using authorized server-side process. Production enrollment requires explicit approval. Never bypass authentication or insert synthetic real roll records.
- [ ] Verify actual Discord login and once-per-day idempotent roll in development; check profile, quest log, achievements and existing historical standings. Test sixth-player layout and scrolling on desktop/mobile, ties, zero points, missing submissions, and missing art.
- [ ] Run regression and browser QA with isolated synthetic fixtures; compare existing score/state/config blobs and verify no production roll writes.
- [ ] Review free-tier usage and obtain explicit approval of exact release commit; deploy, verify live site and preserve all existing records.

Future features: include progression cosmetics, Guild consent and settings only when implemented. Update this checklist for each release.
