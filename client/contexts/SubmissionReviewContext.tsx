import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { useSubmission } from './SubmissionContext';
import { ChallengeSubmission } from '@shared/types';
import { useChallengeAcceptance } from './ChallengeAcceptanceContext';
import { useChallenges } from './ChallengesContext';
import { storageService } from '@/services/storageService';
import { scoringService } from '@/services/scoringService';

export interface SubmissionReview {
  submissionId: string;
  challengeId: string;
  username: string;
  status: 'Pending Review' | 'Approved' | 'Rejected' | 'Needs Rework';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewComment?: string;
  pointsAwarded?: number;
  submissionDate: string;
  commitmentDate?: string;
  isOnTime: boolean;
}

interface SubmissionReviewContextType {
  reviews: SubmissionReview[];
  pendingReviews: SubmissionReview[];
  approvedReviews: SubmissionReview[];
  rejectedReviews: SubmissionReview[];
  reworkReviews: SubmissionReview[];
  approveSubmission: (submissionId: string, comment?: string) => Promise<boolean>;
  rejectSubmission: (submissionId: string, comment: string) => Promise<boolean>;
  requestRework: (submissionId: string, comment: string, customPenalty?: number) => Promise<boolean>;
  getSubmissionReview: (submissionId: string) => SubmissionReview | null;
  getReviewsByChallenge: (challengeId: string) => SubmissionReview[];
}

const SubmissionReviewContext = createContext<SubmissionReviewContextType | undefined>(undefined);

interface SubmissionReviewProviderProps {
  children: ReactNode;
}

