# Progress
Phase 0. Found no existing project under /workspace. Created /workspace/rally-rush and configured strict TypeScript, Vite, Vitest and Playwright. Next up is deterministic physics.

Phase 1. Fixed-clock court, buffered movement, jump, dive, contact filtering, speed bounds and three types of aerial hit. Vitest passed 4 physics cases and three simulated refresh rates. The playable walls sit 58 px inside the logical scene, and a ceiling keeps the ball below the HUD.

Phase 2–3. Implemented timed/manual serves, point lock, deuce, set progression, result stats and stalled-rally re-serve. AI uses the same static collision integrator as the ball, with observation frequency, intercept planning, position error and tactical behavior varying by difficulty. Eight unit tests passed including 100 seeded Easy/Master games.
