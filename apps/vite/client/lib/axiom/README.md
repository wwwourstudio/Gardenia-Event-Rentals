# Gardenia Axiom quote-readiness pilot

This draft implementation is read-only in the existing owner workspace. It consumes the five
pre-existing local preflight checks (date, venue, stock, rates, inquiry) and supplies one prioritized
next question in the existing Review cell. All-pass means only ready for independent studio
validation, not authorization to reserve, charge, deliver, quote a final rate, contact anyone,
or claim a live stock check. No customer records leave the browser. No model calls, new packages,
network fetches, training, autonomous tasks, or persistent learning are added.

The exact unmodified `brief-readiness.mjs` was copied from
[wwwourstudio/Axiom draft PR #2 at commit 613bdcc](https://github.com/wwwourstudio/Axiom/blob/613bdcc74fc4df0234aee693710f394db6fe4d1a/kits/axiom-core-v1/brief-readiness.mjs)
(Git blob `9f27f15cd3872df8f5d170782984e732a8f5cc9d`). No runtime pull from a moving branch. The test checks this blob hash.
Axiom's accompanying Lean theorem establishes an abstract accepted-flag property, not a proof of
Gardenia's JavaScript, real-world stock or consent. This integration reuses the deterministic brief
contract, not Axiom's research-trained teacher or Neo heads. Gardenia's native metadata JEPA and
existing validators remain unchanged.

Run from repository root:

```sh
node apps/vite/client/lib/axiom/quote-preflight-axiom.test.mjs
```

Malformed, incomplete, duplicate, or changed check schemas produce manual-review guidance without
a ready signal. Exploration in Atelier remains optional; nothing changes the customer's brief,
product ranking, saved quote, or current checkout path.


## Independence / withdrawal

The hosted advisory connection is never a prerequisite for the catalog, pricing, quote,
orders, or checkout. The current local preflight retains its trusted question list if the
optional evaluator is unavailable or malformed. A connection withdrawal (including another
tab or reconfiguration of the same URL) invalidates the reviewed request and previous advice;
requests are never retried automatically. Independent owner sign-in, data access, form,
inventory and checkout/payment verification requirements still apply. This does not establish
a live payment integration or authenticated customer handoff.
