// Challenge status constants
export const CHALLENGE_STATUS = {
  OPEN: "Open",
  ACCEPTED: "Accepted", 
  SUBMITTED: "Submitted",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  NEEDS_REWORK: "Needs Rework",
  WITHDRAWN: "Withdrawn",
  PENDING_APPROVAL: "Pending Approval",
  DRAFT: "Draft"
};

// Challenge acceptance status constants
export const ACCEPTANCE_STATUS = {
  ACCEPTED: "Accepted",
  SUBMITTED: "Submitted", 
  PENDING_REVIEW: "Pending Review",
  UNDER_REVIEW: "Under Review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  NEEDS_REWORK: "Needs Rework",
  WITHDRAWN: "Withdrawn"
};

// Submission status constants  
export const SUBMISSION_STATUS = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under Review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  NEEDS_REWORK: "Needs Rework"
};

// Review status constants
export const REVIEW_STATUS = {
  PENDING_REVIEW: "Pending Review",
  APPROVED: "Approved", 
  REJECTED: "Rejected",
  NEEDS_REWORK: "Needs Rework"
};

// User points record reason constants
export const POINTS_REASON = {
  APPROVAL: "approval",
  LATE_SUBMISSION: "late_submission",
  NO_SUBMISSION: "no_submission", 
  REJECTION: "rejection"
};

// Factory functions for creating objects with default values
export const createChallengeAcceptance = (data = {}) => ({
  id: '',
  username: '',
  challengeId: '',
  status: ACCEPTANCE_STATUS.ACCEPTED,
  committedDate: '',
  acceptedAt: '',
  ...data
});

export const createChallengeSubmission = (data = {}) => ({
  id: '',
  username: '',
  challengeId: '',
  submitted: false,
  submittedAt: '',
  fileUrl: '',
  fileName: '',
  fileSize: 0,
  shortDescription: '',
  technologies: '',
  sourceCodeUrl: '',
  hostedAppUrl: '',
  supportingDocs: [],
  videoFile: null,
  status: SUBMISSION_STATUS.SUBMITTED,
  retentionUntil: null,
  ...data
});

export const createSubmissionReview = (data = {}) => ({
  submissionId: '',
  challengeId: '',
  username: '',
  status: REVIEW_STATUS.PENDING_REVIEW,
  reviewedBy: null,
  reviewedAt: null,
  reviewComment: null,
  pointsAwarded: null,
  submissionDate: '',
  commitmentDate: null,
  isOnTime: true,
  ...data
});

export const createChallenge = (data = {}) => ({
  id: '',
  title: '',
  description: '',
  fullDescription: '',
  expectedOutcome: '',
  tags: [],
  status: CHALLENGE_STATUS.OPEN,
  points: 0,
  penaltyPoints: 0,
  deadline: '',
  attachments: [],
  createdBy: '',
  createdAt: null,
  lastUpdated: null,
  acceptedBy: null,
  committedDate: null,
  submittedAt: null,
  reviewedAt: null,
  reviewedBy: null,
  reviewComment: null,
  withdrawnAt: null,
  withdrawnBy: null,
  awardedPoints: null,
  submissionDetails: null,
  ...data
});

export const createUser = (data = {}) => ({
  id: '',
  name: '',
  email: '',
  department: '',
  totalPoints: 0,
  badges: [],
  avatar: null,
  ...data
});

export const createSubmission = (data = {}) => ({
  id: '',
  challengeId: '',
  userId: '',
  description: '',
  techStack: [],
  sourceCodeUrl: '',
  hostedAppUrl: '',
  documents: [],
  submittedAt: '',
  status: 'Pending',
  feedback: null,
  awardedPoints: null,
  ...data
});

export const createUserPointsRecord = (data = {}) => ({
  id: '',
  userId: '',
  challengeId: '',
  points: 0,
  reason: POINTS_REASON.APPROVAL,
  awardedAt: '',
  description: '',
  ...data
});

export const createBadge = (data = {}) => ({
  id: '',
  name: '',
  description: '',
  icon: '',
  points: 0,
  ...data
});

export const createAuditLogEntry = (data = {}) => ({
  id: '',
  challengeId: '',
  action: 'approve',
  performedBy: '',
  timestamp: '',
  optionalComments: null,
  awardedPoints: null,
  submissionId: null,
  targetUsername: null,
  ...data
});
