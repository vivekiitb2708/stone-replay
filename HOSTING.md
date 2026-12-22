# Hosted research pilot

[Open FX Lab](https://stonereplay-fx-lab.briskherb128.chatgpt.site) · [Introduction and film](https://stonereplay-fx-lab.briskherb128.chatgpt.site/pilot.html)

The hosted edition uses the platform identity and a managed D1 database. Site access is separately controlled by the owner. Guests on static copies save locally. The standalone Node edition has separate credentials and SQLite storage. History does not migrate between editions.

## Hosted data

The worker accepts identity only from the trusted Sites gateway. **Never expose this handler directly to the internet** through a server that forwards caller-supplied identity headers. Keep the gateway in front of every route. The application stores a site-specific user ID, experiment settings, timestamps and optional survey responses. The owner can inspect database records. No user-facing route lists another participant's data.

- Save to account keeps the latest 50 configurations. History restores a run or deletes it after confirmation.
- Pilot feedback stores a usefulness rating from 1 to 5 and a comment up to 600 characters. A new submission replaces the previous response for the same account. Do not submit sensitive information.
- The GitHub issue link on the introduction page is public. Use the dashboard's signed-in survey for private comments.

## Build and test

Run from the repository root on Node 24.

```sh
node host/build.mjs
node --test test.mjs host/check.mjs
```

The generator embeds the dashboard, model, monthly data and video into worker/index.js. Deploy as an ES module using a Sites Worker project with the DB binding and the included drizzle migrations. Copy the generated worker to dist/server/index.js before packaging. Keep all project IDs and credentials outside the public repository. Tests use temporary SQLite storage to exercise the handler and simulate the gateway. They do not verify a live identity provider.

## Hosted API

The hosted handler serves health, market, replay and history under /api/v1. Register, login and logout are handled by the platform. Use same-origin JSON POST requests. History writes return 200 with updated items. POST /api/v1/remove takes an integer id and returns the caller's remaining history. POST /api/v1/feedback accepts score and note and returns a saved flag. History responses disable caching.

## Validation protocol

Invite one independent educator or analyst after obtaining permission. Give them the dashboard link and ask them to identify which strategy loses the most return when costs rise from 10 to 50 bps. Ask them to save both runs, recover the original settings, export a ledger and submit the survey. Record whether they succeeded without help and what prevented completion. Verify that the answer matches the research note. Log only observed results, distinguish internal tests from external sessions and obtain separate permission before quoting a participant.
