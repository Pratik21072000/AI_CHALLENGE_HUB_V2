import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const SubmissionReviewContext = createContext(undefined);

export function SubmissionReviewProvider({ children }) {
  const [reviews, setReviews] = useState([]);
  const { user } = useAuth();

  // Load reviews from localStorage (fallback to MSSQL)
  useEffect(() => {
    const loadReviews = async () => {
      try {
        // First try localStorage
        const storedReviews = localStorage.getItem('challengeHub_reviews');
        if (storedReviews) {
          const parsed = JSON.parse(storedReviews);
          setReviews(parsed);
          console.log('✅ Loaded reviews from localStorage:', parsed.length, 'records');
          return;
        }

        // Fallback to MSSQL database
        console.log('🔄 Loading reviews from MSSQL database...');
        const response = await fetch('/api/mssql/reviews');
        if (response.ok) {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const data = await response.json();
            setReviews(data);
            console.log('✅ Loaded reviews from MSSQL:', data.length, 'records');
          } else {
            console.log('⚠️ MSSQL returned HTML instead of JSON, using localStorage fallback');
            setReviews([]);
          }
        } else {
          console.log('⚠��� MSSQL not available, using localStorage fallback');
          setReviews([]);
        }
      } catch (error) {
        console.log('⚠️ MSSQL not available, using localStorage fallback');
        setReviews([]);
      }
    };

    loadReviews();
  }, []);

  const addReview = async (review) => {
    try {
      const newReview = {
        id: review.id || `${review.submissionId}-${Date.now()}`,
        submission_id: review.submissionId,
        submissionId: review.submissionId, // Keep both for compatibility
        status: review.status,
        reviewComment: review.reviewComment || review.comments || '',
        pointsAwarded: review.pointsAwarded || 0,
        reviewedBy: review.reviewedBy || user?.username || '',
        reviewedAt: new Date().toISOString(),
        challengeId: review.challengeId,
        username: review.username
      };

      // Save to localStorage
      const updatedReviews = [...reviews, newReview];
      setReviews(updatedReviews);
      localStorage.setItem('challengeHub_reviews', JSON.stringify(updatedReviews));
      console.log('✅ Review added to localStorage:', newReview);

      // Try to save to MSSQL as backup (optional)
      try {
        const response = await fetch('/api/mssql/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newReview)
        });
        if (response.ok) {
          console.log('✅ Review also saved to MSSQL');
        }
      } catch (mssqlError) {
        console.log('⚠️ MSSQL backup failed, but localStorage saved successfully');
      }

      return newReview;
    } catch (error) {
      console.error('❌ Error adding review:', error);
      return null;
    }
  };

  // Add missing review action functions
  const approveSubmission = async (submissionId, reviewComment = '') => {
    try {
      console.log('✅ Approving submission:', submissionId);

      // Get challenge info from submission
      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const submission = submissions.find(s => s.id === submissionId || `${s.username}-${s.challengeId}` === submissionId);

      if (!submission) {
        console.error('❌ Submission not found:', submissionId);
        return false;
      }

      // Create review
      const review = await addReview({
        submissionId,
        challengeId: submission.challengeId,
        username: submission.username,
        status: 'Approved',
        reviewComment,
        pointsAwarded: submission.challenge?.points || 500, // Default points
        reviewedBy: user?.username || 'manager'
      });

      if (review) {
        // Update submission status
        const updatedSubmissions = submissions.map(s =>
          (s.id === submissionId || `${s.username}-${s.challengeId}` === submissionId)
            ? { ...s, status: 'Approved', reviewedAt: new Date().toISOString() }
            : s
        );
        localStorage.setItem('challengeHub_submissions', JSON.stringify(updatedSubmissions));

        // Update acceptance status
        updateAcceptanceStatus(submission.username, submission.challengeId, 'Approved');

        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Error approving submission:', error);
      return false;
    }
  };

  const rejectSubmission = async (submissionId, reviewComment = '') => {
    try {
      console.log('❌ Rejecting submission:', submissionId);

      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const submission = submissions.find(s => s.id === submissionId || `${s.username}-${s.challengeId}` === submissionId);

      if (!submission) {
        console.error('❌ Submission not found:', submissionId);
        return false;
      }

      const review = await addReview({
        submissionId,
        challengeId: submission.challengeId,
        username: submission.username,
        status: 'Rejected',
        reviewComment,
        pointsAwarded: 0,
        reviewedBy: user?.username || 'manager'
      });

      if (review) {
        // Update submission status
        const updatedSubmissions = submissions.map(s =>
          (s.id === submissionId || `${s.username}-${s.challengeId}` === submissionId)
            ? { ...s, status: 'Rejected', reviewedAt: new Date().toISOString() }
            : s
        );
        localStorage.setItem('challengeHub_submissions', JSON.stringify(updatedSubmissions));

        // Update acceptance status
        updateAcceptanceStatus(submission.username, submission.challengeId, 'Rejected');

        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Error rejecting submission:', error);
      return false;
    }
  };

  const requestRework = async (submissionId, reviewComment = '', penalty = 75) => {
    try {
      console.log('🔧 Requesting rework for submission:', submissionId);

      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const submission = submissions.find(s => s.id === submissionId || `${s.username}-${s.challengeId}` === submissionId);

      if (!submission) {
        console.error('❌ Submission not found:', submissionId);
        return false;
      }

      const pointsAfterPenalty = Math.max(0, (submission.challenge?.points || 500) - penalty);

      const review = await addReview({
        submissionId,
        challengeId: submission.challengeId,
        username: submission.username,
        status: 'Needs Rework',
        reviewComment,
        pointsAwarded: pointsAfterPenalty,
        reviewedBy: user?.username || 'manager'
      });

      if (review) {
        // Update submission status
        const updatedSubmissions = submissions.map(s =>
          (s.id === submissionId || `${s.username}-${s.challengeId}` === submissionId)
            ? { ...s, status: 'Needs Rework', reviewedAt: new Date().toISOString() }
            : s
        );
        localStorage.setItem('challengeHub_submissions', JSON.stringify(updatedSubmissions));

        // Update acceptance status
        updateAcceptanceStatus(submission.username, submission.challengeId, 'Needs Rework');

        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Error requesting rework:', error);
      return false;
    }
  };

  // Helper function to update acceptance status
  const updateAcceptanceStatus = (username, challengeId, newStatus) => {
    try {
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      const updatedAcceptances = acceptances.map(acc =>
        acc.username === username && acc.challengeId === challengeId
          ? { ...acc, status: newStatus, updatedAt: new Date().toISOString() }
          : acc
      );
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(updatedAcceptances));
      console.log(`✅ Updated acceptance status for ${username} on ${challengeId} to ${newStatus}`);
    } catch (error) {
      console.error('❌ Error updating acceptance status:', error);
    }
  };

  const getReviewsForChallenge = (challengeId) => {
    return reviews.filter(review => review.challenge_id === challengeId);
  };

  const getReviewForSubmission = (submissionId) => {
    return reviews.find(review => review.submission_id === submissionId) || null;
  };

  const getSubmissionReview = (submissionId) => {
    return reviews.find(review => review.submission_id === submissionId) || null;
  };

  const getUserReviews = (username) => {
    return reviews.filter(review => review.username === username);
  };

  const refreshReviews = async () => {
    try {
      console.log('🔄 Refreshing reviews from localStorage...');
      const storedReviews = localStorage.getItem('challengeHub_reviews');
      if (storedReviews) {
        const parsed = JSON.parse(storedReviews);
        setReviews(parsed);
        console.log('✅ Refreshed reviews from localStorage:', parsed.length, 'records');
        return;
      }

      // Fallback to MSSQL
      const response = await fetch('/api/mssql/reviews');
      if (response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await response.json();
          setReviews(data);
          console.log('✅ Refreshed reviews from MSSQL:', data.length, 'records');
        } else {
          console.log('⚠️ MSSQL returned HTML instead of JSON during refresh');
        }
      } else {
        console.log('⚠️ MSSQL not available during refresh');
      }
    } catch (error) {
      console.log('⚠️ MSSQL not available during refresh');
    }
  };

  const value = {
    reviews,
    addReview,
    getReviewsForChallenge,
    getReviewForSubmission,
    getUserReviews,
    getSubmissionReview,
    refreshReviews,
    // Add the missing review action functions
    approveSubmission,
    rejectSubmission,
    requestRework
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
