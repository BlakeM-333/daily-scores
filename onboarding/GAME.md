# New game onboarding

- [ ] Confirm game identity, official play URL, daily puzzle and share formats. Keep a stable snake_case game key and display name.
- [ ] Add parser and GAMES entry to parsers.py only if not already present. Document date derivation, ranking direction, failure handling, tiebreaks and duplicate submission policy. Add parser fixtures and ranking tests; do not reprocess historical scores without approval.
- [ ] Confirm Discord ingestion and published docs/data.json include the game; inspect daily results and per-game career statistics.
- [ ] Add presentation metadata to docs/league-registry.js. Use verified HTTPS official link, or omit it if not confirmed. The exported bot game registry is authoritative for participation, not the website metadata.
- [ ] Create matching transparent fantasy pixel-art icon in docs/assets/environment/<game-key>.png; register its icon stem. Until available, use shared fallback SVG. Preserve existing icons.
- [ ] Review development Game Integration Audit for missing metadata, artwork and links. Check Daily Challenges, Quest Log, score breakdown, player Games tab, historical navigation and applicable achievements.
- [ ] Test new and unknown game keys, no submissions, zero points, ties, best-four cap, missing icon fallback and mobile layout. Never change ranking merely to add artwork.
- [ ] Compare original score and state files, check budget, pass isolated regression/browser QA, obtain user acceptance and explicit production approval, deploy and verify.
