import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deriveAxiomPreflight } from './quote-preflight-axiom.mjs';

const source = readFileSync(new URL('./brief-readiness.mjs', import.meta.url));
const gitBlob = createHash('sha1').update('blob ' + source.length + '\0').update(source).digest('hex');
assert.equal(gitBlob, '9f27f15cd3872df8f5d170782984e732a8f5cc9d', 'vendored Axiom source drifted. Requalify any upgrade.');

const ids = ['date', 'venue', 'stock', 'rates', 'inquiry'];
const states = ['pass', 'review', 'blocked'];
let combinations = 0;
for (let n = 0; n < 3 ** ids.length; n++) {
  const checks = ids.map((id, i) => ({ id, state: states[Math.floor(n / (3 ** i)) % 3] }));
  const missing = checks.filter(check => check.state !== 'pass').map(check => check.id);
  // Input order must not change the trusted question order.
  const result = deriveAxiomPreflight(checks.slice().reverse());
  assert.deepEqual(result.questions.map(question => question.id), missing);
  assert.equal(result.missing, missing.length);
  assert.equal(result.status, missing.length ? 'needs_input' : 'ready_for_validation');
  assert.equal(result.nextQuestion, result.questions[0]?.question ?? null);
  combinations++;
}
const passing = ids.map(id => ({ id, state: 'pass' }));
const malformed = [
  null,
  {},
  [],
  passing.slice(1),
  [...passing, passing[0]],
  [passing[0], passing[0], ...passing.slice(2)],
  [{ id: 'unrecognized', state: 'pass' }, ...passing.slice(1)],
  [{ id: 'date', state: 'ready' }, ...passing.slice(1)],
  [{ id: 'date', state: true }, ...passing.slice(1)],
  [null, ...passing.slice(1)],
];
for (const checks of malformed) {
  const result = deriveAxiomPreflight(checks);
  assert.equal(result.status, 'manual_review');
  assert.equal(result.missing, null);
  assert.deepEqual(result.questions, []);
  assert.equal(result.nextQuestion, 'Review the preflight checks.');
}
const sparse = deriveAxiomPreflight(passing.map(check => ['date', 'rates'].includes(check.id) ? { ...check, state: 'review' } : check));
assert.deepEqual(sparse.questions,[{ id: 'date', question: 'Can we confirm the event date?' }, { id: 'rates', question: 'Can the studio confirm the saved rental rates?' }]);
const settled = deriveAxiomPreflight(passing);
assert.equal(settled.nextQuestion, null);
assert.equal(settled.status, 'ready_for_validation');
console.log(`Axiom preflight: ${combinations} exhaustive status combinations, ${malformed.length} malformed controls, exact sparse questions and upstream Git blob verified.`);

// A disconnected, throwing or malformed Axiom evaluator cannot remove a
// locally validated unresolved question or throw the quote review table.
const review = passing.map(check => check.id === 'stock' ? { ...check, state: 'blocked' } : check);
const baseline = deriveAxiomPreflight(review);
for (const unavailable of [null, () => { throw new Error('offline'); }, () => null, () => ({ status: 'ready_for_validation', missing: 0, questions: [] }), () => ({ status: 'needs_input', missing: 1, questions: [{ id: 'stock', question: 'Unverified claim' }] })]) {
  assert.deepEqual(deriveAxiomPreflight(review, unavailable), baseline);
  assert.equal(deriveAxiomPreflight(passing, unavailable).nextQuestion, null);
}
console.log('Axiom optional fallback: 5 unavailable/malformed evaluators, 10 exact local results.');
