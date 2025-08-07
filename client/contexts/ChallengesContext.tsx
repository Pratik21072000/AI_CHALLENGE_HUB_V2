import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Challenge, ChallengeStatus, UserPointsRecord } from '@shared/types';
import { PointsService } from '@/services/PointsService';
import { apiService } from '@/services/api';
import { toast } from '@/hooks/use-toast';
import { useAuth } from './AuthContext';

interface ChallengeFormData {
  title: string;
  description: string;
  expectedOutcome: string;
  techStack: string[];
  points: number;
  penaltyPoints?: number;
  attachments?: string[];
}

interface ChallengesContextType {
  challenges: Challenge[];
  loading: boolean;
  addChallenge: (challenge: Challenge) => void;
  createChallenge: (challengeData: ChallengeFormData) => void;
  updateChallenge: (id: string, updatedChallenge: Partial<Challenge>) => void;
  deleteChallenge: (id: string) => void;
  getChallenge: (id: string) => Challenge | undefined;
  acceptChallenge: (challengeId: string, userId: string, committedDate: string) => void;
  reviewChallenge: (challengeId: string, action: 'Approved' | 'Rejected' | 'Needs Rework', reviewerId: string, comment?: string) => UserPointsRecord | null;
  processExpiredChallenges: () => UserPointsRecord[];
  getUserPoints: (userId: string) => number;
  getUserPointsHistory: (userId: string) => UserPointsRecord[];
}

const ChallengesContext = createContext<ChallengesContextType | undefined>(undefined);

// Helper function to send email notifications to subscribed employees
const sendNewChallengeNotifications = async (challenge: Challenge) => {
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
    const emailPromises = subscribedUsers.map(async (username) => {
      // Simulate email sending with a mock API call
      try {
        console.log(`📧 Sending email to ${username} about challenge: ${challenge.title}`);

        // Mock email content
        const emailContent = {
          to: `${username}@company.com`,
          subject: `New Challenge Available: ${challenge.title}`,
          body: `
            Hi there!

            A new challenge has been created and is now available:

            Challenge: ${challenge.title}
            Description: ${challenge.description}
            Points: ${challenge.points}
            Deadline: ${new Date(challenge.deadline).toLocaleDateString()}

            Visit the dashboard to view details and learn more.

            Best regards,
            InnovatePlatform Team
          `
        };

        // In a real app, you would call your email service here
        // await emailService.send(emailContent);

        return { username, status: 'sent', email: emailContent.to };
      } catch (error) {
        console.error(`❌ Failed to send email to ${username}:`, error);
        return { username, status: 'failed', error };
      }
    });

    const results = await Promise.all(emailPromises);
    const successCount = results.filter(r => r.status === 'sent').length;

    console.log(`✅ Email notifications sent: ${successCount}/${subscribedUsers.length} successful`);

    // Show a toast notification to the challenge creator
    if (typeof window !== 'undefined') {
      // Use a custom event to trigger a toast since we can't directly access toast here
      window.dispatchEvent(new CustomEvent('challengeHub:emailsSent', {
        detail: { count: successCount, total: subscribedUsers.length, challengeTitle: challenge.title }
      }));
    }

  } catch (error) {
    console.error('❌ Error sending challenge notifications:', error);
  }
};

// Helper function to sort challenges by latest first
const sortChallengesByLatest = (challenges: Challenge[]): Challenge[] => {
  const sorted = [...challenges].sort((a, b) => {
    // Priority: lastUpdated > createdAt > current time (for fallback)
    const getTimestamp = (challenge: Challenge): number => {
      if (challenge.lastUpdated) {
        const lastUpdatedTime = new Date(challenge.lastUpdated).getTime();
        if (!isNaN(lastUpdatedTime)) return lastUpdatedTime;
      }
      if (challenge.createdAt) {
        const createdTime = new Date(challenge.createdAt).getTime();
        if (!isNaN(createdTime)) return createdTime;
      }
      // Fallback to current time for challenges without timestamps
      return Date.now();
    };

    const timestampA = getTimestamp(a);
    const timestampB = getTimestamp(b);

    // Sort in descending order (latest first)
    return timestampB - timestampA;
  });

  console.log('🔄 Sorted challenges by latest first:', sorted.map((c, index) => ({
    position: index + 1,
    id: c.id,
    title: c.title,
    createdAt: c.createdAt,
    lastUpdated: c.lastUpdated,
    sortTimestamp: new Date(c.lastUpdated || c.createdAt || Date.now()).toISOString()
  })));

  return sorted;
};

