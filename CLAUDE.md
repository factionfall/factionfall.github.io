@AGENTS.md

<!-- All rules live in AGENTS.md (shared with other coding agents). Put Claude-only notes below. -->

## Commits and releases
- Commit finished, checked tasks without asking. Do not ask for permission to commit.
- Never push: the maintainer does that. Only exception: the skill `release`, which pushes `main` and the tag.
- Before asking the maintainer to try something out, make a release (skill `release`) without asking, so that it can be
  tried on the phone. The stop conditions of the skill still apply.
- Standing consent of the maintainer (2026-12-27): finished, checked packages are released at once with the skill `release`,
  including the push of `main` and the tag. Never ask whether to release. Only its stop conditions are a reason to ask.
