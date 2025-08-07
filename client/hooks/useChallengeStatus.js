import React from 'react';
import { useChallengeAcceptance } from '@/contexts/ChallengeAcceptanceContext';
import { useSubmission } from '@/contexts/SubmissionContext';
import { useSubmissionReview } from '@/contexts/SubmissionReviewContext';
import { useChallenges } from '@/contexts/ChallengesContext';
import { storageService } from '@/services/storageService.js';

export const useChallengeStatus = () => {
  const {
    acceptances,
    getUserActiveChallenge,
    hasUserAcceptedChallenge,
    canUserAcceptChallenge,
    isStatusActive
  } = useChallengeAcceptance();
  const { submissions, hasUserSubmitted, getUserSubmission } = useSubmission();
  const { reviews, getSubmissionReview } = useSubmissionReview();
  const { getChallenge, challenges } = useChallenges();

  // Debug logging to understand data state
  React.useEffect(() => {
    console.log('🔍 ChallengeStatus: Data state updated', {
      acceptancesCount: acceptances?.length || 0,
      submissionsCount: submissions?.length || 0,
      reviewsCount: reviews?.length || 0,
      challengesCount: challenges?.length || 0
    });
  }, [acceptances, submissions, reviews, challenges]);

  // Enhanced function to get comprehensive status for a user and challenge
  const getChallengeStatus = React.useCallback((challengeId, username) => {
    if (!challengeId || !username) {
      return {
        challengeId,
        username,
        effectiveStatus: null,
        isActive: false,
        canAcceptNew: true,
        displayText: 'Accept Challenge',
        displayStatus: 'available'
      };
    }

    try {
      // Get all relevant data
      const challenge = getChallenge(challengeId);
      const userAcceptance = acceptances.find(acc => 
        acc.challengeId === challengeId && acc.username === username
      );
      const userSubmission = getUserSubmission(username, challengeId);
      const activeChallenge = getUserActiveChallenge(username);
      
      // Check if user has accepted this challenge
      const hasAccepted = hasUserAcceptedChallenge(username, challengeId);
      const hasSubmitted = hasUserSubmitted(username, challengeId);
      const canAccept = canUserAcceptChallenge(username, challengeId);
      
      let effectiveStatus = null;
      let isActive = false;
      let canAcceptNew = true;
      let displayText = 'Accept Challenge';
      let displayStatus = 'available';

      if (userAcceptance) {
        effectiveStatus = userAcceptance.status;
        
        switch (userAcceptance.status) {
          case 'Accepted':
            isActive = true;
            canAcceptNew = false;
            displayText = hasSubmitted ? 'Submitted' : 'Accepted';
            displayStatus = 'active';
            break;
          case 'Submitted':
          case 'Pending Review':
          case 'Under Review':
            isActive = true;
            canAcceptNew = false;
            displayText = userAcceptance.status;
            displayStatus = 'active';
            break;
          case 'Approved':
            isActive = false;
            canAcceptNew = true;
            displayText = 'Completed';
            displayStatus = 'completed';
            break;
          case 'Rejected':
          case 'Needs Rework':
            isActive = false;
            canAcceptNew = true;
            displayText = userAcceptance.status === 'Rejected' ? 'Rejected' : 'Needs Rework';
            displayStatus = 'needs-rework';
            break;
          case 'Withdrawn':
            isActive = false;
            canAcceptNew = true;
            displayText = 'Accept Challenge';
            displayStatus = 'available';
            effectiveStatus = null;
            break;
          default:
            // Default case - still under review or pending
            return {
              challengeId,
              username,
              effectiveStatus: 'Under Review',
              isActive: true,
              canAcceptNew: false,
              displayText: 'Under Review',
              displayStatus: 'active'
            };
        }
      }

      // If user has an active challenge (different from this one), they can't accept new ones
      const hasOtherActiveChallenge = activeChallenge && activeChallenge.challengeId !== challengeId;
      const finalCanAccept = canAccept && !hasOtherActiveChallenge;

      return {
        challengeId,
        username,
        effectiveStatus,
        isActive,
        canAcceptNew: canAcceptNew && !hasOtherActiveChallenge,
        displayText,
        displayStatus,
        hasAccepted,
        hasSubmitted,
        canAccept: finalCanAccept,
        userAcceptance,
        userSubmission,
        activeChallenge,
        challenge
      };
    } catch (error) {
      console.error('Error getting challenge status:', error);
      return {
        challengeId,
        username,
        effectiveStatus: null,
        isActive: false,
        canAcceptNew: false,
        displayText: 'Error',
        displayStatus: 'error'
      };
    }
  }, [
    acceptances,
    submissions,
    reviews,
    challenges,
    getChallenge,
    getUserSubmission,
    getUserActiveChallenge,
    hasUserAcceptedChallenge,
    hasUserSubmitted,
    canUserAcceptChallenge
  ]);

  // Function to get status for multiple challenges for a user
  const getUserChallengeStatuses = React.useCallback((username) => {
    if (!username || !challenges?.length) return [];
    
    return challenges.map(challenge => 
      getChallengeStatus(challenge.id, username)
    );
  }, [challenges, getChallengeStatus]);

  // Function to check if user has any active challenges
  const hasActiveChallenge = React.useCallback((username) => {
    if (!username) return false;
    
    const activeChallenge = getUserActiveChallenge(username);
    return !!activeChallenge;
  }, [getUserActiveChallenge]);

  // Function to get user's active challenge details
  const getActiveChallenge = React.useCallback((username) => {
    if (!username) return null;
    
    const activeChallenge = getUserActiveChallenge(username);
    if (!activeChallenge) return null;

    const challenge = getChallenge(activeChallenge.challengeId);
    return {
      ...activeChallenge,
      challenge
    };
  }, [getUserActiveChallenge, getChallenge]);

  // Debug function for troubleshooting
  const debugUserStatus = React.useCallback((username) => {
    console.group(`🔍 Debug Status for ${username}`);
    
    const userAcceptances = acceptances.filter(acc => acc.username === username);
    const userSubmissions = submissions.filter(sub => sub.username === username);
    const activeChallenge = getUserActiveChallenge(username);
    
    console.log('User acceptances:', userAcceptances);
    console.log('User submissions:', userSubmissions);
    console.log('Active challenge:', activeChallenge);
    
    userAcceptances.forEach(acc => {
      const status = getChallengeStatus(acc.challengeId, username);
      console.log(`Challenge ${acc.challengeId}:`, status);
    });
    
    console.groupEnd();
  }, [acceptances, submissions, getUserActiveChallenge, getChallengeStatus]);

  // Return the hook interface
  return {
    getChallengeStatus,
    getUserChallengeStatuses,
    hasActiveChallenge,
    getActiveChallenge,
    debugUserStatus,
    
    // Raw data access for advanced use cases
    acceptances,
    submissions,
    reviews,
    challenges
  };
};

// Export default hook
export default useChallengeStatus;
