# Existing local JEPA recommendation activation

The existing Compass may open from the homepage and other public pages, but its mandatory local checkpoint verification used to be restricted to the dedicated inspiration and intelligence routes. A direct Compass visit could silently be styling-rule-only even with a previously enabled checkpoint.

The existing Compass open state now requests a check of a usable, enabled checkpoint, without starting automatic training on an ordinary public page. Closing it restores idle behavior. A missing, disabled, stale, conflicted or unverified checkpoint stays on the existing rule-based recommendations. The dedicated inspiration, tools and owner intelligence pages preserve their automatic-training scope, including their existing public-only corpus policy. No new UI, no network provider, no changes to visitor data sharing, quotes, availability, payment or booking authority.

The tests cover route/overlay policy and execute the real existing worker handler against synthetic event metadata. All three out-of-training query rankings were correct for the learned scorer, simple token baseline and combined ranking. The held-out masked-token prediction error was approximately 0.06318 versus its mean baseline 0.04852 (worse); embedding spread 0.27891. These tiny synthetic results demonstrate behavior, not superiority or live recommendation quality. Continue to use bounded experimental ordering only; collect a larger independently labeled recommendation set before making performance claims.

```
node --experimental-strip-types --test scripts/test-browser-jepa-scope.mjs
node scripts/test-browser-jepa-heldout.mjs
```

The Node harness tests the actual worker command handler, not browser Web Worker transport or the React overlay mount. A browser regression over open, close, navigation, disabled checkpoint and unavailable Worker remains required before release.
