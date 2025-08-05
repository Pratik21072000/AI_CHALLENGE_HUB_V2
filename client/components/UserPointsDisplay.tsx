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

  // Listen for all relevant data changes
  useEffect(() => {
    const handleDataUpdate = () => {
      setRefreshKey(prev => prev + 1);
    };

    const events = [
      'challengeHub:scoringConfigUpdated',
      'challengeHub:dataChanged',
      'challengeHub:acceptanceChanged',
      'challengeHub:submissionChanged',
      'challengeHub:reviewChanged'
    ];

    events.forEach(event => {
      window.addEventListener(event, handleDataUpdate);
    });

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, handleDataUpdate);
      });
    };
  }, []);

  // Calculate user's total points with comprehensive debugging
  const totalPoints = useMemo(() => {
    console.log(`💰 [UserPointsDisplay] Calculating points for user: ${userId}`);
    
    // Try multiple calculation methods for reliability
    let scoringServiceTotal = 0;
    let directCalculationTotal = 0;
    let reviewBasedTotal = 0;

    // Method 1: Scoring Service
    try {
      scoringServiceTotal = scoringService.calculateUserTotalPoints(userId);
      console.log(`📊 Scoring service result: ${scoringServiceTotal} points`);
    } catch (error) {
      console.error('❌ Scoring service failed:', error);
    }

    // Method 2: Direct calculation from contexts
    try {
      const userAcceptances = acceptances.filter(acc => acc.username === userId);
      console.log(`📝 Found ${userAcceptances.length} acceptances for user ${userId}`);

      userAcceptances.forEach(acceptance => {
        const submission = getUserSubmission(userId, acceptance.challengeId);
        const review = getSubmissionReview(`${userId}-${acceptance.challengeId}`);

        console.log(`🔍 Challenge ${acceptance.challengeId}:`, {
          hasSubmission: !!submission,
          hasReview: !!review,
          reviewStatus: review?.status,
          reviewPoints: review?.pointsAwarded,
          submissionStatus: submission?.status
        });

        if (!submission) return;

        let points = 0;
        let status = 'Pending';

        // Priority 1: Manager-awarded points
        if (review?.pointsAwarded !== undefined && review.pointsAwarded !== null) {
          points = review.pointsAwarded;
          status = review.status;
          console.log(`  ✅ Using manager points: ${points}`);
        } else if (review?.status) {
          // Priority 2: Calculate based on review status
          try {
            const score = scoringService.calculateSubmissionPoints(
              review.status,
              submission.submittedAt,
              acceptance.committedDate,
              acceptance.challengeId
            );
            points = score.finalPoints;
            status = review.status;
            console.log(`  📊 Calculated points: ${points} (status: ${status})`);
          } catch (error) {
            console.error(`  ❌ Point calculation failed:`, error);
          }
        }

        // Only add to total if it's a final status that awards points
        if (['Approved', 'Needs Rework', 'Rejected'].includes(status)) {
          directCalculationTotal += points;
          console.log(`  ➕ Added ${points} points (total now: ${directCalculationTotal})`);
        } else {
          console.log(`  ⏸️ Skipped ${status} status (no points awarded)`);
        }
      });
    } catch (error) {
      console.error('❌ Direct calculation failed:', error);
    }

    // Method 3: Review-based calculation (alternative approach)
    try {
      const userReviews = reviews.filter(review => review.username === userId);
      userReviews.forEach(review => {
        if (review.pointsAwarded !== undefined && review.pointsAwarded !== null && 
            ['Approved', 'Needs Rework', 'Rejected'].includes(review.status)) {
          reviewBasedTotal += review.pointsAwarded;
        }
      });
      console.log(`📝 Review-based total: ${reviewBasedTotal} points`);
    } catch (error) {
      console.error('❌ Review-based calculation failed:', error);
    }

    // Use the highest non-zero result, preferring scoring service
    let finalTotal = scoringServiceTotal;
    if (finalTotal === 0 && directCalculationTotal > 0) {
      finalTotal = directCalculationTotal;
    }
    if (finalTotal === 0 && reviewBasedTotal > 0) {
      finalTotal = reviewBasedTotal;
    }

    console.log(`🎯 Final total for ${userId}: ${finalTotal} points`, {
      scoringService: scoringServiceTotal,
      directCalculation: directCalculationTotal,
      reviewBased: reviewBasedTotal,
      chosen: finalTotal
    });

    return finalTotal;
  }, [acceptances, userId, getUserSubmission, getSubmissionReview, reviews, refreshKey]);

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
