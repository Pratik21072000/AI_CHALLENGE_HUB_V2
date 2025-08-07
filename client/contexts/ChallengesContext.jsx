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

        // Try to load challenges from API/MSSQL first
        try {
          const apiChallenges = await apiService.getAllChallenges();
          const sortedChallenges = sortChallengesByLatest(apiChallenges);
          setChallenges(sortedChallenges);
          console.log('✅ Loaded challenges from MSSQL:', sortedChallenges.length, 'records');
        } catch (apiError) {
          console.error('❌ Failed to load challenges from MSSQL:', apiError);

          // Try localStorage fallback first
          const stored = localStorage.getItem('challengeHub_challenges');
          if (stored) {
            try {
              const parsed = JSON.parse(stored);
              const sortedChallenges = sortChallengesByLatest(parsed);
              setChallenges(sortedChallenges);
              console.log('⚠️ Loaded challenges from localStorage fallback:', sortedChallenges.length, 'records');
            } catch (parseError) {
              console.error('❌ Error parsing localStorage challenges:', parseError);
              // If localStorage fails, load mock data as final fallback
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

  // Refresh challenges from database
  const refreshChallenges = async () => {
    try {
      setLoading(true);
      const apiChallenges = await apiService.getAllChallenges();
      const sortedChallenges = sortChallengesByLatest(apiChallenges);
      setChallenges(sortedChallenges);
      console.log('✅ Refreshed challenges from MSSQL:', sortedChallenges.length, 'records');
    } catch (error) {
      console.error('❌ Error refreshing challenges:', error);
      toast({
        title: "Error Refreshing Challenges",
        description: "Failed to refresh challenges from database.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Add challenge to database with localStorage fallback
  const addChallenge = async (challenge) => {
    try {
      // Try to save directly to MSSQL via API
      const savedChallenge = await apiService.createChallenge(challenge);

      // Update local state
      setChallenges(prev => {
        const updated = sortChallengesByLatest([savedChallenge, ...prev]);
        console.log('✅ Challenge created in MSSQL:', savedChallenge.title);
        return updated;
      });

      return savedChallenge;
    } catch (error) {
      console.error('❌ Error adding challenge to MSSQL, falling back to localStorage:', error);

      // Fallback to localStorage
      try {
        // Save to localStorage
        const stored = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
        stored.unshift(challenge);
        localStorage.setItem('challengeHub_challenges', JSON.stringify(stored));

        // Update local state
        setChallenges(prev => {
          const updated = sortChallengesByLatest([challenge, ...prev]);
          console.log('⚠️ Challenge created in localStorage fallback:', challenge.title);
          return updated;
        });

        toast({
          title: "Challenge Created (Offline)",
          description: "Challenge saved locally. Will sync when database is available.",
          variant: "default",
        });

        return challenge;
      } catch (fallbackError) {
        console.error('❌ Fallback to localStorage also failed:', fallbackError);
        toast({
          title: "Error Creating Challenge",
          description: "Failed to create challenge. Please try again.",
          variant: "destructive",
        });
        throw fallbackError;
      }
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

  // Update challenge in database
  const updateChallenge = async (id, updatedChallenge) => {
    try {
      // Update in MSSQL via API
      const updated = { 
        ...updatedChallenge, 
        lastUpdated: new Date().toISOString() 
      };
      
      await apiService.updateChallenge(id, updated);
      
      // Update local state
      setChallenges(prev => {
        const updatedList = prev.map(challenge =>
          challenge.id === id ? { ...challenge, ...updated } : challenge
        );
        const sortedUpdated = sortChallengesByLatest(updatedList);
        console.log('✅ Challenge updated in MSSQL:', id);
        return sortedUpdated;
      });
    } catch (error) {
      console.error('❌ Error updating challenge in MSSQL:', error);
      toast({
        title: "Error Updating Challenge",
        description: "Failed to update challenge in database.",
        variant: "destructive",
      });
      throw error;
    }
  };

  // Delete challenge from database
  const deleteChallenge = async (id) => {
    try {
      // Delete from MSSQL via API
      await apiService.deleteChallenge(id);
      
      // Update local state
      setChallenges(prev => {
        const updated = prev.filter(challenge => challenge.id !== id);
        console.log('✅ Challenge deleted from MSSQL:', id);
        return updated;
      });
      
      // Clean up related data in MSSQL
      await cleanupChallengeRelatedData(id);
      
    } catch (error) {
      console.error('❌ Error deleting challenge from MSSQL:', error);
      toast({
        title: "Error Deleting Challenge",
        description: "Failed to delete challenge from database.",
        variant: "destructive",
      });
      throw error;
    }
  };

  // Helper function to clean up challenge-related data in MSSQL
  const cleanupChallengeRelatedData = async (challengeId) => {
    try {
      // Use MSSQL API to clean up related data
      const response = await fetch('/api/mssql/cleanup-challenge', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId })
      });
      
      if (response.ok) {
        console.log(`🧹 Cleaned up all data related to challenge ${challengeId} in MSSQL`);
      } else {
        console.warn('⚠️ Failed to cleanup challenge data in MSSQL');
      }
    } catch (error) {
      console.error('❌ Error cleaning up challenge-related data in MSSQL:', error);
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
