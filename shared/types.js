// Challenge Hub - Type Definitions (JavaScript)
// Note: These are now comment-based type documentation since we're using JavaScript

// Challenge Status Values
export const CHALLENGE_STATUS = {
  OPEN: "OPEN",
  CLOSED: "CLOSED",
  DRAFT: "DRAFT"
};

// Challenge Acceptance Status Values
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

// User Role Values
export const USER_ROLES = {
  EMPLOYEE: "Employee",
  MANAGEMENT: "Management", 
  ADMIN: "Admin"
};

// Submission Status Values
export const SUBMISSION_STATUS = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under Review", 
  APPROVED: "Approved",
  REJECTED: "Rejected",
  NEEDS_REWORK: "Needs Rework"
};

// Review Status Values
export const REVIEW_STATUS = {
  PENDING: "Pending Review",
  APPROVED: "Approved",
  REJECTED: "Rejected", 
  NEEDS_REWORK: "Needs Rework"
};

// Challenge Structure (comment-based documentation)
/* 
Challenge = {
  id: string,
  title: string,
  description: string,
  fullDescription?: string,
  expectedOutcome?: string,
  tags: string[],
  status: "OPEN" | "CLOSED" | "DRAFT",
  points: number,
  penaltyPoints?: number,
  deadline: string,
  createdBy: string,
  createdAt: string,
  lastUpdated: string
}
*/

/*
ChallengeAcceptance = {
  id?: string,
  username: string,
  challengeId: string,
  status: "Accepted" | "Submitted" | "Pending Review" | "Under Review" | "Approved" | "Rejected" | "Needs Rework" | "Withdrawn",
  committedDate: string,
  acceptedAt: string
}
*/

/*
ChallengeSubmission = {
  id?: string,
  username: string,
  challengeId: string,
  submitted: boolean,
  submittedAt?: string,
  fileUrl?: string,
  fileName?: string,
  fileSize?: number,
  shortDescription?: string,
  technologies?: string,
  sourceCodeUrl?: string,
  hostedAppUrl?: string,
  status?: "Submitted" | "Under Review" | "Approved" | "Rejected" | "Needs Rework"
}
*/

/*
SubmissionReview = {
  submissionId: string,
  challengeId: string, 
  username: string,
  status: "Pending Review" | "Approved" | "Rejected" | "Needs Rework",
  reviewedBy?: string,
  reviewedAt?: string,
  reviewComment?: string,
  pointsAwarded?: number,
  submissionDate: string,
  commitmentDate?: string,
  isOnTime?: boolean
}
*/

/*
User = {
  username: string,
  email: string,
  displayName: string,
  role: "Employee" | "Management" | "Admin",
  department: string
}
*/

// Utility functions for type checking
export const isValidChallengeStatus = (status) => {
  return Object.values(CHALLENGE_STATUS).includes(status);
};

export const isValidAcceptanceStatus = (status) => {
  return Object.values(ACCEPTANCE_STATUS).includes(status);
};

export const isValidUserRole = (role) => {
  return Object.values(USER_ROLES).includes(role);
};

export const isValidSubmissionStatus = (status) => {
  return Object.values(SUBMISSION_STATUS).includes(status);
};

// Helper functions for creating objects with default values
export const createChallenge = (data) => {
  return {
    id: data.id || '',
    title: data.title || '',
    description: data.description || '',
    fullDescription: data.fullDescription || '',
    expectedOutcome: data.expectedOutcome || '',
    tags: data.tags || [],
    status: data.status || CHALLENGE_STATUS.DRAFT,
    points: data.points || 0,
    penaltyPoints: data.penaltyPoints || 0,
    deadline: data.deadline || '',
    createdBy: data.createdBy || '',
    createdAt: data.createdAt || new Date().toISOString(),
    lastUpdated: data.lastUpdated || new Date().toISOString()
  };
};

export const createUser = (data) => {
  return {
    username: data.username || '',
    email: data.email || '',
    displayName: data.displayName || '',
    role: data.role || USER_ROLES.EMPLOYEE,
    department: data.department || ''
  };
};

export const createAcceptance = (data) => {
  return {
    id: data.id || '',
    username: data.username || '',
    challengeId: data.challengeId || '',
    status: data.status || ACCEPTANCE_STATUS.ACCEPTED,
    committedDate: data.committedDate || '',
    acceptedAt: data.acceptedAt || new Date().toISOString()
  };
};

export const createSubmission = (data) => {
  return {
    id: data.id || '',
    username: data.username || '',
    challengeId: data.challengeId || '',
    submitted: data.submitted || false,
    submittedAt: data.submittedAt || '',
    fileUrl: data.fileUrl || '',
    fileName: data.fileName || '',
    fileSize: data.fileSize || 0,
    shortDescription: data.shortDescription || '',
    technologies: data.technologies || '',
    sourceCodeUrl: data.sourceCodeUrl || '',
    hostedAppUrl: data.hostedAppUrl || '',
    status: data.status || SUBMISSION_STATUS.SUBMITTED
  };
};

export const createReview = (data) => {
  return {
    submissionId: data.submissionId || '',
    challengeId: data.challengeId || '',
    username: data.username || '',
    status: data.status || REVIEW_STATUS.PENDING,
    reviewedBy: data.reviewedBy || '',
    reviewedAt: data.reviewedAt || '',
    reviewComment: data.reviewComment || '',
    pointsAwarded: data.pointsAwarded || 0,
    submissionDate: data.submissionDate || '',
    commitmentDate: data.commitmentDate || '',
    isOnTime: data.isOnTime || false
  };
};
