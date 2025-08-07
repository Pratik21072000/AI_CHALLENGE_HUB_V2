import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import stateSynchronizer from '@/utils/stateSynchronizer';
import { ensureCleanAcceptanceState, debugAcceptanceState } from '@/utils/ensureCleanAcceptanceState';

const ChallengeAcceptanceContext = createContext(undefined);

export function ChallengeAcceptanceProvider({ children }) {
  const [acceptances, setAcceptances] = useState([]);
  const { user } = useAuth();

  // Load acceptances from localStorage on mount
  useEffect(() => {
    const loadAcceptances = () => {
      try {
        const stored = localStorage.getItem('challengeHub_acceptances');
        if (stored) {
          const parsed = JSON.parse(stored);
          setAcceptances(parsed);
          console.log('✅ Loaded acceptances from localStorage:', parsed.length, 'records');
        }
      } catch (error) {
        console.error('❌ Error loading acceptances:', error);
      }
    };

    loadAcceptances();
  }, []);

  // Save acceptances to localStorage whenever they change
  useEffect(() => {
    if (acceptances.length >= 0) {
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(acceptances));
    }
  }, [acceptances]);

  const acceptChallenge = async (challengeId, committedDate) => {
    if (!user) {
      console.error('❌ No user logged in');
      return false;
    }

    try {
      const acceptance = {
        id: `acc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        username: user.username,
        challengeId,
        status: 'Accepted',
        committedDate,
        acceptedAt: new Date().toISOString()
      };

      setAcceptances(prev => [...prev, acceptance]);
      console.log('✅ Challenge accepted:', acceptance);
      return true;
    } catch (error) {
      console.error('❌ Error accepting challenge:', error);
      return false;
    }
  };

  const withdrawChallenge = (challengeId) => {
    if (!user) {
      console.error('❌ No user logged in');
      return false;
    }

    try {
      setAcceptances(prev => 
        prev.filter(acc => !(acc.challengeId === challengeId && acc.username === user.username))
      );
      console.log('✅ Challenge withdrawn:', challengeId);
      return true;
    } catch (error) {
      console.error('❌ Error withdrawing challenge:', error);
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

  const refreshAcceptances = () => {
    // Force reload acceptances from localStorage
    try {
      const stored = localStorage.getItem('challengeHub_acceptances');
      if (stored) {
        const parsed = JSON.parse(stored);
        setAcceptances(parsed);
        console.log('✅ Refreshed acceptances from localStorage:', parsed.length, 'records');
      }
    } catch (error) {
      console.error('❌ Error refreshing acceptances:', error);
    }
  };

  const value = {
    acceptances,
    acceptChallenge,
    withdrawChallenge,
    getUserActiveChallenge,
    getUserAcceptedChallenges,
    getChallengeAcceptances,
    isUserAccepted,
    refreshAcceptances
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
