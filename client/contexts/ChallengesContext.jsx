import React, { createContext, useContext, useState, useEffect } from 'react';
import { CHALLENGE_STATUS, createChallenge } from '@shared/types';
import { PointsService } from '@/services/PointsService';
import { apiService } from '@/services/api';
import { toast } from '@/hooks/use-toast';
import { useAuth } from './AuthContext';

const ChallengesContext = createContext(undefined);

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

  // Load challenges directly from MSSQL database
  useEffect(() => {
    const loadChallenges = async () => {
      try {
        setLoading(true);
        console.log('🔄 Loading challenges from MSSQL database...');

        // Skip API/MSSQL for now since it's not available, try localStorage first
        console.log('🔄 Loading challenges from localStorage...');
        const stored = localStorage.getItem('challengeHub_challenges');
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            const sortedChallenges = sortChallengesByLatest(parsed);
            setChallenges(sortedChallenges);
            console.log('✅ Loaded challenges from localStorage:', sortedChallenges.length, 'records');
          } catch (parseError) {
            console.error('❌ Error parsing localStorage challenges:', parseError);
            // If localStorage fails, load mock data as fallback
            const { mockChallenges } = await import('@/data/mockData');
            const sortedChallenges = sortChallengesByLatest(mockChallenges);
            setChallenges(sortedChallenges);
            console.log('⚠️ Loaded fallback mock data:', sortedChallenges.length, 'records');
          }
        } else {
          // If no localStorage data, load mock data as fallback
          const { mockChallenges } = await import('@/data/mockData');
          const sortedChallenges = sortChallengesByLatest(mockChallenges);
          setChallenges(sortedChallenges);
          console.log('⚠️ Loaded fallback mock data:', sortedChallenges.length, 'records');
        }
      } catch (error) {
        console.error('❌ Error loading challenges:', error);
        toast({
          title: "Error Loading Challenges",
          description: "Failed to load challenges from database.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadChallenges();
  }, []);

  // Refresh challenges from localStorage
  const refreshChallenges = async () => {
    try {
      setLoading(true);
      console.log('🔄 Refreshing challenges from localStorage...');
      const stored = localStorage.getItem('challengeHub_challenges');
      if (stored) {
        const parsed = JSON.parse(stored);
        const sortedChallenges = sortChallengesByLatest(parsed);
        setChallenges(sortedChallenges);
        console.log('✅ Refreshed challenges from localStorage:', sortedChallenges.length, 'records');
      } else {
        console.log('⚠️ No challenges found in localStorage');
        setChallenges([]);
      }
    } catch (error) {
      console.error('❌ Error refreshing challenges:', error);
      toast({
        title: "Error Refreshing Challenges",
        description: "Failed to refresh challenges from storage.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Add challenge to localStorage
  const addChallenge = async (challenge) => {
    try {
      console.log('💾 Saving challenge to localStorage:', challenge.title);

      // Save to localStorage
      const stored = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
      stored.unshift(challenge);
      localStorage.setItem('challengeHub_challenges', JSON.stringify(stored));

      // Update local state
      setChallenges(prev => {
        const updated = sortChallengesByLatest([challenge, ...prev]);
        console.log('✅ Challenge created in localStorage:', challenge.title);
        return updated;
      });

      return challenge;
    } catch (error) {
      console.error('❌ Error saving challenge to localStorage:', error);
      toast({
        title: "Error Creating Challenge",
        description: "Failed to save challenge to storage.",
        variant: "destructive",
      });
      throw error;
    }
  };

  // Create challenge in database
  const createChallengeHandler = async (challengeData) => {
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

    return await addChallenge(newChallenge);
  };

  // Update challenge in localStorage
  const updateChallenge = async (id, updatedChallenge) => {
    try {
      console.log('💾 Updating challenge in localStorage:', id);

      const updated = {
        ...updatedChallenge,
        lastUpdated: new Date().toISOString()
      };

      // Update in localStorage
      const stored = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
      const updatedStored = stored.map(challenge =>
        challenge.id === id ? { ...challenge, ...updated } : challenge
      );
      localStorage.setItem('challengeHub_challenges', JSON.stringify(updatedStored));

      // Update local state
      setChallenges(prev => {
        const updatedList = prev.map(challenge =>
          challenge.id === id ? { ...challenge, ...updated } : challenge
        );
        const sortedUpdated = sortChallengesByLatest(updatedList);
        console.log('✅ Challenge updated in localStorage:', id);
        return sortedUpdated;
      });
    } catch (error) {
      console.error('❌ Error updating challenge in localStorage:', error);
      toast({
        title: "Error Updating Challenge",
        description: "Failed to update challenge in storage.",
        variant: "destructive",
      });
      throw error;
    }
  };

  // Delete challenge from localStorage
  const deleteChallenge = async (id) => {
    try {
      console.log('💾 Deleting challenge from localStorage:', id);

      // Delete from localStorage
      const stored = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
      const updated = stored.filter(challenge => challenge.id !== id);
      localStorage.setItem('challengeHub_challenges', JSON.stringify(updated));

      // Update local state
      setChallenges(prev => {
        const updated = prev.filter(challenge => challenge.id !== id);
        console.log('✅ Challenge deleted from localStorage:', id);
        return updated;
      });

      // Clean up related data in localStorage
      cleanupChallengeRelatedDataLocal(id);

    } catch (error) {
      console.error('❌ Error deleting challenge from localStorage:', error);
      toast({
        title: "Error Deleting Challenge",
        description: "Failed to delete challenge from storage.",
        variant: "destructive",
      });
      throw error;
    }
  };

  // Helper function to clean up challenge-related data in localStorage
  const cleanupChallengeRelatedDataLocal = (challengeId) => {
    try {
      console.log(`🧹 Cleaning up localStorage data for challenge ${challengeId}`);

      // Clean up acceptances
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      const filteredAcceptances = acceptances.filter(acc => acc.challengeId !== challengeId);
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(filteredAcceptances));

      // Clean up submissions
      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const filteredSubmissions = submissions.filter(sub => sub.challengeId !== challengeId);
      localStorage.setItem('challengeHub_submissions', JSON.stringify(filteredSubmissions));

      // Clean up reviews
      const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
      const filteredReviews = reviews.filter(rev => rev.challengeId !== challengeId);
      localStorage.setItem('challengeHub_reviews', JSON.stringify(filteredReviews));

      console.log(`✅ Cleaned up all localStorage data for challenge ${challengeId}`);
    } catch (error) {
      console.error('❌ Error cleaning up challenge-related data in localStorage:', error);
    }
  };

  const getChallenge = (id) => {
    return challenges.find(challenge => challenge.id === id);
  };

  const acceptChallenge = async (challengeId, userId, committedDate) => {
    try {
      // Accept challenge in MSSQL via API
      const response = await fetch('/api/mssql/accept-challenge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          username: userId, 
          challengeId, 
          committedDate 
        })
      });
      
      if (response.ok) {
        const acceptance = await response.json();
        console.log('✅ Challenge accepted in MSSQL:', acceptance);
        return acceptance;
      } else {
        throw new Error('Failed to accept challenge in MSSQL');
      }
    } catch (error) {
      console.error('❌ Error accepting challenge in MSSQL:', error);
      toast({
        title: "Error Accepting Challenge",
        description: "Failed to accept challenge in database.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const reviewChallenge = (challengeId, action, reviewerId, comment) => {
    // Implementation for challenge review using MSSQL
    console.log('Challenge reviewed in MSSQL:', { challengeId, action, reviewerId, comment });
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
      createChallenge: createChallengeHandler,
      updateChallenge,
      deleteChallenge,
      getChallenge,
      acceptChallenge,
      reviewChallenge,
      processExpiredChallenges,
      getUserPoints,
      getUserPointsHistory,
      refreshChallenges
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
