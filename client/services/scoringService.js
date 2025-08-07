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
