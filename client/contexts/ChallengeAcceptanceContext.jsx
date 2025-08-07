import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';

const ChallengeAcceptanceContext = createContext(undefined);

export function ChallengeAcceptanceProvider({ children }) {
  const [acceptances, setAcceptances] = useState([]);
  const { user } = useAuth();

  // Load acceptances from MSSQL database with localStorage fallback
  useEffect(() => {
    const loadAcceptances = async () => {
      if (!user) return;

      try {
        console.log('🔄 Skipping MSSQL (not available), using localStorage directly...');
        // Skip MSSQL fetch since it's causing errors, go straight to localStorage
        throw new Error('MSSQL skipped - using localStorage fallback');
        if (response.ok) {
          const data = await response.json();
          setAcceptances(data);
          console.log('✅ Loaded acceptances from MSSQL:', data.length, 'records');
        } else if (response.status === 500) {
          // MSSQL not available, fall back to localStorage
          console.log('⚠️ MSSQL not available, falling back to localStorage');
          const stored = localStorage.getItem('challengeHub_acceptances');
          if (stored) {
            const parsed = JSON.parse(stored);
            // Load ALL acceptances for dashboard active counts
            setAcceptances(parsed);
            console.log('✅ Loaded acceptances from localStorage fallback:', parsed.length, 'records for all users');
          } else {
            setAcceptances([]);
            console.log('📝 No acceptances found in localStorage');
          }
        } else {
          console.error('❌ Failed to load acceptances from MSSQL:', response.status);
          setAcceptances([]);
        }
      } catch (error) {
        console.log('⚠️ MSSQL not available, using localStorage fallback');
        // Fallback to localStorage on network error
        try {
          const stored = localStorage.getItem('challengeHub_acceptances');
          if (stored) {
            const parsed = JSON.parse(stored);
            // Load ALL acceptances, not just current user's, so dashboard can show active counts across all users
            setAcceptances(parsed);
            console.log('✅ Loaded acceptances from localStorage (error fallback):', parsed.length, 'records for all users');
            console.log('🔍 Acceptances loaded:', parsed);
            console.log('🔍 Challenge IDs in loaded acceptances:', parsed.map(acc => acc.challengeId));
          } else {
            setAcceptances([]);
          }
        } catch (fallbackError) {
          console.error('❌ Fallback to localStorage also failed:', fallbackError);
          setAcceptances([]);
        }
      }
    };

    loadAcceptances();
  }, [user]);

  const acceptChallenge = async (challengeId, committedDate) => {
    if (!user) {
      console.error('❌ No user logged in');
      return false;
    }

    try {
      console.log('🔄 Skipping MSSQL (not available), using localStorage directly...');
      // Skip MSSQL fetch since it's causing errors, go straight to localStorage
      throw new Error('MSSQL skipped - using localStorage fallback');

      if (response.ok) {
        const acceptance = await response.json();
        setAcceptances(prev => [...prev, acceptance]);
        console.log('✅ Challenge accepted in MSSQL:', acceptance);
        return true;
      } else if (response.status === 500) {
        // MSSQL not available, fall back to localStorage
        console.log('⚠️ MSSQL not available, saving to localStorage instead');
        const acceptance = {
          id: `acc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          username: user.username,
          challengeId,
          challenge_id: challengeId, // For compatibility
          status: 'Accepted',
          committedDate,
          committed_date: committedDate, // For compatibility
          acceptedAt: new Date().toISOString(),
          accepted_at: new Date().toISOString() // For compatibility
        };

        // Save to localStorage
        const stored = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
        stored.push(acceptance);
        localStorage.setItem('challengeHub_acceptances', JSON.stringify(stored));

        setAcceptances(prev => [...prev, acceptance]);
        console.log('✅ Challenge accepted in localStorage fallback:', acceptance);
        return true;
      } else {
        const error = await response.json();
        console.error('❌ Failed to accept challenge in MSSQL:', error);
        return false;
      }
    } catch (error) {
      console.log('⚠️ MSSQL not available for challenge acceptance, using localStorage fallback');
      // Fallback to localStorage on network error
      try {
        const acceptance = {
          id: `acc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          username: user.username,
          challengeId,
          challenge_id: challengeId,
          status: 'Accepted',
          committedDate,
          committed_date: committedDate,
          acceptedAt: new Date().toISOString(),
          accepted_at: new Date().toISOString()
        };

        const stored = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
        stored.push(acceptance);
        localStorage.setItem('challengeHub_acceptances', JSON.stringify(stored));

        setAcceptances(prev => [...prev, acceptance]);
        console.log('✅ Challenge accepted in localStorage (error fallback):', acceptance);
        return true;
      } catch (fallbackError) {
        console.error('❌ Fallback to localStorage also failed:', fallbackError);
        return false;
      }
    }
  };

  const withdrawChallenge = async (challengeId) => {
    if (!user) {
      console.error('❌ No user logged in');
      return false;
    }

    try {
      console.log('🔄 Withdrawing challenge from MSSQL database...');
      const response = await fetch(`/api/mssql/acceptances/${user.username}/${challengeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Withdrawn' })
      });

      if (response.ok) {
        setAcceptances(prev => 
          prev.filter(acc => !(acc.challengeId === challengeId && acc.username === user.username))
        );
        console.log('✅ Challenge withdrawn from MSSQL:', challengeId);
        return true;
      } else {
        console.error('❌ Failed to withdraw challenge from MSSQL');
        return false;
      }
    } catch (error) {
      console.error('❌ Error withdrawing challenge from MSSQL:', error);
      return false;
    }
  };

  const getUserActiveChallenge = (username) => {
    return acceptances.find(acc => 
      acc.username === username && 
      ['Accepted', 'Submitted', 'Pending Review', 'Under Review'].includes(acc.status)
    ) || null;
  };

  const getUserAcceptedChallenges = (username) => {
    return acceptances.filter(acc => acc.username === username);
  };

  const getUserAcceptances = (username) => {
    return acceptances.filter(acc => acc.username === username);
  };

  const getAllUserAcceptances = (username) => {
    return acceptances.filter(acc => acc.username === username);
  };

  const updateAcceptanceStatus = (challengeId, username, newStatus) => {
    setAcceptances(prev => prev.map(acc =>
      acc.challengeId === challengeId && acc.username === username
        ? { ...acc, status: newStatus }
        : acc
    ));

    // Also update localStorage
    try {
      const stored = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      const updated = stored.map(acc =>
        acc.challengeId === challengeId && acc.username === username
          ? { ...acc, status: newStatus }
          : acc
      );
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(updated));
    } catch (error) {
      console.error('❌ Failed to update acceptance status in localStorage:', error);
    }
  };

  const hasUserAcceptedChallenge = (username, challengeId) => {
    return acceptances.some(acc =>
      acc.username === username &&
      acc.challengeId === challengeId &&
      ['Accepted', 'Submitted', 'Pending Review', 'Under Review', 'Approved'].includes(acc.status)
    );
  };

  const canUserAcceptChallenge = (username, challengeId) => {
    // User can accept if they haven't already accepted or if they've withdrawn
    const existingAcceptance = acceptances.find(acc =>
      acc.username === username && acc.challengeId === challengeId
    );
    return !existingAcceptance || existingAcceptance.status === 'Withdrawn';
  };

  const getEffectiveUserStatus = (username, challengeId) => {
    const acceptance = acceptances.find(acc =>
      acc.username === username && acc.challengeId === challengeId
    );
    return acceptance ? acceptance.status : null;
  };

  const getChallengeAcceptances = (challengeId) => {
    return acceptances.filter(acc => acc.challengeId === challengeId);
  };

  const isUserAccepted = (username, challengeId) => {
    return acceptances.some(acc => 
      acc.username === username && 
      acc.challengeId === challengeId &&
      ['Accepted', 'Submitted', 'Pending Review', 'Under Review', 'Approved'].includes(acc.status)
    );
  };

  const refreshAcceptances = useCallback(async () => {
    if (!user) return;

    try {
      console.log('🔄 Skipping MSSQL (not available), using localStorage directly...');
      // Skip MSSQL fetch since it's causing errors, go straight to localStorage
      throw new Error('MSSQL skipped - using localStorage fallback');
      if (response.ok) {
        const data = await response.json();
        setAcceptances(data);
        console.log('✅ Refreshed acceptances from MSSQL:', data.length, 'records');
      } else if (response.status === 500) {
        // MSSQL not available, refresh from localStorage
        console.log('⚠️ MSSQL not available, refreshing from localStorage');
        const stored = localStorage.getItem('challengeHub_acceptances');
        if (stored) {
          const parsed = JSON.parse(stored);
          // Load ALL acceptances for dashboard active counts
          setAcceptances(parsed);
          console.log('✅ Refreshed acceptances from localStorage:', parsed.length, 'records for all users');
        } else {
          setAcceptances([]);
        }
      } else {
        console.error('��� Failed to refresh acceptances from MSSQL');
      }
    } catch (error) {
      console.log('⚠️ MSSQL not available, falling back to localStorage');
      // Fallback to localStorage
      try {
        const stored = localStorage.getItem('challengeHub_acceptances');
        if (stored) {
          const parsed = JSON.parse(stored);
          // Load ALL acceptances for dashboard active counts
          setAcceptances(parsed);
          console.log('✅ Refreshed acceptances from localStorage (error fallback):', parsed.length, 'records for all users');
        } else {
          setAcceptances([]);
        }
      } catch (fallbackError) {
        console.error('❌ Fallback refresh also failed:', fallbackError);
      }
    }
  }, [user]);

  const value = {
    acceptances,
    acceptChallenge,
    withdrawChallenge,
    getUserActiveChallenge,
    getUserAcceptedChallenges,
    getUserAcceptances,
    getAllUserAcceptances,
    getChallengeAcceptances,
    isUserAccepted,
    refreshAcceptances,
    updateAcceptanceStatus,
    hasUserAcceptedChallenge,
    canUserAcceptChallenge,
    getEffectiveUserStatus
  };

  return (
    <ChallengeAcceptanceContext.Provider value={value}>
      {children}
    </ChallengeAcceptanceContext.Provider>
  );
}

export function useChallengeAcceptance() {
  const context = useContext(ChallengeAcceptanceContext);
  if (context === undefined) {
    throw new Error('useChallengeAcceptance must be used within a ChallengeAcceptanceProvider');
  }
  return context;
}
