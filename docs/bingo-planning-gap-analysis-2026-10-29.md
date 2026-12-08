# Bingo creation and planning gap analysis

Research date: October 29, 2026. Audience: Little Town and Diamond Dogs organizers.

Rechecked December 8, 2026: the findings below still hold. Application source and migrations on `dev` are unchanged since the audit. The completion and validation probes were rerun with the same results. External product guides were not rechecked.

## Finding

The app can run a conventional team bingo. Its larger gap is planning the event and making the organizer's decisions explicit before play. It provides the board, roster, tracking and review machinery, but several rules still live in Discord, the organizer's head, or manual review.

The first improvements should protect an event's scoring and launch, then reduce planning work. A second clan deployment does not require Strapi or shared-database tenancy to get these improvements.

## What already exists

The source audit covered dev commit `d1db952b9c05e001f85520ac364b362db5a37fd6`. That dependency release changes package manifests/locks; these application features also exist in the preceding production release.

- Event name, local-time date entry saved as timestamps, board size, team names, and a setup review step.
- Draft events, manual activation and scheduled auto-activation, automatic ending, early ending, deletion, and board cloning into a new draft.
- Tile editing, reordering, custom points, KC/XP targets and item-name suggestions.
- Player registration/RSN claims, manual drag-and-drop team assignment, captains and side accounts.
- Activation snapshots, missing-snapshot repair, hiscore-driven team KC/XP completion, and admin visibility into unresolved task metrics.
- Discord screenshot ingestion, private image storage, review, attribution, rejection and pending indicators. Diamond Dogs' disconnected Discord setup remains an operational follow-up in #194.
- Team progress, administrator point standings, player XP standings and dependency monitoring.

Evidence: [event setup](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/frontend/src/components/Pages/AdminPanel/BingoDetails/BingoDetails.tsx), [board builder](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/frontend/src/components/Pages/AdminPanel/BoardBuilder/useBoardBuilder.ts), [team drafter](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/frontend/src/components/Pages/AdminPanel/TeamDrafter/useTeamDrafter.ts), and the existing [workflow acceptance report](./redesign-acceptance-2026-10-27.md).

## Fix first: protect the board and validate launch

There is no full organizer readiness gate covering the complete board, valid targets, team assignments, event rules and evidence setup. Manual activation checks registered players and snapshot failures. Scheduled activation can force through snapshot failures. Neither is the same as verifying that an event is ready to play.

More seriously, board saving is available for an active event. The save path replaces tile rows rather than preserving their identifiers. The SQL replacement deletes existing rows, and screenshot submissions reference those rows with `ON DELETE SET NULL`. Consequently, a live board replacement can detach approved submissions from their tiles. This is a source-confirmed mutation path, not a reproduced production incident.

Recommendation: add a launch checklist enforced by the API, lock board identity/requirements after launch, and provide a deliberate correction workflow with stable tile IDs, before/after changes and an audit trail. Check tile count, positive type-specific targets, scoring policy, assigned players, snapshots and proof-channel readiness. Make overrides explicit and recorded.

