# Services staff dashboard release — 23 December 2026

The user authorized pushing and deploying the locally implemented Services and Mobility staff dashboard redesigns. Both are live on Namecheap. Services: https://services.grandlineautomw.com/staff . Mobility: https://mobility.grandlineautomw.com/staff . Sign-in and existing staff authorization remain required.

Services repository checkpoint: `670f15a865c2125287c2764a82a0b538cba726d3`, branch `codex/unified-live-submissions`. The existing deletion-only remote history was merged without a force push. The built application source checkpoint is `d80784a58f0a0168b2b47d655674b4ec49e6281a`; application source, dependencies and lockfile are identical after the history merge. Remote deletion regression tests were adapted to the redesigned navigation. An outdated submission-message assertion was corrected to retain the current no-payment-expiry policy.

## Verification

- Clean final Services suite: 98 tests in 22 files passed. Mobility: 103 tests in 26 files passed. Earlier runs interrupted by machine suspension/worker startup timeouts were superseded by clean one-worker runs.
- Both typechecks, lint checks and configured Node production builds passed. Public artifacts passed private-configuration scanning.
- Both local builds passed 15 HTTP route checks. After deployment, 15 live routes passed: homepages, public catalogues, listing forms, staff entry/provider URLs, robots and sitemaps, plus Mobility ride coordination.
- All live JavaScript/CSS assets were byte-identical to the tested builds: Services 47, Mobility 65. Anonymous staff routes did not render the protected staff rail.
- Previous responsive fixture evidence remains in DASHBOARD_VERIFICATION.md. This release did not perform authenticated production mutations or create listings. Signed-in production interactions were not re-tested.

## Deployment and rollback

Current private live configuration and Passenger bridge were preserved. Uploaded archives were SHA-256 checked before staged replacement. Services artifact SHA-256: `4d0df846627ded859f5d3044cd9530ad53607b0732d6d12df2f869064c24bddb`.

Services rollback: `/home/granqwip/grandline-apps/services.rollback-dashboard-redesign-20261223T033822Z`.
Mobility rollback: `/home/granqwip/grandline-apps/mobility.rollback-dashboard-redesign-20261223T061449Z`.

Private operational evidence: workspace `.grandline-implementation-buffer/dashboard-release-20261223/`, including deployment manifests, logs and live-verification.json. No backend, database, DNS or Auto Hub deployment was performed. Existing local deployment notes, build-helper modifications and deploy/ directories were preserved; autostash backups from history reconciliation remain available.
