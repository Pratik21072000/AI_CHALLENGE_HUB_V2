import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useChallengeAcceptance } from './ChallengeAcceptanceContext';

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
          const data = await response.json();
          setReviews(data);
          console.log('✅ Loaded reviews from MSSQL:', data.length, 'records');
        } else {
          console.error('❌ Failed to load reviews from MSSQL:', response.status);
          setReviews([]);
        }
      } catch (error) {
        console.error('❌ Error loading reviews:', error);
        setReviews([]);
      }
    };

    loadReviews();
  }, []);

  const addReview = async (review) => {
    try {
      console.log('🔄 Adding review to MSSQL database...');
      const response = await fetch('/api/mssql/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: review.submissionId,
          status: review.status,
          reviewComment: review.reviewComment || review.comments || '',
          pointsAwarded: review.pointsAwarded || 0,
          reviewedBy: review.reviewedBy || user?.username || ''
        })
      });

      if (response.ok) {
        const newReview = await response.json();
        setReviews(prev => [...prev, newReview]);
        console.log('✅ Review added to MSSQL:', newReview);
        return newReview;
      } else {
        const error = await response.json();
        console.error('❌ Failed to add review to MSSQL:', error);
        return null;
      }
    } catch (error) {
      console.error('❌ Error adding review to MSSQL:', error);
      return null;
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
      console.log('🔄 Refreshing reviews from MSSQL database...');
      const response = await fetch('/api/mssql/reviews');
      if (response.ok) {
        const data = await response.json();
        setReviews(data);
        console.log('✅ Refreshed reviews from MSSQL:', data.length, 'records');
      } else {
        console.error('❌ Failed to refresh reviews from MSSQL');
      }
    } catch (error) {
      console.error('❌ Error refreshing reviews from MSSQL:', error);
    }
  };

  const value = {
    reviews,
    addReview,
    getReviewsForChallenge,
    getReviewForSubmission,
    getUserReviews,
    getSubmissionReview,
    refreshReviews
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