Evidence: [activation route](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/src/routes/admin.ts#L462), [board save](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/src/db/bingos.ts#L199), [replacement SQL](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/supabase/migrations/20260706000000_audit_fixes.sql#L25), and [submission foreign keys](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/supabase/migrations/20260522000000_initial_schema.sql#L52). Other tools document launch checks and layout locks, including [Anvil](https://anvilosrs.com/guide/admin) and [DropTracker](https://www.droptracker.io/docs/events-create).

## Define what a tile actually requires

The first-class task types are Kill Count, Experience and Drops. There is no structured representation for item alternatives, sets, distinct-item counts, eligible sources, timed challenges or a sequence of subgoals. Organizers can adjudicate creative requirements manually, but the application cannot calculate their component progress.

The clearest mismatch is drop quantity. The authoring UI stores `dropsAmount`, but the completion engine treats a Drops tile as complete once any approved submission is associated with that tile/team. A pure local probe with target 3 and one approved tile association returned complete and awarded the full points. This does not prove the screenshot showed only one item: a reviewer may have certified all three manually. It proves the engine does not track 1/3, 2/3 and 3/3.

Recommendation: either label Drops as whole-tile manual certification, with reviewers checking the entire requirement, or implement counted evidence and typed goals. Start with quantity, any-of and all-of requirements. Define whether a drop can satisfy multiple tiles and how duplicate evidence is handled.

The same probe found that the board validation schema accepts missing/negative targets, and the create schema accepts non-date strings. Those are boundary-validation findings, not proof that every such request persists successfully. The database separately rejects negative points. Strengthen validation without describing that existing database protection as absent.

Evidence: [completion engine](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/src/services/completionEngine.ts#L282), [validation](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/src/lib/validation.ts). The probe was a local read-only script that is not in this repository. No database or production requests were made by that probe.

## Store the event's rules and winning condition

The rules page is shared source content. It explains preparation restrictions and refers to a tiebreaker communicated outside the app. Event setup does not capture a rules version, account/alt policy, eligible drop sources, late-entry policy, proof deadline, dispute window or selected tiebreaker.

Scoring also needs a clear player-facing contract. The engine awards tile points, while `/BingoScores` currently ranks total team XP and labels it accordingly. Administrator point standings already exist. For a points-based event, members need the authoritative points leaderboard and declared tie policy, rather than having to infer the winner from XP.

Recommendation: attach a short rules form/version to each event and publish it before registration closes. Record the victory condition and tiebreaker, and make the member scoreboard use them. Rows, columns, diagonals and blackout bonuses are optional formats; they are not necessary for every OSRS points bingo.

Evidence: [rules](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/frontend/src/components/Pages/BingoRules/BingoRules.tsx#L210), [XP standings](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/frontend/src/components/Pages/BingoScores/BingoScores.tsx#L124), and [event configuration type](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/src/types/index.ts#L29). [OSRSHub's organizer guidance](https://www.osrshub.net/blog/osrs-bingo-rules-drop-verification) covers publishing account, proof and dispute rules.

## Make scheduled boundaries and proof policy explicit

Scheduling is present. Its limitation is precision: the worker polls on a 20-minute interval after each tick, takes start snapshots when activation runs, and can auto-activate with failed snapshots. Hosting pauses or long requests add delay. A scheduled timestamp does not guarantee an exact start capture.

Snapshot refresh stops after the end time, which prevents later gains from drifting into current snapshots. It does not reconstruct the exact final minute from an older snapshot. Discord intake checks active status; it does not directly validate an original message's timestamp against the event window. Image timestamps/codewords and reused images remain reviewer concerns. Message-ID deduplication is already implemented, but is not image-content deduplication.

Recommendation: show the scheduled and actual start, snapshot completeness and last successful update. Enforce event-window/grace-period rules at submission boundaries, add final-update reminders and a deliberate review/finalize step. Keep proof standards usable for mobile players. Do not promise that screenshots or polling can prove activity more precisely than the available data.

Evidence: [20-minute worker and activation](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/src/services/playerSnapshotCron.ts#L16), [intake status check](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/src/services/discordScreenshots.ts#L117). [Wise Old Man's accuracy guidance](https://docs.wiseoldman.net/guides/how-to-join-a-competition) also requires timely updates and player logouts; tracking is not an exact real-time activity feed.

## Improve signup and fair team planning

The app has accounts, invitations, RSN registration, captains and manual team drafting. It does not collect event-specific availability, timezone, account restrictions, content access, preferred activities or expected participation. There is no built-in balancing suggestion using those inputs.

Recommendation: add event signup and roster deadlines, a short availability/content questionnaire, and a balance summary that organizers can override. Do not equate high KC with time available this week. Define substitute, withdrawal, transfer and late-alt rules before play so reassignment does not become a scoring argument.

Evidence: [registration schema](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/src/lib/validation.ts#L102), [drafter](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/frontend/src/components/Pages/AdminPanel/TeamDrafter/useTeamDrafter.ts). [Anvil's guide](https://anvilosrs.com/guide/admin) describes signup answers and draft roster locking. These are useful comparators, not evidence that an automatic balancer is mandatory.

## Help organizers build an achievable board

Board cloning and autocomplete already reduce repeated work. Missing planning aids include a reusable task catalog with prerequisites/difficulty, bulk import/export, effort estimates and a review of whether the roster can reasonably complete the board within its duration.

Recommendation: add reusable task definitions, import with preview/errors, and board checks for inaccessible content, missing KC/XP mappings, duplicate objectives and extreme grind. Show ranges and assumptions for estimated effort. Drop-rate randomness, team size, gear and player experience prevent a single estimated duration from being a promise.

There are also deliberate UI limits: only 16 or 35 tiles, and 2–5 teams. A 5×5 board, solo event or six-team event cannot be set up through the current form. The backend accepts broader positive sizes in places, so this is a supported UI/workflow limit, not a claim that the database inherently cannot store another size. Only one bingo can be active per instance. Little Town and Diamond Dogs can run independently in their separate deployments, but two simultaneous events in one instance are outside the current model.

Evidence: [size/team choices](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/frontend/src/components/Pages/AdminPanel/BingoDetails/BingoDetails.tsx#L200). Expand formats only if the clan wants them; randomizers, auction drafts, tile races and clan-versus-clan administration are optional extensions.

## Finish the event, preserve results and track prizes

Completed status, post-event review, an administrator event-list API and board cloning exist. The reviewed UI still centers on the active/latest event. There is no dedicated historical-event browser, organizer CSV export, signed-off winner record or prize ledger in the inspected paths. Detailed hiscore history for main and side accounts expires five days after the event's end date under the existing retention policy; this does not mean every event record or screenshot is deleted then.

Recommendation: preserve final standings and the rules/board version after pending reviews are resolved. Provide a result/evidence export and event history selector. For clans using GP prizes, record buy-ins, donations, split rules and paid/unpaid payouts. Actual GP transfers can stay in game. Skip the ledger if the event has no entry fees or prizes.

Evidence: [event list API and selectors](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/src/db/bingos.ts#L61), [lifecycle and retention](https://github.com/alcash55/Little-Town/blob/d1db952b9c05e001f85520ac364b362db5a37fd6/backend/src/services/bingoLifecycle.ts), and [DropTracker's published organizer workflow](https://www.droptracker.io/docs/events-create).

## Recommended implementation order

1. Launch validation, stable tile identities and live-board protection. This prevents changes from invalidating an event already in progress.
2. Explicit drop requirements, counted progress or clearly labeled whole-tile certification, plus scoring/tiebreak configuration and a member points leaderboard.
3. Event signup, roster policy, snapshot readiness, exact-window submission rules and final review/results.
4. Reusable task library, import/export, effort/accessibility checks and optional prize accounting.
5. Additional board sizes, solo play, line bonuses, special drafts and other formats when requested by the clans.

## Evidence limits

This is a source audit and primary-source comparison, not a new full browser walkthrough or load test. Pure local probes were run for completion and validation behavior. The earlier full workflow report supplies positive coverage; its tests were not rerun for this research. No production data, configuration, account or Discord message was changed. No new feature implementation or issue creation is implied by this report.

The background research examined ten primary links. Product guides describe advertised capabilities, not independently tested reliability. A clan announcement demonstrates one organizer's choices, not a universal standard. JavaScript-only/indexed pages, coming-soon offerings, questionable catalog examples and unverified balancing claims were excluded from decisive comparisons.
