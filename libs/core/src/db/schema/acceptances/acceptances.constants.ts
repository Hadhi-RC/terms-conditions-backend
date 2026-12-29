export const ACCEPTANCE_DECISIONS = ['ACCEPTED', 'ACKNOWLEDGED', 'DECLINED'] as const;

export type AcceptanceDecision = (typeof ACCEPTANCE_DECISIONS)[number];
