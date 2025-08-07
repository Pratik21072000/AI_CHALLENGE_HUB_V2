// Challenge Hub Scoring Service - JavaScript version

class ScoringService {
  constructor() {
    this.DEFAULT_CONFIG = {
      challengeBasePoints: 500,
      missedDeadlinePenalty: 50
    };
  }

  /**
   * Get current scoring configuration
   */
  getScoringConfig() {
    try {
      const storedConfig = localStorage.getItem('challengeHub_scoring_config');
      if (storedConfig) {
        return JSON.parse(storedConfig);
      }
      return this.DEFAULT_CONFIG;
    } catch (error) {
      console.error('Error loading scoring config:', error);
      return this.DEFAULT_CONFIG;
    }
  }

  /**
   * Update scoring configuration
   */
  updateScoringConfig(config) {
    try {
      const newConfig = { ...this.DEFAULT_CONFIG, ...config };
      localStorage.setItem('challengeHub_scoring_config', JSON.stringify(newConfig));
      return newConfig;
    } catch (error) {
      console.error('Error saving scoring config:', error);
      return this.DEFAULT_CONFIG;
    }
  }

  /**
   * Calculate score for a submission
   */
  calculateSubmissionScore(challengeId, username, basePoints, submissionDate, committedDate, status) {
    const config = this.getScoringConfig();
    let finalPoints = basePoints || config.challengeBasePoints;
    let penalties = 0;
    let isLate = false;

    // Check if submission is late
    if (submissionDate && committedDate) {
      const submissionDateTime = new Date(submissionDate);
      const committedDateTime = new Date(committedDate);
      isLate = submissionDateTime > committedDateTime;
    }

    // Apply penalties
    if (isLate) {
      penalties += config.missedDeadlinePenalty;
    }

    // Adjust for status
    switch (status) {
      case 'Approved':
        // No penalty for approved submissions
        break;
      case 'Rejected':
        finalPoints = 0;
        break;
      case 'Rework':
        finalPoints = Math.floor(finalPoints * 0.8); // 20% penalty for rework
        break;
      case 'Pending':
      case 'Not Submitted':
        finalPoints = 0;
        break;
      default:
        break;
    }

    finalPoints = Math.max(0, finalPoints - penalties);

    return {
      challengeId,
      username,
      basePoints: basePoints || config.challengeBasePoints,
      penalties,
      finalPoints,
      status: status || 'Not Submitted',
      isLate,
      submissionDate,
      committedDate
    };
  }

  /**
   * Calculate total score for a user across all challenges
   */
  calculateUserTotalScore(username, submissions, reviews) {
    let totalScore = 0;
    const submissionScores = [];

    if (!submissions || !Array.isArray(submissions)) {
      return { totalScore: 0, submissionScores: [] };
    }

    submissions
      .filter(submission => submission.username === username && submission.submitted)
      .forEach(submission => {
        const review = reviews?.find(r => r.submissionId === submission.id);
        const status = review?.status || 'Pending';
        const pointsAwarded = review?.pointsAwarded || 0;
        
        const score = this.calculateSubmissionScore(
          submission.challengeId,
          username,
          pointsAwarded,
          submission.submittedAt,
          submission.committedDate,
          status
        );

        submissionScores.push(score);
        totalScore += score.finalPoints;
      });

    return {
      totalScore,
      submissionScores
    };
  }

  /**
   * Get leaderboard data
   */
  getLeaderboardData(users, submissions, reviews) {
    if (!users || !Array.isArray(users)) {
      return [];
    }

    return users.map(user => {
      const userScore = this.calculateUserTotalScore(user.username, submissions, reviews);
      return {
        username: user.username,
        displayName: user.displayName || user.username,
        department: user.department || 'Unknown',
        totalScore: userScore.totalScore,
        submissionCount: userScore.submissionScores.length,
        submissionScores: userScore.submissionScores
      };
    }).sort((a, b) => b.totalScore - a.totalScore);
  }

  /**
   * Calculate points for a submission based on status and timing
   */
  calculateSubmissionPoints(status, submissionDate, committedDate, challengeId) {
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
      status: status,
      isLate,
      submissionDate,
      committedDate
    };
  }

  /**
   * Calculate total points for a user across all challenges
   */
  calculateUserTotalPoints(username) {
    try {
      // Get all user data
      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

      // Get user's acceptances
      const userAcceptances = acceptances.filter(acc => acc.username === username);

      let totalPoints = 0;

      userAcceptances.forEach(acceptance => {
        // Find corresponding submission and review
        const submission = submissions.find(sub =>
          sub.challengeId === acceptance.challengeId && sub.username === username
        );

        const review = reviews.find(rev =>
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
   * Reset scoring configuration to defaults
   */
  resetScoringConfig() {
    try {
      localStorage.removeItem('challengeHub_scoring_config');
      return this.DEFAULT_CONFIG;
    } catch (error) {
      console.error('Error resetting scoring config:', error);
      return this.DEFAULT_CONFIG;
    }
  }
}

// Export singleton instance
export const scoringService = new ScoringService();
export default scoringService;
