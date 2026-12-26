# Owner preview SDK identity

This isolated change corrects owner Firebase SDK reuse when a test configuration is edited. It compares all four public web identity fields, uses different custom app names for different configurations, checks the full identity again on any SDK name reuse, and preserves a provisioned named Firestore database when correcting web credentials for the same project. Other projects use their own default database. The selected owner session is bound to its exact Auth instance; late callbacks from a discarded subscription are ignored.

This is not a release qualification or permission check. No project or accounts are provisioned, no client data is migrated, and no provider access is changed. Keep the separate release guard proposed in PR #5 intact: owner persistence, global local records, and pending outbox still need deployment-and-owner scoping/recovery before release. A different app may require signing in again; no token transfer is attempted.

Test pure identity behavior with Node 22:

```
node --experimental-strip-types --test scripts/test-studio-connection-identity.mjs
```

A real owner/customer Firebase auth and Firestore emulator acceptance test is still required, including named database availability and account-switch behavior.
