// Gardenia-specific adapter. The shared Axiom contract is vendored byte-for-byte from
// wwwourstudio/Axiom@613bdcc74fc4df0234aee693710f394db6fe4d1a (draft PR #2).
// Only pre-existing application-validated statuses enter this advisory path.
import { evaluateBrief } from './brief-readiness.mjs';

const required = Object.freeze([
  Object.freeze({ id: 'date', question: 'Can we confirm the event date?' }),
  Object.freeze({ id: 'venue', question: 'Can we confirm the venue?' }),
  Object.freeze({ id: 'stock', question: 'Which pieces and quantities need review?' }),
  Object.freeze({ id: 'rates', question: 'Can the studio confirm the saved rental rates?' }),
  Object.freeze({ id: 'inquiry', question: 'Can the studio confirm the inquiry-only pieces?' }),
]);
const allowedIds = new Set(required.map(field => field.id));
const allowedStates = new Set(['pass', 'review', 'blocked']);

// Malformed or changed preflight contracts must not cause a reassuring "ready" signal.
const manualReview = () => ({
  status: 'manual_review', missing: null, questions: [],
  nextQuestion: 'Review the preflight checks.',
});

export function deriveAxiomPreflight(checks) {
  if (!Array.isArray(checks) || checks.length !== required.length) return manualReview();
  const accepted = Object.create(null);
  for (const check of checks) {
    if (!check || typeof check !== 'object' || !allowedIds.has(check.id) ||
      !allowedStates.has(check.state) || Object.hasOwn(accepted, check.id)) return manualReview();
    accepted[check.id] = check.state === 'pass';
  }
  // A passed local check is not a business approval, reservation, or proof of live availability.
  const result = evaluateBrief(required, accepted);
  return { ...result, nextQuestion: result.questions[0]?.question ?? null };
}
