// Shared by the Phase 3 registration mock and the Phase 5 adapter.
export const feedbackRecords = new Map<
  number,
  { id: number; rating: number; comment: string; createdAt: string }
>();
