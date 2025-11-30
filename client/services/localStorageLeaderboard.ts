/**
 * localStorage-based Leaderboard Service
 * Temporary solution until SQL backend is ready
 */

export interface SubmissionEntry {
  status: "Approved" | "Rework" | "Denied" | "Pending";
  submittedDate: string; // YYYY-MM-DD format
  committedDate: string; // YYYY-MM-DD format
  reworkPenalty?: number;
  challengeTitle?: string;
  challengeId: string;
}

export interface LeaderboardUser {
  userId: string;
  name: string;
  totalPoints: number;
  challengesCompleted: number; // Only "Approved" challenges
  rank: number;
  submissions: SubmissionEntry[];
}

export interface LeaderboardStats {
  totalUsers: number;
  totalSubmissions: number;
  totalPoints: number;
}

class LocalStorageLeaderboardService {
  private readonly SUBMISSION_PREFIX = 'submission_';

  /**
   * Store a submission entry in localStorage
   */
  storeSubmission(userId: string, challengeId: string, entry: Omit<SubmissionEntry, 'challengeId'>): void {
    const key = `${this.SUBMISSION_PREFIX}${userId}_${challengeId}`;
    const submissionData: SubmissionEntry = {
      ...entry,
      challengeId
    };
    
    try {
      localStorage.setItem(key, JSON.stringify(submissionData));
      console.log(`✅ Stored submission: ${key}`, submissionData);
      
      // Trigger leaderboard refresh event
      window.dispatchEvent(new CustomEvent('leaderboard:dataChanged', {
        detail: { userId, challengeId, action: 'update' }
      }));
    } catch (error) {
      console.error(`❌ Failed to store submission ${key}:`, error);
    }
  }

