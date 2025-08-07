import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext";

const SubmissionContext = createContext(undefined);

export function SubmissionProvider({ children }) {
  const [submissions, setSubmissions] = useState([]);
  const { user } = useAuth();

  // Load submissions from MSSQL database
  useEffect(() => {
    const loadSubmissions = async () => {
      try {
        console.log('🔄 Loading submissions from MSSQL database...');
        const response = await fetch('/api/mssql/submissions');
        if (response.ok) {
          const data = await response.json();
          setSubmissions(data);
          console.log('✅ Loaded submissions from MSSQL:', data.length, 'records');
        } else if (response.status === 500) {
          // MSSQL not available, fall back to localStorage
          console.log('⚠️ MSSQL not available, falling back to localStorage');
          const stored = localStorage.getItem('challengeHub_submissions');
          if (stored) {
            const parsed = JSON.parse(stored);
            setSubmissions(parsed);
            console.log('✅ Loaded submissions from localStorage fallback:', parsed.length, 'records');
          } else {
            setSubmissions([]);
          }
        } else {
          console.error('❌ Failed to load submissions from MSSQL:', response.status);
          setSubmissions([]);
        }
      } catch (error) {
        console.error('❌ Error loading submissions, falling back to localStorage:', error);
        // Fallback to localStorage
        try {
          const stored = localStorage.getItem('challengeHub_submissions');
          if (stored) {
            const parsed = JSON.parse(stored);
            setSubmissions(parsed);
            console.log('✅ Loaded submissions from localStorage (error fallback):', parsed.length, 'records');
          } else {
            setSubmissions([]);
          }
        } catch (fallbackError) {
          setSubmissions([]);
        }
      }
    };

    loadSubmissions();
  }, []);

  const submitSolution = async (challengeId, formData) => {
    if (!user) {
      console.error('❌ No user logged in');
      return false;
    }

    try {
      console.log('🔄 Submitting solution to MSSQL database...');
      const response = await fetch('/api/mssql/submit-solution', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: user.username,
          challengeId,
          description: formData.shortDescription,
          technologies: formData.technologies,
          sourceCodeUrl: formData.sourceCodeUrl,
          hostedAppUrl: formData.hostedAppUrl
        })
      });

      if (response.ok) {
        const submission = await response.json();
        setSubmissions(prev => [...prev, submission]);
        console.log('✅ Solution submitted to MSSQL:', submission);
        return true;
      } else {
        const error = await response.json();
        console.error('❌ Failed to submit solution to MSSQL:', error);
        return false;
      }
    } catch (error) {
      console.error('❌ Error submitting solution to MSSQL:', error);
      return false;
    }
  };

  const hasUserSubmitted = (username, challengeId) => {
    return submissions.some(sub => 
      sub.username === username && sub.challenge_id === challengeId
    );
  };

  const getUserSubmission = (username, challengeId) => {
    return submissions.find(sub => 
      sub.username === username && sub.challenge_id === challengeId
    ) || null;
  };

  const getUserSubmissions = (username) => {
    return submissions.filter(sub => sub.username === username);
  };

  const getChallengeSubmissions = (challengeId) => {
    return submissions.filter(sub => sub.challenge_id === challengeId);
  };

  const refreshSubmissions = async () => {
    try {
      console.log('🔄 Refreshing submissions from MSSQL database...');
      const response = await fetch('/api/mssql/submissions');
      if (response.ok) {
        const data = await response.json();
        setSubmissions(data);
        console.log('✅ Refreshed submissions from MSSQL:', data.length, 'records');
      } else {
        console.error('❌ Failed to refresh submissions from MSSQL');
      }
    } catch (error) {
      console.error('❌ Error refreshing submissions from MSSQL:', error);
    }
  };

  const value = {
    submissions,
    submitSolution,
    hasUserSubmitted,
    getUserSubmission,
    getUserSubmissions,
    getChallengeSubmissions,
    refreshSubmissions
  };

  return (
    <SubmissionContext.Provider value={value}>
      {children}
    </SubmissionContext.Provider>
  );
}

export function useSubmission() {
  const context = useContext(SubmissionContext);
  if (context === undefined) {
    throw new Error('useSubmission must be used within a SubmissionProvider');
  }
  return context;
}
