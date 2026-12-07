# Security

Report a vulnerability privately. Open the repo's Security tab and click "Report a vulnerability". Don't put it in a public issue.

## What counts

- A rule or the config that runs code, touches files or reaches the network when it shouldn't.
- Input that makes a rule hang or eat memory. Lint runs in CI, and a stuck lint step is a stuck pipeline.
- The installer or the Go lint wrapper writing, deleting or running anything beyond what it says it owns.
- A dependency problem that affects these packages as released.

## What doesn't

A rule that misses something it should catch. That's a bug, so open a normal issue.

This project doesn't make code safe and doesn't claim to. See the notice in the README.

## Versions

Only the latest GitHub release gets fixes. Nothing is on npm.

## Response

One person maintains this. I'll answer when I can. No response time is promised.