  /**
   * Get all submission entries from localStorage
   */
  getAllSubmissions(): Map<string, SubmissionEntry[]> {
    const submissions = new Map<string, SubmissionEntry[]>();
    
    try {
      // Iterate through all localStorage keys
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        
        if (key && key.startsWith(this.SUBMISSION_PREFIX)) {
          try {
            const data = localStorage.getItem(key);
            if (data) {
              const submission: SubmissionEntry = JSON.parse(data);
              
              // Extract userId from key format: submission_userId_challengeId
              const keyParts = key.replace(this.SUBMISSION_PREFIX, '').split('_');
              const userId = keyParts[0];
              
              if (!submissions.has(userId)) {
                submissions.set(userId, []);
              }
              
              submissions.get(userId)!.push(submission);
            }
          } catch (parseError) {
            console.warn(`⚠️ Failed to parse submission data for key ${key}:`, parseError);
          }
        }
      }
      
      console.log(`📊 Found submissions for ${submissions.size} users`);
      return submissions;
    } catch (error) {
      console.error('❌ Failed to load submissions from localStorage:', error);
      return new Map();
    }
  }

  /**
   * Calculate points for a single submission based on scoring rules
   */
  calculateSubmissionPoints(submission: SubmissionEntry): number {
    const basePoints = 500;
    
    switch (submission.status) {
      case 'Approved':
        const submittedDate = new Date(submission.submittedDate);
        const committedDate = new Date(submission.committedDate);
        const isOnTime = submittedDate <= committedDate;
        
        return isOnTime ? basePoints : (basePoints - 50); // 450 pts for late
        
      case 'Rework':
        const penalty = submission.reworkPenalty || 100; // Default 100 penalty
        return Math.max(0, basePoints - penalty);
        
      case 'Denied':
        return 0;
        
      case 'Pending':
      default:
        return 0; // Pending submissions don't count
    }
  }

  /**
   * Generate leaderboard data from localStorage submissions
   */
  generateLeaderboard(): LeaderboardUser[] {
    const allSubmissions = this.getAllSubmissions();
    const leaderboardUsers: LeaderboardUser[] = [];

    allSubmissions.forEach((submissions, userId) => {
      let totalPoints = 0;
      let challengesCompleted = 0;

      submissions.forEach(submission => {
        const points = this.calculateSubmissionPoints(submission);
        totalPoints += points;
        
        // Only count "Approved" challenges as completed
        if (submission.status === 'Approved') {
          challengesCompleted++;
        }
      });

      // Only include users with at least one submission
      if (submissions.length > 0) {
        leaderboardUsers.push({
          userId,
          name: this.getUserDisplayName(userId),
          totalPoints,
          challengesCompleted,
          rank: 0, // Will be set after sorting
          submissions
        });
      }
    });

    // Sort by total points (descending)
    leaderboardUsers.sort((a, b) => b.totalPoints - a.totalPoints);

    // Assign ranks
    leaderboardUsers.forEach((user, index) => {
      user.rank = index + 1;
    });

    console.log(`🏆 Generated leaderboard with ${leaderboardUsers.length} users`);
    return leaderboardUsers;
  }

  /**
   * Get display name for userId (hardcoded mapping for now)
   */
  private getUserDisplayName(userId: string): string {
    const userMapping: Record<string, string> = {
      'employee01': 'John Doe',
      'employee02': 'Lisa Thompson', 
      'employee03': 'Mike Chen',
      'manager01': 'Sarah Wilson',
      // Fallback patterns
      'employee1': 'John Doe',
      'employee2': 'Lisa Thompson',
      'employee3': 'Mike Chen',
      'manager1': 'Sarah Wilson'
    };

    return userMapping[userId] || userId.charAt(0).toUpperCase() + userId.slice(1);
  }

  /**
   * Get leaderboard statistics
   */
  getLeaderboardStats(): LeaderboardStats {
    const allSubmissions = this.getAllSubmissions();
    let totalSubmissions = 0;
    let totalPoints = 0;

    allSubmissions.forEach(submissions => {
      submissions.forEach(submission => {
        totalSubmissions++;
        totalPoints += this.calculateSubmissionPoints(submission);
      });
    });

    return {
      totalUsers: allSubmissions.size,
      totalSubmissions,
      totalPoints
    };
  }

  /**
   * Import existing submission data from current contexts (migration helper)
   */
  importFromContexts(): { imported: number; errors: number } {
    let imported = 0;
    let errors = 0;

    try {
      // Get data from existing localStorage stores
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

      console.log('🔄 Importing from contexts:', {
        acceptances: acceptances.length,
        submissions: submissions.length, 
        reviews: reviews.length
      });

      // Process each acceptance
      acceptances.forEach((acceptance: any) => {
        try {
          // Find corresponding submission and review
          const submission = submissions.find((sub: any) => 
            sub.challengeId === acceptance.challengeId && sub.username === acceptance.username
          );
          
          const review = reviews.find((rev: any) => 
            rev.challengeId === acceptance.challengeId && rev.username === acceptance.username
          );

          if (submission && review) {
            // Determine status
            let status: SubmissionEntry['status'] = 'Pending';
            let reworkPenalty: number | undefined;

            switch (review.status) {
              case 'Approved':
                status = 'Approved';
                break;
              case 'Needs Rework':
                status = 'Rework';
                // Calculate penalty from points awarded
                if (review.pointsAwarded !== undefined && review.pointsAwarded < 500) {
                  reworkPenalty = 500 - review.pointsAwarded;
                }
                break;
              case 'Rejected':
                status = 'Denied';
                break;
            }

            // Format dates
            const submittedDate = new Date(submission.submittedAt).toISOString().split('T')[0];
            const committedDate = new Date(acceptance.committedDate).toISOString().split('T')[0];

            // Store in new format
            this.storeSubmission(acceptance.username, acceptance.challengeId, {
              status,
              submittedDate,
              committedDate,
              reworkPenalty,
              challengeTitle: `Challenge ${acceptance.challengeId}`
            });

            imported++;
          }
        } catch (error) {
          console.error('Error importing submission:', error);
          errors++;
        }
      });

      console.log(`✅ Import completed: ${imported} imported, ${errors} errors`);
      return { imported, errors };
    } catch (error) {
      console.error('❌ Import failed:', error);
      return { imported: 0, errors: 1 };
    }
  }

  /**
   * Clear all submission data (for testing)
   */
  clearAllSubmissions(): number {
    let cleared = 0;
    
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.SUBMISSION_PREFIX)) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach(key => {
      localStorage.removeItem(key);
      cleared++;
    });

    console.log(`🧹 Cleared ${cleared} submission entries`);
    
    // Trigger refresh
    window.dispatchEvent(new CustomEvent('leaderboard:dataChanged', {
      detail: { action: 'clear' }
    }));

    return cleared;
  }

  /**
   * Rebuild leaderboard (force refresh)
   */
  rebuildLeaderboard(): LeaderboardUser[] {
    console.log('🔄 Rebuilding leaderboard...');
    const leaderboard = this.generateLeaderboard();
    
    // Trigger refresh event
    window.dispatchEvent(new CustomEvent('leaderboard:rebuilt', {
      detail: { userCount: leaderboard.length }
    }));

    return leaderboard;
  }
}

// Create singleton instance
export const localStorageLeaderboard = new LocalStorageLeaderboardService();

// Make available globally for debugging
(window as any).localStorageLeaderboard = localStorageLeaderboard;

console.log('🏆 localStorage Leaderboard Service loaded. Use localStorageLeaderboard in console for debugging.');
