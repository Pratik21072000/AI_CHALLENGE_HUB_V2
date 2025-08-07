import React, { createContext, useContext, useState, useEffect } from 'react';
import { CHALLENGE_STATUS, createChallenge } from '@shared/types';
import { PointsService } from '@/services/PointsService';
import { apiService } from '@/services/api';
import { toast } from '@/hooks/use-toast';
import { useAuth } from './AuthContext';

const ChallengesContext = createContext(undefined);

// Helper function to send email notifications to subscribed employees
const sendNewChallengeNotifications = async (challenge) => {
  try {
    // Get subscription data from localStorage
    const subscriptions = JSON.parse(localStorage.getItem('challengeHub_subscriptions') || '{}');
    const subscribedUsers = Object.keys(subscriptions).filter(username => subscriptions[username]);

    if (subscribedUsers.length === 0) {
      console.log('📧 No users subscribed to challenge notifications');
      return;
    }

    // For demo purposes, simulate sending emails
    console.log('📧 Sending email notifications for new challenge:', challenge.title);
    console.log('📧 Notifying subscribed users:', subscribedUsers);

    // In a real application, this would call an email service API
  } catch (error) {
    console.error('📧 Error sending challenge notifications:', error);
  }
};

// Helper function to sort challenges by latest created date
const sortChallengesByLatest = (challenges) => {
  return [...challenges].sort((a, b) => {
    const dateA = new Date(a.createdAt || a.lastUpdated || '1970-01-01');
    const dateB = new Date(b.createdAt || b.lastUpdated || '1970-01-01');
    return dateB.getTime() - dateA.getTime();
  });
};

