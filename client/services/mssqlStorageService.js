// Challenge Hub - MSSQL Storage Service
// This provides cross-device synchronization through database persistence

class MSSQLStorageService {
  constructor() {
    this.baseUrl = '/api/mssql';
    this.isInitialized = false;
  }

  async initialize() {
    try {
      const response = await fetch(`${this.baseUrl}/test`);
      if (response.ok) {
        const data = await response.json();
        this.isInitialized = true;
        console.log('✅ MSSQL Sequelize Storage Service initialized successfully:', data);
        return true;
      } else {
        console.log('⚠️ MSSQL Sequelize not available, falling back to localStorage');
        return false;
      }
    } catch (error) {
      console.log('⚠️ MSSQL Sequelize connection failed, using localStorage:', error);
      return false;
    }
  }

  isAvailable() {
    return this.isInitialized;
  }

  // User operations
  async getUser(username) {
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

  async addUserPoints(username, points, reason) {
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
  async acceptChallenge(username, challengeId, committedDate) {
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

  async getUserAcceptances(username) {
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

  async getAllAcceptances() {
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

  async updateAcceptanceStatus(username, challengeId, status) {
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
  async submitSolution(username, challengeId, submissionData) {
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

  async getAllSubmissions() {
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
  async addReview(reviewData) {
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

  async getAllReviews() {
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
  async resetAllData() {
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

  // Migration from localStorage to MSSQL
  async migrateFromLocalStorage() {
    if (!this.isInitialized) {
      console.log('⚠️ MSSQL not available for migration');
      return false;
    }

    try {
      console.log('🔄 Starting migration from localStorage to MSSQL...');

      // Migrate acceptances
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      for (const acceptance of acceptances) {
        await this.acceptChallenge(acceptance.username, acceptance.challengeId, acceptance.committedDate);
      }
      console.log(`✅ Migrated ${acceptances.length} acceptances to MSSQL`);

      // Migrate submissions
      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      for (const submission of submissions) {
        await this.submitSolution(submission.username, submission.challengeId, {
          description: submission.shortDescription || submission.description || '',
          technologies: submission.technologies || '',
          sourceCodeUrl: submission.sourceCodeUrl || '',
          hostedAppUrl: submission.hostedAppUrl || ''
        });
      }
      console.log(`✅ Migrated ${submissions.length} submissions to MSSQL`);

      // Migrate reviews
      const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
      for (const review of reviews) {
        await this.addReview({
          submissionId: review.submissionId,
          status: review.status,
          reviewComment: review.reviewComment || '',
          pointsAwarded: review.pointsAwarded || 0,
          reviewedBy: review.reviewedBy || ''
        });
      }
      console.log(`✅ Migrated ${reviews.length} reviews to MSSQL`);

      console.log('✅ Migration from localStorage to MSSQL completed successfully');
      return true;
    } catch (error) {
      console.error('❌ Migration from localStorage to MSSQL failed:', error);
      return false;
    }
  }

  // Utility methods for backward compatibility
  convertToLocalFormat(mssqlData) {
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
  window.mssqlStorageService = mssqlStorageService;
}