export function ChallengesProvider({ children }: { children: ReactNode }) {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Initialize demo subscription data if not exists and validate data integrity
  useEffect(() => {
    // First, validate data integrity
    const validateIntegrity = async () => {
      try {
        const { validateDataIntegrity } = await import('@/utils/debugAndFixState');
        validateDataIntegrity();
      } catch (error) {
        console.warn('Could not load data validation utility:', error);
      }
    };

    validateIntegrity();

    const existingSubscriptions = localStorage.getItem('challengeHub_subscriptions');
    if (!existingSubscriptions) {
      // Set up some demo subscriptions for testing
      const demoSubscriptions = {
        'employee01': true,  // John Doe is subscribed
        'employee02': false, // Lisa Thompson is not subscribed
        'employee03': true,  // Mike Chen is subscribed
        'manager01': false   // Sarah Wilson is not subscribed initially
      };
      localStorage.setItem('challengeHub_subscriptions', JSON.stringify(demoSubscriptions));
      console.log('📧 Initialized demo subscription data:', demoSubscriptions);
    }
  }, []);

  // Listen for storage events to sync across tabs/users
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === 'challengeHub_challenges' && event.newValue) {
        try {
          const updatedChallenges = JSON.parse(event.newValue);
          setChallenges(updatedChallenges);
          console.log('🔄 Challenges updated from another tab/user');
        } catch (error) {
          console.error('Error parsing challenges from storage event:', error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Simplified event listener to prevent refresh loops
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
        } catch (apiError: any) {
          console.log('⚠️ API sync failed, continuing with localStorage data');
          // Don't show error toast - we already have data displayed
        }
      } finally {
        setLoading(false);
      }
    };

    loadChallenges();
  }, []);

  // Expose reload function to window for debugging
  useEffect(() => {
    (window as any).reloadChallenges = async () => {
      console.log('🔄 Manually reloading challenges...');
      setLoading(true);

      try {
        const apiChallenges = await apiService.getAllChallenges();
        const sortedChallenges = sortChallengesByLatest(apiChallenges);
        setChallenges(sortedChallenges);
        console.log('✅ Successfully reloaded challenges from API:', sortedChallenges.length, 'records');
        toast({
          title: "Data Refreshed",
          description: "Successfully loaded latest challenge data.",
        });
      } catch (error) {
        console.error('❌ Manual reload failed:', error);
        toast({
          title: "Reload Failed",
          description: "Unable to refresh data. Check network connection.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
  }, []);

  const addChallenge = (challenge: Challenge) => {
    setChallenges(prev => {
      const updated = sortChallengesByLatest([challenge, ...prev]);
      // Save to localStorage immediately
      localStorage.setItem('challengeHub_challenges', JSON.stringify(updated));
      console.log('�� Challenge created and saved to localStorage:', challenge.title);
      return updated;
    });
  };

  const createChallenge = async (challengeData: ChallengeFormData) => {
    const now = new Date().toISOString();

    // Determine status based on user role
    const challengeStatus: ChallengeStatus = (user?.role === 'Management' || user?.role === 'Admin')
      ? 'Open'  // Managers/Admins create challenges that go live immediately
      : 'Pending Approval';  // Employees create challenges that need manager approval

    const newChallengeData = {
      id: `ch${Date.now()}`, // Generate local ID
      title: challengeData.title,
      description: challengeData.description,
      fullDescription: challengeData.description,
      expectedOutcome: challengeData.expectedOutcome,
      tags: challengeData.techStack,
      points: challengeData.points || 500,
      penaltyPoints: challengeData.penaltyPoints || 50,
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      attachments: challengeData.attachments || [],
      createdBy: user?.displayName || 'Challenge Creator',
      createdAt: now,
      lastUpdated: now,
      status: challengeStatus
    };

    // ALWAYS save to localStorage first to prevent data loss
    if (challengeStatus === 'Open' || user?.role === 'Management' || user?.role === 'Admin') {
      addChallenge(newChallengeData);
      console.log('✅ Challenge saved locally first:', newChallengeData.title);

      // Verify the save worked
      const savedChallenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
      const challengeExists = savedChallenges.some((ch: any) => ch.id === newChallengeData.id);

      if (!challengeExists) {
        console.error('❌ Challenge save verification failed - attempting recovery');
        // Force save again
        savedChallenges.unshift(newChallengeData);
        localStorage.setItem('challengeHub_challenges', JSON.stringify(savedChallenges));
      }

      // Send email notifications for live challenges
      if (challengeStatus === 'Open') {
        sendNewChallengeNotifications(newChallengeData);
      }
    }

    // Try API sync in background (don't let failure block user)
    try {
      const apiChallenge = await apiService.createChallenge(newChallengeData);
      console.log('✅ Challenge synced to API:', apiChallenge.title);

      // Update with API response if different
      if (apiChallenge.id !== newChallengeData.id) {
        updateChallenge(newChallengeData.id, { id: apiChallenge.id });
      }
    } catch (error) {
      console.warn('⚠️ Challenge saved locally but API sync failed:', error);
      // Don't throw error - challenge is already saved locally
      toast({
        title: "Challenge Created",
        description: "Challenge saved successfully (offline mode)",
        duration: 3000,
      });
    }
  };

  const updateChallenge = (id: string, updatedChallenge: Partial<Challenge>) => {
    setChallenges(prev => {
      const updated = prev.map(challenge =>
        challenge.id === id
          ? { ...challenge, ...updatedChallenge, lastUpdated: new Date().toISOString() }
          : challenge
      );
      const sorted = sortChallengesByLatest(updated);
      // Save to localStorage immediately
      localStorage.setItem('challengeHub_challenges', JSON.stringify(sorted));
      console.log('✅ Challenge updated and saved to localStorage:', id);

      // Dispatch single event for cross-role synchronization
      window.dispatchEvent(new CustomEvent('challengeHub:challengeUpdated', {
        detail: { challengeId: id, updatedChallenge }
      }));

      return sorted;
    });
  };

  // Helper function to clean up challenge-related data
  const cleanupChallengeRelatedData = (challengeId: string) => {
    try {
      // Clean up acceptances
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      const filteredAcceptances = acceptances.filter((acc: any) => acc.challengeId !== challengeId);
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(filteredAcceptances));

      // Clean up submissions
      const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
      const filteredSubmissions = submissions.filter((sub: any) => sub.challengeId !== challengeId);
      localStorage.setItem('challengeHub_submissions', JSON.stringify(filteredSubmissions));

      // Clean up reviews
      const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
      const filteredReviews = reviews.filter((rev: any) => rev.challengeId !== challengeId);
      localStorage.setItem('challengeHub_reviews', JSON.stringify(filteredReviews));

      // Clean up audit logs
      const auditLogs = JSON.parse(localStorage.getItem('challengeHub_auditLogs') || '[]');
      const filteredAuditLogs = auditLogs.filter((log: any) => log.challengeId !== challengeId);
      localStorage.setItem('challengeHub_auditLogs', JSON.stringify(filteredAuditLogs));

      console.log(`🧹 Cleaned up all data related to challenge ${challengeId}`);
    } catch (error) {
      console.error('Error cleaning up challenge-related data:', error);
    }
  };

  const deleteChallenge = (id: string) => {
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

  const acceptChallenge = (challengeId: string, userId: string, committedDate: string) => {
    updateChallenge(challengeId, {
      status: 'Accepted',
      acceptedBy: userId,
      committedDate: committedDate
    });
  };

  const reviewChallenge = (
    challengeId: string,
    action: 'Approved' | 'Rejected' | 'Needs Rework',
    reviewerId: string,
    comment?: string
  ): UserPointsRecord | null => {
    const challenge = challenges.find(c => c.id === challengeId);
    if (!challenge || !challenge.acceptedBy) {
      return null;
    }

    const userId = Array.isArray(challenge.acceptedBy)
      ? challenge.acceptedBy[0]
      : challenge.acceptedBy;

    // Calculate and award points
    const pointsRecord = PointsService.awardPoints(
      userId,
      challenge,
      action,
      challenge.submittedAt
    );

    // Update challenge with review details and awarded points
    updateChallenge(challengeId, {
      status: action,
      reviewedAt: new Date().toISOString().split('T')[0],
      reviewedBy: reviewerId,
      reviewComment: comment,
      awardedPoints: pointsRecord.points
    });

    return pointsRecord;
  };

  const processExpiredChallenges = (): UserPointsRecord[] => {
    return PointsService.processExpiredChallenges(challenges);
  };

  const getUserPoints = (userId: string): number => {
    return PointsService.getUserTotalPoints(userId);
  };

  const getUserPointsHistory = (userId: string): UserPointsRecord[] => {
    return PointsService.getUserPointsHistory(userId);
  };

  const getChallenge = (id: string) => {
    return challenges.find(challenge => challenge.id === id);
  };

  // No automatic points initialization - let demo data handle everything

  // No background jobs for demo - keep data stable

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