export function ChallengesProvider({ children }) {
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Listen for cross-role data changes (storage events from other tabs)
  useEffect(() => {
    const handleStorageOnly = () => {
      // Only listen to storage events, not our own events to prevent loops
      console.log('🔄 Storage event detected');
    };

    // Handle force refresh events
    const handleForceRefresh = () => {
      console.log('🔄 Force refresh event detected, reloading challenges...');
      // Force reload from localStorage
      const storedChallenges = localStorage.getItem('challengeHub_challenges');
      if (storedChallenges) {
        try {
          const parsed = JSON.parse(storedChallenges);
          const sortedChallenges = sortChallengesByLatest(parsed);
          setChallenges(sortedChallenges);
          console.log('✅ Force refreshed challenges from localStorage:', sortedChallenges.length, 'records');
        } catch (parseError) {
          console.error('Error parsing localStorage challenges during force refresh:', parseError);
        }
      }
    };

    // Don't listen to our own events to prevent cascading refreshes
    window.addEventListener('challengeHub:dataChanged', handleStorageOnly);
    window.addEventListener('challengeHub:forceRefresh', handleForceRefresh);

    return () => {
      window.removeEventListener('challengeHub:dataChanged', handleStorageOnly);
      window.removeEventListener('challengeHub:forceRefresh', handleForceRefresh);
    };
  }, []);

  // Load challenges from localStorage first, then sync with API
  useEffect(() => {
    const loadChallenges = async () => {
      try {
        setLoading(true);

        // ALWAYS load from localStorage first for immediate display
        const storedChallenges = localStorage.getItem('challengeHub_challenges');
        if (storedChallenges) {
          try {
            const parsed = JSON.parse(storedChallenges);
            const sortedChallenges = sortChallengesByLatest(parsed);
            setChallenges(sortedChallenges);
            console.log('✅ Loaded challenges from localStorage (immediate):', sortedChallenges.length, 'records');
          } catch (parseError) {
            console.error('Error parsing localStorage challenges:', parseError);
          }
        }

        // If no localStorage data, load mock data for demo
        if (!storedChallenges) {
          const { mockChallenges } = await import('@/data/mockData');
          const sortedChallenges = sortChallengesByLatest(mockChallenges);
          setChallenges(sortedChallenges);
          // Save to localStorage for persistence
          localStorage.setItem('challengeHub_challenges', JSON.stringify(sortedChallenges));
          console.log('✅ Loaded challenges from mock data (demo):', sortedChallenges.length, 'records');
        }

        // Try API sync in background (don't block UI)
        try {
          const apiChallenges = await apiService.getAllChallenges();
          const sortedChallenges = sortChallengesByLatest(apiChallenges);
          setChallenges(sortedChallenges);
          // Save to localStorage for next time
          localStorage.setItem('challengeHub_challenges', JSON.stringify(sortedChallenges));
          console.log('✅ Synced challenges from API:', sortedChallenges.length, 'records');
        } catch (apiError) {
          console.log('⚠️ API sync failed, continuing with localStorage data');
          // Don't show error toast - we already have data displayed
        }
      } finally {
        setLoading(false);
      }
    };

    loadChallenges();
  }, []);

  // Add challenge
  const addChallenge = (challenge) => {
    setChallenges(prev => {
      const updated = sortChallengesByLatest([challenge, ...prev]);
      // Save to localStorage immediately
      localStorage.setItem('challengeHub_challenges', JSON.stringify(updated));
      console.log('✅ Challenge created and saved to localStorage:', challenge.title);
      return updated;
    });
  };

  // Create challenge
  const createChallenge = async (challengeData) => {
    const now = new Date().toISOString();

    // Determine status based on user role
    const challengeStatus = (user?.role === 'Management' || user?.role === 'Admin')
      ? CHALLENGE_STATUS.OPEN  // Managers/Admins create challenges that go live immediately
      : CHALLENGE_STATUS.DRAFT; // Employees create drafts that need approval

    const newChallenge = createChallenge({
      id: `ch${Date.now()}`,
      title: challengeData.title,
      description: challengeData.description,
      fullDescription: challengeData.description,
      expectedOutcome: challengeData.expectedOutcome,
      tags: challengeData.techStack || [],
      status: challengeStatus,
      points: challengeData.points || 100,
      penaltyPoints: challengeData.penaltyPoints || 0,
      deadline: challengeData.deadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      attachments: challengeData.attachments || [],
      createdBy: user?.displayName || user?.username || 'Unknown',
      createdAt: now,
      lastUpdated: now
    });

    addChallenge(newChallenge);

    // Send notifications if challenge is published
    if (challengeStatus === CHALLENGE_STATUS.OPEN) {
      await sendNewChallengeNotifications(newChallenge);
    }

    return newChallenge;
  };

  // Update challenge
  const updateChallenge = (id, updatedChallenge) => {
    setChallenges(prev => {
      const updated = prev.map(challenge =>
        challenge.id === id
          ? { ...challenge, ...updatedChallenge, lastUpdated: new Date().toISOString() }
          : challenge
      );
      const sortedUpdated = sortChallengesByLatest(updated);
      // Save to localStorage immediately
      localStorage.setItem('challengeHub_challenges', JSON.stringify(sortedUpdated));
      console.log('✅ Challenge updated and saved to localStorage:', id);
      return sortedUpdated;
    });
  };

  // Helper function to clean up challenge-related data
  const cleanupChallengeRelatedData = (challengeId) => {
    try {
      // Clean up acceptances
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      const filteredAcceptances = acceptances.filter((acc) => acc.challengeId !== challengeId);
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(filteredAcceptances));

      // Clean up submissions
      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const filteredSubmissions = submissions.filter((sub) => sub.challengeId !== challengeId);
      localStorage.setItem('challengeHub_submissions', JSON.stringify(filteredSubmissions));

      // Clean up reviews
      const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
      const filteredReviews = reviews.filter((rev) => rev.challengeId !== challengeId);
      localStorage.setItem('challengeHub_reviews', JSON.stringify(filteredReviews));

      // Clean up audit logs
      const auditLogs = JSON.parse(localStorage.getItem('challengeHub_auditLogs') || '[]');
      const filteredAuditLogs = auditLogs.filter((log) => log.challengeId !== challengeId);
      localStorage.setItem('challengeHub_auditLogs', JSON.stringify(filteredAuditLogs));

      console.log(`🧹 Cleaned up all data related to challenge ${challengeId}`);
    } catch (error) {
      console.error('Error cleaning up challenge-related data:', error);
    }
  };

  // Delete challenge
  const deleteChallenge = (id) => {
    setChallenges(prev => {
      const updated = prev.filter(challenge => challenge.id !== id);
      // Save to localStorage immediately
      localStorage.setItem('challengeHub_challenges', JSON.stringify(updated));
      console.log('✅ Challenge deleted and saved to localStorage:', id);

      // Clean up related data when challenge is deleted
      cleanupChallengeRelatedData(id);

      // Dispatch multiple events for cross-role synchronization
      window.dispatchEvent(new CustomEvent('challengeHub:challengeDeleted', {
        detail: { challengeId: id }
      }));
      window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      window.dispatchEvent(new CustomEvent('challengeHub:forceRefresh'));

      // Force a small delay then trigger another refresh to ensure UI updates
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      }, 100);

      return updated;
    });
  };

  const getChallenge = (id) => {
    return challenges.find(challenge => challenge.id === id);
  };

  const acceptChallenge = (challengeId, userId, committedDate) => {
    // Implementation for challenge acceptance
    console.log('Challenge accepted:', { challengeId, userId, committedDate });
  };

  const reviewChallenge = (challengeId, action, reviewerId, comment) => {
    // Implementation for challenge review
    console.log('Challenge reviewed:', { challengeId, action, reviewerId, comment });
    return null;
  };

  const processExpiredChallenges = () => {
    return PointsService.processExpiredChallenges(challenges);
  };

  const getUserPoints = (userId) => {
    return PointsService.getUserTotalPoints(userId);
  };

  const getUserPointsHistory = (userId) => {
    return PointsService.getUserPointsHistory(userId);
  };

  return (
    <ChallengesContext.Provider value={{
      challenges,
      loading,
      addChallenge,
      createChallenge,
      updateChallenge,
      deleteChallenge,
      getChallenge,
      acceptChallenge,
      reviewChallenge,
      processExpiredChallenges,
      getUserPoints,
      getUserPointsHistory
    }}>
      {children}
    </ChallengesContext.Provider>
  );
}

export function useChallenges() {
  const context = useContext(ChallengesContext);
  if (context === undefined) {
    throw new Error('useChallenges must be used within a ChallengesProvider');
  }
  return context;
}
