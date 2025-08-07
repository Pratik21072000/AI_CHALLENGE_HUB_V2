import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const ChallengeAcceptanceContext = createContext(undefined);

export function ChallengeAcceptanceProvider({ children }) {
  const [acceptances, setAcceptances] = useState([]);
  const { user } = useAuth();

  // Load acceptances from MSSQL database
  useEffect(() => {
    const loadAcceptances = async () => {
      if (!user) return;
      
      try {
        console.log('🔄 Loading acceptances from MSSQL database...');
        const response = await fetch(`/api/mssql/acceptances/${user.username}`);
        if (response.ok) {
          const data = await response.json();
          setAcceptances(data);
          console.log('✅ Loaded acceptances from MSSQL:', data.length, 'records');
        } else {
          console.error('❌ Failed to load acceptances from MSSQL:', response.status);
          setAcceptances([]);
        }
      } catch (error) {
        console.error('❌ Error loading acceptances from MSSQL:', error);
        setAcceptances([]);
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
      console.log('🔄 Accepting challenge in MSSQL database...');
      const response = await fetch('/api/mssql/accept-challenge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: user.username,
          challengeId,
          committedDate
        })
      });

      if (response.ok) {
        const acceptance = await response.json();
        setAcceptances(prev => [...prev, acceptance]);
        console.log('✅ Challenge accepted in MSSQL:', acceptance);
        return true;
      } else {
        const error = await response.json();
        console.error('❌ Failed to accept challenge in MSSQL:', error);
        return false;
      }
    } catch (error) {
      console.error('❌ Error accepting challenge in MSSQL:', error);
      return false;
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

  const refreshAcceptances = async () => {
    if (!user) return;
    
    try {
      console.log('🔄 Refreshing acceptances from MSSQL database...');
      const response = await fetch(`/api/mssql/acceptances/${user.username}`);
      if (response.ok) {
        const data = await response.json();
        setAcceptances(data);
        console.log('✅ Refreshed acceptances from MSSQL:', data.length, 'records');
      } else {
        console.error('❌ Failed to refresh acceptances from MSSQL');
      }
    } catch (error) {
      console.error('❌ Error refreshing acceptances from MSSQL:', error);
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
