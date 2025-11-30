// Challenge Hub - MSSQL Storage Service
// This provides cross-device synchronization through database persistence

import type { ChallengeAcceptance, ChallengeSubmission, SubmissionReview } from '@shared/types';

interface MSSQLUser {
  id: string;
  username: string;
  email: string;
  display_name: string;
  role: 'Employee' | 'Management' | 'Admin';
  department: string;
  total_points: number;
}

interface MSSQLAcceptance {
  id: string;
  user_id: string;
  username: string;
  challenge_id: string;
  status: 'Accepted' | 'Submitted' | 'Pending Review' | 'Under Review' | 'Approved' | 'Rejected' | 'Needs Rework' | 'Withdrawn';
  committed_date: string;
  accepted_at: string;
  updated_at: string;
}

interface MSSQLSubmission {
  id: string;
  user_id: string;
  username: string;
  challenge_id: string;
  acceptance_id: string;
  description: string;
  technologies: string;
  source_code_url: string;
  hosted_app_url: string;
  submitted_at: string;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Rejected' | 'Needs Rework';
}

interface MSSQLReview {
  id: string;
  submission_id: string;
  status: 'Pending Review' | 'Approved' | 'Rejected' | 'Needs Rework';
  review_comment: string;
  points_awarded: number;
  reviewed_by: string;
  reviewed_at: string;
}

class MSSQLStorageService {
  private baseUrl: string;
  private isInitialized: boolean = false;

  constructor() {
    this.baseUrl = '/api/mssql';
  }

  async initialize(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/test`);
      if (response.ok) {
        this.isInitialized = true;
        console.log('✅ MSSQL Storage Service initialized successfully');
        return true;
      } else {
        console.log('⚠️ MSSQL not available, falling back to localStorage');
        return false;
      }
    } catch (error) {
      console.log('⚠️ MSSQL connection failed, using localStorage:', error);
      return false;
    }
  }

  isAvailable(): boolean {
    return this.isInitialized;
  }

  // User operations
  async getUser(username: string): Promise<MSSQLUser | null> {
    if (!this.isInitialized) return null;
    
    try {
      const response = await fetch(`${this.baseUrl}/users/${username}`);
      if (response.ok) {
        return await response.json();
      }
      return null;
    } catch (error) {
      console.error('Error fetching user from MSSQL:', error);
      return null;
    }
  }

  async addUserPoints(username: string, points: number, reason: string): Promise<boolean> {
    if (!this.isInitialized) return false;
    
    try {
      const response = await fetch(`${this.baseUrl}/users/${username}/add-points`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ points, reason })
      });
      return response.ok;
    } catch (error) {
      console.error('Error adding points in MSSQL:', error);
      return false;
    }
  }

  // Challenge acceptance operations
  async acceptChallenge(username: string, challengeId: string, committedDate: string): Promise<MSSQLAcceptance | null> {
    if (!this.isInitialized) return null;
    
    try {
      const response = await fetch(`${this.baseUrl}/accept-challenge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, challengeId, committedDate })
      });
      
      if (response.ok) {
        return await response.json();
      }
      return null;
    } catch (error) {
      console.error('Error accepting challenge in MSSQL:', error);
      return null;
    }
  }

  async getUserAcceptances(username: string): Promise<MSSQLAcceptance[]> {
    if (!this.isInitialized) return [];
    
    try {
      const response = await fetch(`${this.baseUrl}/acceptances/${username}`);
      if (response.ok) {
        return await response.json();
      }
      return [];
    } catch (error) {
      console.error('Error fetching acceptances from MSSQL:', error);
      return [];
    }
  }

  async getAllAcceptances(): Promise<MSSQLAcceptance[]> {
    if (!this.isInitialized) return [];
    
    try {
      const response = await fetch(`${this.baseUrl}/acceptances`);
      if (response.ok) {
        return await response.json();
      }
      return [];
    } catch (error) {
      console.error('Error fetching all acceptances from MSSQL:', error);
      return [];
    }
  }

  async updateAcceptanceStatus(username: string, challengeId: string, status: string): Promise<boolean> {
    if (!this.isInitialized) return false;
    
    try {
      const response = await fetch(`${this.baseUrl}/acceptances/${username}/${challengeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      return response.ok;
    } catch (error) {
      console.error('Error updating acceptance status in MSSQL:', error);
      return false;
    }
  }

  // Submission operations
  async submitSolution(username: string, challengeId: string, submissionData: {
    description: string;
    technologies: string;
    sourceCodeUrl: string;
    hostedAppUrl: string;
  }): Promise<MSSQLSubmission | null> {
    if (!this.isInitialized) return null;
    
    try {
      const response = await fetch(`${this.baseUrl}/submit-solution`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          challengeId,
          ...submissionData
        })
      });
      
      if (response.ok) {
        return await response.json();
      }
      return null;
    } catch (error) {
      console.error('Error submitting solution to MSSQL:', error);
      return null;
    }
  }

  async getAllSubmissions(): Promise<MSSQLSubmission[]> {
    if (!this.isInitialized) return [];
    
    try {
      const response = await fetch(`${this.baseUrl}/submissions`);
      if (response.ok) {
        return await response.json();
      }
      return [];
    } catch (error) {
      console.error('Error fetching submissions from MSSQL:', error);
      return [];
    }
  }

  // Review operations
  async addReview(reviewData: {
    submissionId: string;
    status: string;
    reviewComment: string;
    pointsAwarded: number;
    reviewedBy: string;
  }): Promise<MSSQLReview | null> {
    if (!this.isInitialized) return null;
    
    try {
      const response = await fetch(`${this.baseUrl}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewData)
      });
      
      if (response.ok) {
        return await response.json();
      }
      return null;
    } catch (error) {
      console.error('Error adding review to MSSQL:', error);
      return null;
    }
  }

  async getAllReviews(): Promise<MSSQLReview[]> {
    if (!this.isInitialized) return [];
    
    try {
      const response = await fetch(`${this.baseUrl}/reviews`);
      if (response.ok) {
        return await response.json();
      }
      return [];
    } catch (error) {
      console.error('Error fetching reviews from MSSQL:', error);
      return [];
    }
  }

  // Data management
  async resetAllData(): Promise<boolean> {
    if (!this.isInitialized) return false;
    
    try {
      const response = await fetch(`${this.baseUrl}/reset-all`, {
        method: 'DELETE'
      });
      return response.ok;
    } catch (error) {
      console.error('Error resetting MSSQL data:', error);
      return false;
    }
  }

  // Utility methods for backward compatibility
  convertToLocalFormat(mssqlData: any[]): any[] {
    return mssqlData.map(item => ({
      ...item,
      challengeId: item.challenge_id,
      userId: item.user_id,
      submissionId: item.submission_id,
      acceptedAt: item.accepted_at,
      submittedAt: item.submitted_at,
      reviewedAt: item.reviewed_at
    }));
  }
}

// Create and export singleton instance
const mssqlStorageService = new MSSQLStorageService();
export { mssqlStorageService, MSSQLStorageService };
export default mssqlStorageService;

// Make available globally for debugging
if (typeof window !== 'undefined') {
  (window as any).mssqlStorageService = mssqlStorageService;
}
