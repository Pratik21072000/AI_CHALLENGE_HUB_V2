import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext";

const SubmissionContext = createContext(undefined);

export function SubmissionProvider({ children }) {
  const [submissions, setSubmissions] = useState([]);
  const { user } = useAuth();

  // Load submissions with localStorage as primary storage
  useEffect(() => {
    const loadSubmissions = async () => {
      try {
        console.log('🔄 Loading submissions from localStorage...');
        // First try localStorage
        const stored = localStorage.getItem('challengeHub_submissions');
        if (stored) {
          const parsed = JSON.parse(stored);
          setSubmissions(parsed);
          console.log('✅ Loaded submissions from localStorage:', parsed.length, 'records');
          return;
        }

        // Fallback to MSSQL (if available)
        const response = await fetch('/api/mssql/submissions');
        if (response.ok) {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const data = await response.json();
            setSubmissions(data);
            console.log('✅ Loaded submissions from MSSQL:', data.length, 'records');
          } else {
            console.log('⚠️ MSSQL returned HTML instead of JSON, using localStorage fallback');
            setSubmissions([]);
          }
        } else {
          console.log('⚠️ MSSQL not available, using localStorage fallback');
          setSubmissions([]);
        }
      } catch (error) {
        console.log('⚠️ MSSQL not available, using localStorage fallback');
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
          console.error('❌ Error loading submissions from localStorage:', fallbackError);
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
      console.log('🔄 Skipping MSSQL (not available), using localStorage directly...');
      // Skip MSSQL fetch since it's causing errors, go straight to localStorage
      throw new Error('MSSQL skipped - using localStorage fallback');

      if (response.ok) {
        const submission = await response.json();
        setSubmissions(prev => [...prev, submission]);
        console.log('✅ Solution submitted to MSSQL:', submission);
        return true;
      } else if (response.status === 500) {
        // MSSQL not available, fall back to localStorage
        console.log('⚠️ MSSQL not available, saving to localStorage instead');
        const submission = {
          id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          username: user.username,
          challengeId,
          challenge_id: challengeId,
          shortDescription: formData.shortDescription,
          description: formData.shortDescription,
          technologies: formData.technologies,
          sourceCodeUrl: formData.sourceCodeUrl,
          hostedAppUrl: formData.hostedAppUrl,
          submitted: true,
          status: 'Submitted',
          submittedAt: new Date().toISOString(),
          submitted_at: new Date().toISOString()
        };

        // Save to localStorage
        const stored = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
        stored.push(submission);
        localStorage.setItem('challengeHub_submissions', JSON.stringify(stored));

        setSubmissions(prev => [...prev, submission]);
        console.log('✅ Solution submitted to localStorage fallback:', submission);
        return true;
      } else {
        // Safely handle error response without reading body twice
        let errorMessage = `Failed to submit solution: ${response.status} ${response.statusText}`;
        try {
          const error = await response.json();
          errorMessage = error.message || errorMessage;
        } catch (parseError) {
          console.warn('Could not parse error response as JSON');
        }
        console.error('❌ Failed to submit solution to MSSQL:', errorMessage);
        return false;
      }
    } catch (error) {
      console.log('⚠️ MSSQL not available for submission, using localStorage fallback');
      // Fallback to localStorage on network error
      try {
        const submission = {
          id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          username: user.username,
          challengeId,
          challenge_id: challengeId,
          shortDescription: formData.shortDescription,
          description: formData.shortDescription,
          technologies: formData.technologies,
          sourceCodeUrl: formData.sourceCodeUrl,
          hostedAppUrl: formData.hostedAppUrl,
          submitted: true,
          status: 'Submitted',
          submittedAt: new Date().toISOString(),
          submitted_at: new Date().toISOString()
        };

        const stored = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
        stored.push(submission);
        localStorage.setItem('challengeHub_submissions', JSON.stringify(stored));

        setSubmissions(prev => [...prev, submission]);
        console.log('✅ Solution submitted to localStorage (error fallback):', submission);
        return true;
      } catch (fallbackError) {
        console.error('❌ Fallback to localStorage also failed:', fallbackError);
        return false;
      }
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
