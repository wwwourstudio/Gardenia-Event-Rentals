type AxiomQuestion = { id: string; question: string };

export type AxiomPreflight =
  | { status: 'manual_review'; missing: null; questions: AxiomQuestion[]; nextQuestion: string }
  | { status: 'needs_input' | 'ready_for_validation'; missing: number; questions: AxiomQuestion[]; nextQuestion: string | null };

export function deriveAxiomPreflight(checks: readonly { id: string; state: string }[]): AxiomPreflight;
