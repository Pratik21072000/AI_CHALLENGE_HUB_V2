import { useMemo, useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { useChallengeAcceptance } from '@/contexts/ChallengeAcceptanceContext';
import { useSubmission } from '@/contexts/SubmissionContext';
import { useSubmissionReview } from '@/contexts/SubmissionReviewContext';
import { useChallenges } from '@/contexts/ChallengesContext';
import { scoringService } from '@/services/scoringService';

interface UserPointsDisplayProps {
  userId: string;
  userName: string;
}



export default function UserPointsDisplay({ userId, userName }: UserPointsDisplayProps) {
  const { acceptances } = useChallengeAcceptance();
  const { submissions, getUserSubmission } = useSubmission();
  const { reviews, getSubmissionReview } = useSubmissionReview();
  const { getChallenge } = useChallenges();
  const [refreshKey, setRefreshKey] = useState(0);

  // Listen for scoring configuration updates
  useEffect(() => {
    const handleScoringUpdate = () => {
      setRefreshKey(prev => prev + 1);
    };

    window.addEventListener('challengeHub:scoringConfigUpdated', handleScoringUpdate);
    return () => window.removeEventListener('challengeHub:scoringConfigUpdated', handleScoringUpdate);
  }, []);

  // Calculate user's total points using scoring service
  const totalPoints = useMemo(() => {
    // Use scoring service for consistent calculation
    const calculatedTotal = scoringService.calculateUserTotalPoints(userId);

    // Fallback to legacy calculation if no data found in scoring service
    if (calculatedTotal === 0) {
      let total = 0;
      const userAcceptances = acceptances.filter(acc => acc.username === userId);

      userAcceptances.forEach(acceptance => {
        const submission = getUserSubmission(userId, acceptance.challengeId);
        const review = getSubmissionReview(`${userId}-${acceptance.challengeId}`);

        // Only count if submission exists
        if (!submission) return;

        let points = 0;
        let status = 'Pending';

        // If manager set specific pointsAwarded, use that
        if (review?.pointsAwarded !== undefined && review.pointsAwarded !== null) {
          points = review.pointsAwarded;
          status = review.status;
        } else if (review?.status) {
          // Use scoring service for consistent calculation
          const score = scoringService.calculateSubmissionPoints(
            review.status,
            submission.submittedAt,
            acceptance.committedDate,
            acceptance.challengeId
          );
          points = score.finalPoints;
          status = review.status;
        }

        // Only add to total if it's a final status that awards points
        if (['Approved', 'Needs Rework', 'Rejected'].includes(status)) {
          total += points;
        }
      });

      return total;
    }

    return calculatedTotal;
  }, [acceptances, userId, getUserSubmission, getSubmissionReview, refreshKey]);



  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full">
        <Trophy className="w-4 h-4 text-yellow-600" />
        <span className="font-medium text-gray-900">{totalPoints}</span>
        <span className="text-xs text-gray-600">pts</span>
      </div>
    </div>
  );
}
