interface ScoringConfig {
  challengeBasePoints: number;
  missedDeadlinePenalty: number;
}

export interface SubmissionScore {
  challengeId: string;
  username: string;
  basePoints: number;
  penalties: number;
  finalPoints: number;
  status: 'Approved' | 'Rejected' | 'Pending' | 'Rework' | 'Not Submitted';
  isLate: boolean;
  submissionDate?: string;
  committedDate?: string;
}

class ScoringService {
  private readonly DEFAULT_CONFIG: ScoringConfig = {
    challengeBasePoints: 500,
    missedDeadlinePenalty: 50
  };

  /**
   * Get current scoring configuration
   */
  getScoringConfig(): ScoringConfig {
    try {
      const storedConfig = localStorage.getItem('challengeHub_scoring_config');
      if (storedConfig) {
        return JSON.parse(storedConfig);
      }
    } catch (error) {
      console.error('Error loading scoring config:', error);
    }
    return this.DEFAULT_CONFIG;
  }

  /**
   * Save scoring configuration
   */
  saveScoringConfig(config: ScoringConfig): boolean {
    try {
      localStorage.setItem('challengeHub_scoring_config', JSON.stringify(config));
      return true;
    } catch (error) {
      console.error('Error saving scoring config:', error);
      return false;
    }
  }

  /**
   * Calculate points for a submission based on status and timing
   */
  calculateSubmissionPoints(
    status: string,
    submissionDate?: string,
    committedDate?: string,
    challengeId?: string
  ): SubmissionScore {
    const config = this.getScoringConfig();
    let basePoints = config.challengeBasePoints;
    let penalties = 0;
    let finalPoints = 0;
    let isLate = false;

    // Check if submission is late
    if (submissionDate && committedDate) {
      const submissionDateTime = new Date(submissionDate);
      const committedDateTime = new Date(committedDate);
      isLate = submissionDateTime > committedDateTime;
    }

    // Calculate points based on status
    switch (status?.toLowerCase()) {
      case 'approved':
        finalPoints = basePoints;
        if (isLate) {
          penalties += config.missedDeadlinePenalty;
          finalPoints -= config.missedDeadlinePenalty;
        }
        break;

      case 'rework':
        // Default rework penalty (managers can override this when reviewing)
        const defaultReworkPenalty = 100;
        penalties += defaultReworkPenalty;
        finalPoints = basePoints - defaultReworkPenalty;
        if (isLate) {
          penalties += config.missedDeadlinePenalty;
          finalPoints -= config.missedDeadlinePenalty;
        }
        break;

      case 'rejected':
      case 'denied':
        finalPoints = 0;
        break;

      case 'pending':
      case 'not submitted':
      default:
        finalPoints = 0;
        break;
    }

    // Ensure final points is never negative
    finalPoints = Math.max(0, finalPoints);

    return {
      challengeId: challengeId || '',
      username: '',
      basePoints,
      penalties,
      finalPoints,
      status: status as any,
      isLate,
      submissionDate,
      committedDate
    };
  }

  /**
   * Calculate total points for a user across all challenges
   */
  calculateUserTotalPoints(username: string): number {
    try {
      // Get all user data
      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

      // Get user's acceptances
      const userAcceptances = acceptances.filter((acc: any) => acc.username === username);

      let totalPoints = 0;

      userAcceptances.forEach((acceptance: any) => {
        // Find corresponding submission and review
        const submission = submissions.find((sub: any) =>
          sub.challengeId === acceptance.challengeId && sub.username === username
        );

        const review = reviews.find((rev: any) =>
          rev.challengeId === acceptance.challengeId && rev.username === username
        );

        // Priority 1: Use points from review if available (manager set points)
        if (review && review.pointsAwarded !== undefined && review.pointsAwarded !== null) {
          totalPoints += review.pointsAwarded;
          return;
        }

        // Priority 2: Calculate based on review status
        if (review && submission) {
          const score = this.calculateSubmissionPoints(
            review.status || 'pending',
            submission.submittedAt,
            acceptance.committedDate,
            acceptance.challengeId
          );
          totalPoints += score.finalPoints;
        }
      });

      console.log(`💰 Calculated total points for ${username}:`, totalPoints);
      return totalPoints;
    } catch (error) {
      console.error('Error calculating user total points:', error);
      return 0;
    }
  }

  /**
   * Update all submission points based on current scoring config
   */
  updateAllSubmissionPoints(): void {
    try {
      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');

      const updatedSubmissions = submissions.map((submission: any) => {
        // Find corresponding acceptance to get committed date
        const acceptance = acceptances.find((acc: any) => 
          acc.challengeId === submission.challengeId && acc.username === submission.username
        );

        const score = this.calculateSubmissionPoints(
          submission.status || 'pending',
          submission.submittedAt,
          acceptance?.committedDate,
          submission.challengeId
        );

        return {
          ...submission,
          basePoints: score.basePoints,
          penalties: score.penalties,
          totalPoints: score.finalPoints,
          isLate: score.isLate
        };
      });

      localStorage.setItem('challengeHub_submissions', JSON.stringify(updatedSubmissions));
      console.log('✅ Updated points for all submissions based on current scoring config');
    } catch (error) {
      console.error('❌ Error updating submission points:', error);
    }
  }

  /**
   * Get scoring breakdown for a specific challenge and user
   */
  getSubmissionScoringBreakdown(challengeId: string, username: string): SubmissionScore | null {
    try {
      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');

      const submission = submissions.find((sub: any) => 
        sub.challengeId === challengeId && sub.username === username
      );

      const acceptance = acceptances.find((acc: any) => 
        acc.challengeId === challengeId && acc.username === username
      );

      if (!submission && !acceptance) {
        return null;
      }

      const score = this.calculateSubmissionPoints(
        submission?.status || 'not submitted',
        submission?.submittedAt,
        acceptance?.committedDate,
        challengeId
      );

      return {
        ...score,
        challengeId,
        username
      };
    } catch (error) {
      console.error('Error getting submission scoring breakdown:', error);
      return null;
    }
  }

  /**
   * Get leaderboard data with calculated points
   */
  getLeaderboardData(): Array<{username: string; totalPoints: number; challengeCount: number}> {
    try {
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      const usernames = [...new Set(acceptances.map((acc: any) => acc.username))];

      const leaderboardData = usernames.map(username => ({
        username,
        totalPoints: this.calculateUserTotalPoints(username),
        challengeCount: acceptances.filter((acc: any) => acc.username === username).length
      }));

      // Sort by total points descending
      return leaderboardData.sort((a, b) => b.totalPoints - a.totalPoints);
    } catch (error) {
      console.error('Error generating leaderboard data:', error);
      return [];
    }
  }
}

export const scoringService = new ScoringService();