export function SubmissionReviewProvider({ children }: SubmissionReviewProviderProps) {
  const { user } = useAuth();
  const { submissions, updateSubmissionStatus } = useSubmission();
  const { getChallengeAcceptances, updateAcceptanceStatus } = useChallengeAcceptance();
  const { getChallenge } = useChallenges();
  const [reviews, setReviews] = useState<SubmissionReview[]>([]);
  const [isLoadingFromStorage, setIsLoadingFromStorage] = useState(true);

  // Listen for challenge deletion events to clean up reviews
  useEffect(() => {
    const handleChallengeDeleted = (event: CustomEvent) => {
      const { challengeId } = event.detail;
      console.log(`🧹 Cleaning up reviews for deleted challenge: ${challengeId}`);

      setReviews(prev => {
        const filtered = prev.filter(review => review.challengeId !== challengeId);
        localStorage.setItem('challengeHub_reviews', JSON.stringify(filtered));
        return filtered;
      });
    };

    window.addEventListener('challengeHub:challengeDeleted', handleChallengeDeleted as EventListener);
    return () => window.removeEventListener('challengeHub:challengeDeleted', handleChallengeDeleted as EventListener);
  }, []);

  // Helper function to validate submission ID format
  const validateSubmissionId = async (submissionId: string): Promise<boolean> => {
    if (!submissionId || (!submissionId.startsWith('sub') && submissionId.includes('-ch'))) {
      console.error('❌ Invalid submission ID format:', submissionId);
      console.log('🔄 This appears to be an old submission format. Please refresh the page.');

      // Show user-friendly error
      const { toast } = await import('@/hooks/use-toast');
      toast({
        title: "Data Sync Issue",
        description: "Please refresh the page to sync with the latest data.",
        variant: "destructive"
      });

      return false;
    }
    return true;
  };

  // Create review entries from submissions (only after localStorage loading is complete)
  useEffect(() => {
    if (!isLoadingFromStorage) {
      const submissionReviews = submissions.map((submission: ChallengeSubmission): SubmissionReview => {
        // Check if user has an acceptance record for timing
        const acceptances = getChallengeAcceptances(submission.challengeId);
        const userAcceptance = acceptances.find(acc => acc.username === submission.username);

        const commitmentDate = userAcceptance?.committedDate;
        const submissionDate = submission.submittedAt;

        // Determine if submission is on time
        const isOnTime = commitmentDate ?
          new Date(submissionDate) <= new Date(commitmentDate) : true;

        return {
          submissionId: submission.id || `${submission.username}-${submission.challengeId}`,
          challengeId: submission.challengeId,
          username: submission.username,
          status: submission.status === 'Submitted' ? 'Pending Review' :
                  submission.status === 'Under Review' ? 'Pending Review' :
                  submission.status as 'Approved' | 'Rejected' | 'Needs Rework',
          submissionDate: submission.submittedAt,
          commitmentDate,
          isOnTime
        };
      });

      // Merge with existing stored reviews
      setReviews(prev => {
        const merged = [...prev];
        submissionReviews.forEach(generated => {
          const existingIndex = merged.findIndex(r => r.submissionId === generated.submissionId);
          if (existingIndex >= 0) {
            // Keep stored review data but update with fresh submission data
            merged[existingIndex] = { ...generated, ...merged[existingIndex] };
          } else {
            // Add new review if not in stored data
            merged.push(generated);
          }
        });
        return merged;
      });

      console.log('🔄 SubmissionReviewContext: Merged reviews from submissions');
      console.log('  - Submissions count:', submissions.length);
      console.log('  - Generated reviews count:', submissionReviews.length);
    }
  }, [submissions, isLoadingFromStorage]);

  // Load reviews from localStorage on mount
  useEffect(() => {
    const storedReviews = localStorage.getItem('challengeHub_reviews');
    if (storedReviews) {
      try {
        const loadedReviews = JSON.parse(storedReviews);
        setReviews(loadedReviews);
        console.log('✅ Loaded reviews from localStorage:', loadedReviews.length, 'records');
        console.log('  - Review details:', loadedReviews);
      } catch (error) {
        console.error('❌ Error loading reviews from localStorage:', error);
      }
    } else {
      console.log('📝 No stored reviews found, starting fresh');
    }
    setIsLoadingFromStorage(false);
  }, []);

  // Save reviews to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('challengeHub_reviews', JSON.stringify(reviews));
    console.log('✅ Reviews saved to localStorage:', reviews.length, 'records');
  }, [reviews]);

  const approveSubmission = async (submissionId: string, comment?: string): Promise<boolean> => {
    if (!user || user.role !== 'Management') return false;

    try {
      const review = reviews.find(r => r.submissionId === submissionId);
      if (!review) return false;

      // Validate submission ID format
      if (!(await validateSubmissionId(submissionId))) {
        return false;
      }

      // Call the real API endpoint that creates audit logs
      const apiService = await import('@/services/api');
      await apiService.apiService.reviewSubmission(submissionId, 'approve', comment);

      // Use scoring service for dynamic point calculation
      const score = scoringService.calculateSubmissionPoints(
        'Approved',
        review.submissionDate,
        review.commitmentDate,
        review.challengeId
      );
      const pointsAwarded = score.finalPoints;

      setReviews(prev => {
        const updated = prev.map(r =>
          r.submissionId === submissionId
            ? {
                ...r,
                status: 'Approved',
                reviewedBy: user.displayName,
                reviewedAt: new Date().toISOString(),
                reviewComment: comment,
                pointsAwarded
              }
            : r
        );
        console.log('✅ Submission approved and review recorded');
        return updated;
      });

      // Update submission status in SubmissionContext
      updateSubmissionStatus?.(review.username, review.challengeId, 'Approved');

      // IMPORTANT: Update acceptance status so user can accept new challenges
      updateAcceptanceStatus(review.username, review.challengeId, 'Approved');
      console.log('✅ Updated acceptance status to Approved for', review.username, review.challengeId);

      // Force refresh of acceptance data to ensure UI updates
      window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      }, 100);

      return true;
    } catch (error) {
      console.error('Error approving submission:', error);
      return false;
    }
  };

  const rejectSubmission = async (submissionId: string, comment: string): Promise<boolean> => {
    if (!user || user.role !== 'Management') return false;

    try {
      const review = reviews.find(r => r.submissionId === submissionId);
      if (!review) return false;

      // Validate submission ID format
      if (!(await validateSubmissionId(submissionId))) {
        return false;
      }

      // Call the real API endpoint that creates audit logs
      const apiService = await import('@/services/api');
      await apiService.apiService.reviewSubmission(submissionId, 'reject', comment);

      setReviews(prev => {
        const updated = prev.map(r =>
          r.submissionId === submissionId
            ? {
                ...r,
                status: 'Rejected',
                reviewedBy: user.displayName,
                reviewedAt: new Date().toISOString(),
                reviewComment: comment,
                pointsAwarded: 0
              }
            : r
        );
        console.log('✅ Submission rejected and review recorded');
        return updated;
      });

      // Update submission status in SubmissionContext
      updateSubmissionStatus?.(review.username, review.challengeId, 'Rejected');

      // IMPORTANT: Update acceptance status so user can accept new challenges
      updateAcceptanceStatus(review.username, review.challengeId, 'Rejected');
      console.log('✅ Updated acceptance status to Rejected for', review.username, review.challengeId);

      // Force refresh of acceptance data to ensure UI updates
      window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      }, 100);

      return true;
    } catch (error) {
      console.error('Error rejecting submission:', error);
      return false;
    }
  };

  const requestRework = async (submissionId: string, comment: string, customPenalty?: number): Promise<boolean> => {
    if (!user || user.role !== 'Management') return false;

    try {
      const review = reviews.find(r => r.submissionId === submissionId);
      if (!review) return false;

      // Validate submission ID format
      if (!(await validateSubmissionId(submissionId))) {
        return false;
      }

      // Call the real API endpoint that creates audit logs
      const apiService = await import('@/services/api');
      await apiService.apiService.reviewSubmission(submissionId, 'rework', comment);

      // Use scoring service for dynamic point calculation
      const score = scoringService.calculateSubmissionPoints(
        'Rework',
        review.submissionDate,
        review.commitmentDate,
        review.challengeId
      );
      // Allow custom penalty override if provided
      const pointsAwarded = customPenalty !== undefined ?
        Math.max(0, score.basePoints - customPenalty) :
        score.finalPoints;

      setReviews(prev => {
        const updated = prev.map(r =>
          r.submissionId === submissionId
            ? {
                ...r,
                status: 'Needs Rework',
                reviewedBy: user.displayName,
                reviewedAt: new Date().toISOString(),
                reviewComment: comment,
                pointsAwarded
              }
            : r
        );
        console.log('✅ Rework requested and review recorded');
        return updated;
      });

      // Update submission status in SubmissionContext
      updateSubmissionStatus?.(review.username, review.challengeId, 'Needs Rework');

      // IMPORTANT: Update acceptance status so user can accept new challenges
      updateAcceptanceStatus(review.username, review.challengeId, 'Needs Rework');
      console.log('✅ Updated acceptance status to Needs Rework for', review.username, review.challengeId);

      // Force refresh of acceptance data to ensure UI updates
      window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      }, 100);

      return true;
    } catch (error) {
      console.error('Error requesting rework:', error);
      return false;
    }
  };

  const getSubmissionReview = (submissionId: string): SubmissionReview | null => {
    return reviews.find(r => r.submissionId === submissionId) || null;
  };

  const getReviewsByChallenge = (challengeId: string): SubmissionReview[] => {
    return reviews.filter(r => r.challengeId === challengeId);
  };

  // Filter reviews by status
  const pendingReviews = reviews.filter(r => r.status === 'Pending Review');
  const approvedReviews = reviews.filter(r => r.status === 'Approved');
  const rejectedReviews = reviews.filter(r => r.status === 'Rejected');
  const reworkReviews = reviews.filter(r => r.status === 'Needs Rework');

  const value: SubmissionReviewContextType = {
    reviews,
    pendingReviews,
    approvedReviews,
    rejectedReviews,
    reworkReviews,
    approveSubmission,
    rejectSubmission,
    requestRework,
    getSubmissionReview,
    getReviewsByChallenge
  };

  return (
    <SubmissionReviewContext.Provider value={value}>
      {children}
    </SubmissionReviewContext.Provider>
  );
}

export function useSubmissionReview() {
  const context = useContext(SubmissionReviewContext);
  if (context === undefined) {
    throw new Error('useSubmissionReview must be used within a SubmissionReviewProvider');
  }
  return context;
}
