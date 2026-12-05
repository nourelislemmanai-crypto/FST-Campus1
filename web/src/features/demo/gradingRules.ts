/**
 * Example demo grading rules for the frontend prototype.
 *
 * These weights and thresholds are EXAMPLES ONLY — they are NOT official
 * FST Sidi Bouzid rules. No official coefficients or validation
 * thresholds have been provided, and none are invented here.
 *
 * The values are configurable in one place so the real rules can be
 * dropped in later without touching the results pages: change
 * DEMO_GRADING_RULES (or load rules from the backend) and every average
 * and status badge follows.
 */

export interface DemoGradingRules {
  /** Weight of the continuous assessment (contrôle continu). */
  ccWeight: number
  /** Weight of the final exam. */
  examWeight: number
  /** Average at or above which a subject counts as validated. */
  validatedThreshold: number
  /** Average at or above which a subject counts as compensated. */
  compensatedThreshold: number
}

export const DEMO_GRADING_RULES: DemoGradingRules = {
  ccWeight: 0.4,
  examWeight: 0.6,
  validatedThreshold: 10,
  compensatedThreshold: 9,
}

export function weightedAverage(
  cc: number,
  exam: number,
  rules: DemoGradingRules = DEMO_GRADING_RULES,
): number {
  return Math.round((cc * rules.ccWeight + exam * rules.examWeight) * 100) / 100
}

export type GradeStatus = 'validated' | 'compensated' | 'failed'

export function gradeStatus(
  average: number,
  rules: DemoGradingRules = DEMO_GRADING_RULES,
): GradeStatus {
  if (average >= rules.validatedThreshold) return 'validated'
  if (average >= rules.compensatedThreshold) return 'compensated'
  return 'failed'
}
