# Result-card FileReader timeout follow-up (2027-01-01)

Base `ea457e5f040d2a34d046286a6ec76a3aa8839483`, independent branch `luminous/game-type-result-card-timeout-20270101`. Previous candidate and its QA/deployment state are unchanged.

- UI only: if local FileReader does not complete, reject after 5,000 ms, clear the deadline on all outcomes, detach callbacks and guard settlement. Attempt abort after settling; errors and late callbacks cannot settle twice or overwrite the result. The existing catch/finally restores the generate control for the current assessment, while generation token/assessment/DOM checks reject stale work after restart. Original PNG Blob remains the download source and the allowed data:image/png preview is still the exact same PNG bytes. No CSP, card generator, data, CSS/HTML, collection or privacy behavior changes.
- Exact UI commit `57749bdac15e2585ed43e77958398d9a6ae66896`, blob `d9501522253d45a3df4bfb2970d82e1667a51902`.

Independent Node mock checks:
- Existing `node qa/game-type-result-card-test.cjs`: 16/16 each for types, UI, portrait fallback, object URL creation and release.
- New `node qa/game-type-result-card-timeout-test.cjs`: 19/19. Tests actual fixture Blob byte identity, data PNG preview (strict img-src self/data compatible), original Blob download, simulated FileReader 5-second deadline, no-event recovery, retry, delayed and duplicate callbacks, onerror/onabort/invalid format/synchronous throw, all deadline clearing, stale restart, abort exception, old 4-second portrait timeout, two existing relative data queries only and zero collection writes. DOM/canvas encoder/FileReader/clock are mocked; PNG bytes are a valid tiny fixture rather than actual rendered result card. No browser requests or external traffic are made.
- Real browser, actual PNG canvas rendering and device download still need isolated QA. Existing ea457e5f independent Claude QA is not superseded by this test. Candidate-only, no deployment/approval/account changes.
