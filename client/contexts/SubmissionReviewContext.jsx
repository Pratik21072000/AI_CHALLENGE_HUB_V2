import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const SubmissionReviewContext = createContext(undefined);

export function SubmissionReviewProvider({ children }) {
  const [reviews, setReviews] = useState([]);
  const { user } = useAuth();

  // Load reviews from localStorage on mount
  useEffect(() => {
    const loadReviews = () => {
      try {
        const stored = localStorage.getItem('challengeHub_reviews');
        if (stored) {
          const parsed = JSON.parse(stored);
          setReviews(parsed);
          console.log('✅ Loaded reviews from localStorage:', parsed.length, 'records');
        }
      } catch (error) {
        console.error('❌ Error loading reviews:', error);
      }
    };

    loadReviews();
  }, []);

  // Save reviews to localStorage whenever they change
  useEffect(() => {
    if (reviews.length >= 0) {
      localStorage.setItem('challengeHub_reviews', JSON.stringify(reviews));
    }
  }, [reviews]);

  const addReview = (review) => {
    const newReview = {
      id: `rev_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...review,
      reviewedAt: new Date().toISOString()
    };

    setReviews(prev => [...prev, newReview]);
    console.log('✅ Review added:', newReview);
    return newReview;
  };

  const getReviewsForChallenge = (challengeId) => {
    return reviews.filter(review => review.challengeId === challengeId);
  };

  const getReviewForSubmission = (submissionId) => {
    return reviews.find(review => review.submissionId === submissionId) || null;
  };

  const getUserReviews = (username) => {
    return reviews.filter(review => review.username === username);
  };

  const getSubmissionReview = (submissionId) => {
    return reviews.find(review => review.submissionId === submissionId) || null;
  };

  const value = {
    reviews,
    addReview,
    getReviewsForChallenge,
    getReviewForSubmission,
    getUserReviews,
    getSubmissionReview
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
