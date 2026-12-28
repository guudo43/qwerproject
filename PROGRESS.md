# Progress
Phase 0. Found no existing project under /workspace. Created /workspace/rally-rush and configured strict TypeScript, Vite, Vitest and Playwright. Next up is deterministic physics.

Phase 1. Fixed-clock court, buffered movement, jump, dive, contact filtering, speed bounds and three types of aerial hit. Vitest passed 4 physics cases and three simulated refresh rates. The playable walls sit 58 px inside the logical scene, and a ceiling keeps the ball below the HUD.

Phase 2–3. Implemented timed/manual serves, point lock, deuce, set progression, result stats and stalled-rally re-serve. AI uses the same static collision integrator as the ball, with observation frequency, intercept planning, position error and tactical behavior varying by difficulty. Eight unit tests passed including 100 seeded Easy/Master games.

Phase 4–6. Painted four distinct Canvas athletes and three layered, cached venues. Generated an original menu illustration. Connected bilingual menu, roster, venues, settings, match, results and practice. Added hit effects, audio synthesis and independent touch contacts.

Phase 7–8 in progress. Production TypeScript/Vite build succeeded. Initial Chromium run showed menu, local and AI flow, settings persistence, result, and court aspect-ratio coverage working. Visual review identified overlapping winner sprites and a clipped key-art ball. Browser tests revealed focus handling on the practice checkbox. Fixed both product issues and rerunning validation. Real-device iPad access is unavailable in this workspace.

## Resume checkpoint

The interrupted working tree, including screenshots and tests, was committed as `88a7508` in `/workspace/rally-rush`. A local Git clone at `/workspace/qwerproject` contains all four pre-resume commits and uses the original folder as its origin. Continued development is in the clone.

- Fixed launcher state restoration after exiting the tutorial and verified all six stages with real physics inputs.
- Added regression coverage for a stalled ball on the net and invalid settings storage.
- Moved the static background onto the court container, cached stationary net sprites, and redraw the paused court only when its viewport size changes. Gameplay coordinates and time step were preserved.
- Production build and Vitest succeeded. The production smoke test measured 60 FPS on desktop Chromium and 22 FPS on headless WebKit with an emulated tablet, with clean browser consoles. A physical iPad was unavailable. See `docs/QA.md` for the profiling findings.
- Final cloned-worktree checks passed: production build, Vitest 19/19, Playwright 16 passed with two expected CDP-only skips. Refreshed the visual QA captures. The production build is in `/workspace/qwerproject/dist`.

## Windows playtest package

Generated `playtest/RALLY-RUSH-Windows-Playtest.zip` from the production build. The archive contains one self-contained HTML file, a Windows quick-start guide, and font licenses. `npm run build:playtest` regenerates the contents. Tested the extracted HTML in offline headless Chromium on the Cloud Linux host, including AI, two-player keyboard movement, practice, pause, and settings persistence. The test detected no HTTP requests or console errors. Windows hardware was unavailable.

## Typography pass

Switched the interface to system sans-serif with an explicit Korean font stack. Reduced the pause title from up to 64 px to 34 px, corrected word wrapping and dialog spacing, and stacked the result layout on narrow screens. The game's wordmark keeps its original lettering. Rebuilt and verified the tracked Windows test-play ZIP. Build passed, Vitest passed all 19 tests, Playwright passed 19 tests with two expected CDP-only skips, and the extracted offline playtest passed. Reviewed the updated Korean pause and 320 px result screenshots.

## Player labels and clean interface

Added optional names below court selection, saved on the current browser, with localized fallback labels. Match labels are captured at the start of each match so editing the next match does not alter the previous result. Updated the menus and HUD to light neutral surfaces with a blue accent, and replaced the drawn net with a neutral mesh and white tape at the existing bounds. Reviewed the main, setup, match, pause and result screenshots. Production build and all 19 unit tests passed. Playwright passed 22 tests with two Chromium-only CDP skips. Rebuilt and tested the extracted Windows playtest ZIP offline.

## Dark mode, shared player selection, and nickname reset

Applied a neutral dark palette with the existing blue focus and action color. Both player rosters now appear side by side with separate selections and selected-character labels. Finishing a match clears saved input names while its result still uses the names captured at kickoff. Verified the layout at 320 × 700, 844 × 390, and 1366 × 768, plus nickname reset for rematch and after reloading. Build and all 19 unit tests passed. Playwright passed 25 tests with two expected CDP skips, and the rebuilt Windows ZIP passed its offline playtest.

