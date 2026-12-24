export const OPPORTUNITY_TYPES = ["scholarship", "graduate"] as const;
export type OpportunityType = (typeof OPPORTUNITY_TYPES)[number];

export const TYPE_LABELS: Record<OpportunityType, string> = {
  scholarship: "Scholarship",
  graduate: "Graduate role",
};

export const APPLICATION_STATUSES = [
  "saved",
  "drafting",
  "submitted",
  "interview",
  "accepted",
  "rejected",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  saved: "Saved",
  drafting: "Drafting",
  submitted: "Submitted",
  interview: "Interview",
  accepted: "Accepted",
  rejected: "Rejected",
};
