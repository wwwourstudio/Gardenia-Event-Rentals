# Synthetic local product image stage

Run `node --test apps/vite/client/lib/product-image-stage.test.mjs`. No real customer photos, image provider, model, SDK, network, upload, disk persistence, automatic shared learning or UI access involved.

The executable reference accepts bounded decoded RGBA fixture pixels (not a file decoder), an explicit binary product mask and synthetic owner/session context. It copies the source and mask, computes source and mask SHA-256, and blocks derived images altogether when the mask is missing, malformed, all foreground/background or has no visible foreground. It does not claim to segment or recognize products or verify geometry.

Stages:
- Preserve exact original pixel bytes for rollback; receipt hashes include dimensions.
- Treat the supplied mask as a caller-provided proposal, not automatic segmentation. Require owner review in a real product workflow.
- Apply only bounded neutral/lift/dim pixel gain and white background composition. No new surface, unseen part, angle or geometry, product embellishment, or altered dimensions other than optional uniform nearest-neighbor 2× enlargement of existing pixels.
- Do not perform perspective correction or claim super-resolution detail; those require separately qualified methods and source evidence. No generative model is used.
- Present two different bounded local treatments at once. Up to six treatments, three pairs. Prior owner-local approved/rejected treatment IDs can rank options; no raw images, cross-owner history or automatic platform training.
- Compute exact receipt and output SHA-256 for each candidate, require explicit matching selection confirmation. Keep original and selected/rejected treatment feedback compact; rollback restores original and marks the selected treatment rolled back. Every output is explicitly not published.

The fixture executes real pixel composition and byte-level assertions on synthetic 2×2 RGBA and masks, including transparent/white geometry, resize without new details, bounded pair generation, approval, rollback, scope switch, mutation safety and owner-local feedback. The module refuses non-synthetic owner contexts and is deliberately not imported by Gardenia UI.

Before production integration, qualify actual image decoder/sanitizer, real owner-scoped mask acquisition and review, accurate edge treatment and color management, supported perspective correction only when product geometry is established, browser/mobile compute budgets, independently verified owner sessions and persistent local preferences. Product save must separately bind approved byte/receipt data to the #38 private storage transaction adapter, with actual Firebase Auth/Storage/metadata qualification. A generative image capability or learned JEPA selector is separate and not demonstrated here; deterministic local treatment must never be labeled image generation by a trained model.
