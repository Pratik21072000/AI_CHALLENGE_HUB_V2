import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { apiService } from "@/services/api";

const SubmissionContext = createContext(undefined);

export function SubmissionProvider({ children }) {
  const [submissions, setSubmissions] = useState([]);
  const { user } = useAuth();

  // Load submissions from localStorage on mount
  useEffect(() => {
    const loadSubmissions = () => {
      try {
        const stored = localStorage.getItem('challengeHub_submissions');
        if (stored) {
          const parsed = JSON.parse(stored);
          setSubmissions(parsed);
          console.log('✅ Loaded submissions from localStorage:', parsed.length, 'records');
        }
      } catch (error) {
        console.error('❌ Error loading submissions:', error);
      }
    };

    loadSubmissions();
  }, []);

  // Save submissions to localStorage whenever they change
  useEffect(() => {
    if (submissions.length >= 0) {
      localStorage.setItem('challengeHub_submissions', JSON.stringify(submissions));
    }
  }, [submissions]);

  const submitSolution = async (challengeId, formData) => {
    if (!user) {
      console.error('❌ No user logged in');
      return false;
    }

    try {
      const submission = {
        id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        username: user.username,
        challengeId,
        submitted: true,
        submittedAt: new Date().toISOString(),
        shortDescription: formData.shortDescription,
        technologies: formData.technologies,
        sourceCodeUrl: formData.sourceCodeUrl,
        hostedAppUrl: formData.hostedAppUrl,
        status: 'Submitted'
      };

      setSubmissions(prev => [...prev, submission]);
      console.log('✅ Solution submitted:', submission);
      return true;
    } catch (error) {
      console.error('❌ Error submitting solution:', error);
      return false;
    }
  };

  const hasUserSubmitted = (username, challengeId) => {
    return submissions.some(sub => 
      sub.username === username && sub.challengeId === challengeId
    );
  };

  const getUserSubmission = (username, challengeId) => {
    return submissions.find(sub => 
      sub.username === username && sub.challengeId === challengeId
    ) || null;
  };

  const getUserSubmissions = (username) => {
    return submissions.filter(sub => sub.username === username);
  };

  const getChallengeSubmissions = (challengeId) => {
    return submissions.filter(sub => sub.challengeId === challengeId);
  };

  const value = {
    submissions,
    submitSolution,
    hasUserSubmitted,
    getUserSubmission,
    getUserSubmissions,
    getChallengeSubmissions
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