## Scoring feedback polish

Replaced the bordered point label with two lines of clear text. The scoring side flashes briefly in blue, its number grows once, and a short ring spreads from the ball's landing spot. The callout fades out in 0.78 seconds. A floor hit and its point event now produce one impact effect in a match. Reduced motion keeps the text visible and disables the new scoring motion. Verified the Korean point screenshot, 19 unit tests, 28 browser tests with two expected CDP-only skips, and offline execution from the rebuilt Windows ZIP.

## AI difficulty ladder

Rebalanced receive error, reactions, and attack frequency from Easy through Master. Master now searches bounded movement, jump, dive, and swing inputs in a scratch World and ranks shots by projected coverage. The live match only receives ordinary player commands. In seeded first-to-seven comparisons, Master went 30–0 against the previous Master (210–5 in points) and 30–0 against Hard (210–0). Full comparison results are in `docs/QA.md`. Verified the production build, 20 unit tests, 28 browser tests with two expected CDP skips, and offline execution from the rebuilt Windows ZIP.

## Court-themed arcade UI

Recomposed the main menu around the original full-stage artwork and gave each venue a distinct palette drawn from its court. Court selection now updates the background and accents used in setup, settings, the scoreboard, pause, and results. The court selector uses image-led cards on wide screens and compact horizontal cards on phones. Adjusted the key-art crop after visual review so the ball remains visible in the Korean portrait menu. Match physics and AI parameters were unchanged.

During QA, a WebKit pause click coincided with a change to the score display and was lost when the HUD markup was rebuilt. The pause control now stays mounted during scoreboard updates. The venue browser test covers retained focus and successful pause after a live HUD update.

Production build, 20 unit tests, and 31 browser tests passed. The two expected skips were the mobile Chromium CDP test in the desktop Chromium and WebKit projects. Updated the visual captures and verified the extracted Windows ZIP in offline Chromium. Real Windows hardware and a physical iPad were unavailable.

## Venue openings and serve choreography

Added a 4.15-second match introduction for the initial AI and local match. The venue shot shows Sunset Bay gulls and a downward camera move, Neon Arena spectators waving light sticks, or Sky Garden wind and original instrumental audio. The second shot shows the selected athletes and escaped match nicknames on sliding versus nameplates. Escape and the on-screen button skip the opening. Practice and rematches still go straight to play or the countdown. The presentation clock aligns with the opening audio even when the rendering frame rate drops. Backgrounding pauses the opening and defers the start of the match.

Neon Arena's score reaction is clipped to the stands and uses animated spectator arms. Serves now have a 0.35-second toss and contact lead-in. The 391 px launch height, horizontal speed of 465 px/s, vertical speed of −700 px/s, spin and collision behavior are preserved. Tests compare both mirrored serves against the former trajectory for 95 fixed steps. Reviewed the venue shots, landscape and portrait matchups, and four serve frames. Physical Windows hardware and iPad were unavailable.

Final verification passed the production build, 22 unit tests, 37 browser tests with two expected CDP-only skips, and one offline Chromium playtest of the extracted Windows ZIP. The package plays the same introduction and includes all three sound clips inline.

## Serve arm placement

Adjusted Moki, Pip, and Bumo's shoulders, grips, and arm layering to keep the held ball beside the torso. Bolt keeps the original serving pose. Reviewed all four athletes holding, tossing, hitting, and following through from both sides. The serve regression now checks each visual grip, the visual contact point, and the original deterministic launch and flight.

The production build, all 22 unit tests, and 37 browser tests passed. The two CDP-only skips were expected in desktop Chromium and WebKit. The refreshed Windows ZIP passed its offline Chromium playtest.

## Master balance adjustment

Master now uses its precise tactical search on 85% of incoming shots and its standard trajectory-based controller on the remaining 15%. The seeded choice stays fixed for that shot. In 24 paired first-to-seven games against Hard, the previous Master won 168–0 on aggregate and the adjusted Master won 168–17, with Hard scoring in 11 of 24 matches.

Verified the production build, all 22 unit tests, 37 browser tests with two expected CDP-only skips, and the extracted Windows ZIP in offline Chromium.
