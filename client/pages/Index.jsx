import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Search,
  Calendar,
  Trophy,
  Users,
  User,
  ThumbsUp,
  Edit,
  Star,
  Award,
  Eye,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  XCircle,
  Trash2,
  Flame,
  FileText,
  Clock,
} from "lucide-react";
import Layout from "@/components/Layout";
import CreateChallengeDialog from "@/components/CreateChallengeDialog";
import EditChallengeDialog from "@/components/EditChallengeDialog";
import ChallengeAcceptanceDialog from "@/components/ChallengeAcceptanceDialog";
import { useChallenges } from "@/contexts/ChallengesContext";
import { useChallengeAcceptance } from "@/contexts/ChallengeAcceptanceContext";
import { useAuth } from "@/contexts/AuthContext";
import { useSubmission } from "@/contexts/SubmissionContext";
import { useSubmissionReview } from "@/contexts/SubmissionReviewContext";
import { useChallengeStatus } from "@/hooks/useChallengeStatus";
import { toast } from "@/hooks/use-toast";
import "@/utils/clearStuckChallenge";
import "@/utils/debugChallenges";
import { scoringService } from "@/services/scoringService";
import {
  debugDashboardState,
  fixCommonStateIssues,
} from "@/utils/stateDebugger";
import { fixChallengeSubmissionFlow } from "@/utils/challengeFlowFixer";
import { nuclearStateFix, validateSystemHealth } from "@/utils/nuclearStateFix";
import {
  fixPointsSystemRendering,
  createSamplePointsData,
} from "@/utils/pointsSystemFixer";
import { refreshChallengeStatus } from "@/utils/refreshChallengeStatus";
import { ensureDataConsistency } from "@/utils/ensureDataConsistency";
import { cleanAllWithdrawnData } from "@/utils/ensureCleanAcceptanceState";

export default function Index() {
  const { challenges, createChallenge, updateChallenge, deleteChallenge } = useChallenges();
  const {
    acceptChallenge,
    withdrawChallenge,
    getUserActiveChallenge,
    getChallengeAcceptances,
    hasUserAcceptedChallenge,
    canUserAcceptChallenge,
    acceptances,
    getAllUserAcceptances,
    refreshAcceptances,
    updateAcceptanceStatus,
  } = useChallengeAcceptance();
  const { user } = useAuth();
  const { submissions, getUserSubmission } = useSubmission();
  const { reviews, getSubmissionReview } = useSubmissionReview();

  // State management
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState(null);
  const [isAcceptanceDialogOpen, setIsAcceptanceDialogOpen] = useState(false);
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [expandedDescriptions, setExpandedDescriptions] = useState({});
  const [likedChallenges, setLikedChallenges] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [challengeStatusFilter, setChallengeStatusFilter] = useState("all");
  const [technologyFilter, setTechnologyFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, challenge: null });

  const challengesPerPage = 6;

  // Global event listeners for custom events
  useEffect(() => {
    // Listen for challenge-specific events
    const challengeEvents = [
      "challengeHub:challengeCreated",
      "challengeHub:challengeUpdated",
      "challengeHub:challengeDeleted",
      "challengeHub:challengeAccepted",
      "challengeHub:challengeWithdrawn",
      "challengeHub:challengeSubmitted",
      "challengeHub:managerReviewed",
    ];

    const handleChallengeEvent = (event) => {
      console.log(`📢 Dashboard received event: ${event.type}`, event.detail);
      
      // Add smooth visual feedback
      const notification = document.createElement('div');
      notification.className = 'fixed top-4 right-4 bg-green-500 text-white p-3 rounded-lg shadow-lg z-50 transition-all duration-300';
      notification.textContent = `✅ ${event.detail?.message || 'Action completed successfully'}`;
      document.body.appendChild(notification);
      
      setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => {
          if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
          }
        }, 300);
      }, 3000);
      
      // Refresh data after a brief delay to ensure consistency
      setTimeout(() => {
        refreshAcceptances();
      }, 500);
    };

    challengeEvents.forEach(eventType => {
      window.addEventListener(eventType, handleChallengeEvent);
    });

    return () => {
      challengeEvents.forEach(eventType => {
        window.removeEventListener(eventType, handleChallengeEvent);
      });
    };
  }, [refreshAcceptances]);

  // Initialize challenge status tracking
  const challengeStatus = useChallengeStatus();

  // Debug and monitoring setup
  useEffect(() => {
    // Basic state validation without auto-fixing
    const validateCurrentState = () => {
      try {
        if (!user) return;
        
        const userAcceptances = getAllUserAcceptances(user.username);
        const activeChallenges = userAcceptances.filter(acc => 
          ['Accepted', 'Submitted', 'Pending Review', 'Under Review'].includes(acc.status)
        );
        
        console.log(`👤 ${user.username} active challenges:`, activeChallenges.length);
        
        if (activeChallenges.length > 1) {
          console.warn('⚠️ Multiple active challenges detected - this may need attention');
        }
      } catch (error) {
        console.error('State validation error:', error);
      }
    };

    // Run validation periodically
    const interval = setInterval(validateCurrentState, 30000); // Every 30 seconds
    validateCurrentState(); // Run once immediately

    return () => clearInterval(interval);
  }, [user, getAllUserAcceptances]);

  // Data and computed values
  const currentUser = user?.displayName || "John Doe";
  const currentUsername = user?.username || "employee01";

  // Get unique technologies from all challenges
  const getAvailableTechnologies = () => {
    const allTags = challenges.reduce((acc, challenge) => {
      return acc.concat(challenge.tags || []);
    }, []);
    const uniqueTags = [...new Set(allTags)].sort();
    return uniqueTags;
  };

  const availableTechnologies = getAvailableTechnologies();

  // Helper function to get all active user count for dashboard
  const getAllActiveUserCount = () => {
    if (user.role === "Management" || user.role === "Admin") {
      // For managers/admins: show total count across all employees
      const allAcceptances = getChallengeAcceptances("");
      const activeStatuses = [
        "Accepted",
        "Submitted",
        "Pending Review",
        "Under Review",
      ];
      return allAcceptances.filter((acceptance) =>
        activeStatuses.includes(acceptance.status),
      ).length;
    } else {
      // For employees: show only their own accepted challenges
      const allAcceptances = getChallengeAcceptances("");
      const activeStatuses = [
        "Accepted",
        "Submitted",
        "Pending Review",
        "Under Review",
      ];
      const userAcceptances = allAcceptances.filter(
        (acc) => acc.username === currentUsername,
      );
      return userAcceptances.filter((acceptance) =>
        activeStatuses.includes(acceptance.status),
      ).length;
    }
  };

  // Helper function to get total submissions count
  const getTotalSubmissionsCount = () => {
    if (user.role === "Management" || user.role === "Admin") {
      // For managers/admins: show total submissions across all employees
      return submissions.filter((sub) => sub.submitted === true).length;
    } else {
      // For employees: show only their own submissions
      return submissions.filter(
        (sub) => sub.username === currentUsername && sub.submitted === true,
      ).length;
    }
  };

  // Helper functions for challenge cards
  const getSubmissionCount = (challengeId) => {
    return submissions.filter(
      (s) => s.challengeId === challengeId && s.submitted,
    ).length;
  };

  const getActiveChallengerCount = (challengeId) => {
    const activeStatuses = [
      "Accepted",
      "Submitted", 
      "Pending Review",
      "Under Review",
    ];
    return getChallengeAcceptances(challengeId).filter((acceptance) =>
      activeStatuses.includes(acceptance.status),
    ).length;
  };

  const getPointsEarnedSoFar = (challengeId) => {
    // For current user's view, show their earned points
    return calculateUserEarnedPoints(challengeId);
  };

  const getPendingReviewsCount = () => {
    // Count submissions that are ready for manager review
    return submissions.filter(
      (sub) =>
        sub.submitted &&
        (sub.status === "Submitted" || sub.status === "Under Review" || sub.status === "Pending Review")
    ).length;
  };

  // Track last toast to prevent spam
  const [lastToastTime, setLastToastTime] = React.useState(0);

  // Handle challenge acceptance - open dialog for date selection
  const handleAcceptChallenge = async (challengeId) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to accept challenges.",
        variant: "destructive",
      });
      return;
    }

    // Check if user can accept this challenge
    if (!canUserAcceptChallenge(user.username, challengeId)) {
      const currentTime = Date.now();
      if (currentTime - lastToastTime > 3000) { // Only show toast every 3 seconds
        toast({
          title: "Cannot Accept Challenge",
          description: "You may have an active challenge or have already accepted this one.",
          variant: "destructive",
        });
        setLastToastTime(currentTime);
      }
      return;
    }

    // Find the challenge and open dialog
    const challenge = challenges.find(c => c.id === challengeId);
    if (challenge) {
      setSelectedChallenge(challenge);
      setIsAcceptanceDialogOpen(true);
    }
  };

  // Handle the actual acceptance after user confirms with date
  const handleConfirmAcceptance = async (committedDate) => {
    if (!user || !selectedChallenge) return;

    try {
      console.log('🎯 Accepting challenge:', selectedChallenge.id, 'for user:', user.username);
      
      const success = await acceptChallenge(selectedChallenge.id, committedDate);
      if (success) {
        console.log('✅ Challenge accepted successfully');
        
        // Wait a bit and refresh acceptances to ensure UI consistency
        setTimeout(() => {
          refreshAcceptances();
        }, 500);

        // Dispatch custom event for real-time updates
        const event = new CustomEvent('challengeHub:challengeAccepted', {
          detail: {
            challengeId: selectedChallenge.id,
            username: user.username,
            message: `Challenge "${selectedChallenge.title}" accepted successfully!`
          }
        });
        window.dispatchEvent(event);

        // Check for any acceptances that might need cleanup
        setTimeout(() => {
          const acceptances = getAllUserAcceptances(user.username);
          acceptances.forEach((acc) => {
            if (acc.username === user.username && acc.challengeId === selectedChallenge.id) {
              console.log('✅ Acceptance verified:', acc);
            }
          });
        }, 1000);

        toast({
          title: "Challenge Accepted!",
          description: `You've successfully accepted "${selectedChallenge.title}". Good luck!`,
        });
      } else {
        console.error('❌ Failed to accept challenge');
        toast({
          title: "Error",
          description: "Failed to accept challenge. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('❌ Error accepting challenge:', error);
      toast({
        title: "Error",
        description: "An error occurred while accepting the challenge.",
        variant: "destructive",
      });
    }

    setIsAcceptanceDialogOpen(false);
    setSelectedChallenge(null);
  };

  // Handle challenge withdrawal
  const handleWithdrawChallenge = (challengeId) => {
    if (!user) return;

    const success = withdrawChallenge(challengeId);
    if (success) {
      // Dispatch custom event for real-time updates
      const challenge = challenges.find(c => c.id === challengeId);
      const event = new CustomEvent('challengeHub:challengeWithdrawn', {
        detail: {
          challengeId,
          username: user.username,
          message: `Withdrawn from "${challenge?.title || 'challenge'}"`
        }
      });
      window.dispatchEvent(event);

      toast({
        title: "Challenge Withdrawn",
        description: "You have successfully withdrawn from this challenge.",
      });
    } else {
      toast({
        title: "Error",
        description: "Failed to withdraw from challenge. Please try again.",
        variant: "destructive",
      });
    }
  };

  const calculateUserEarnedPoints = React.useMemo(
    () => (challengeId) => {
      if (!user) return 0;

      try {
        // Get the submission for this user and challenge
        const submission = getUserSubmission(user.username, challengeId);
        if (!submission) return 0;

        // Get the review for this submission
        const review = getSubmissionReview(submission.id);
        if (!review) return 0;

        // Return the points awarded from the review
        return review.pointsAwarded || 0;
      } catch (error) {
        console.error('Error calculating earned points:', error);
        return 0;
      }
    },
    [user, getUserSubmission, getSubmissionReview]
  );

  const getPointsEarnedByAllUsers = React.useMemo(
    () => (challengeId) => {
      // Get all acceptances for this challenge
      const challengeAcceptances = getChallengeAcceptances(challengeId);
      
      // Calculate total points earned by all users for this challenge
      let totalPoints = 0;
      challengeAcceptances.forEach(acceptance => {
        const submission = getUserSubmission(acceptance.username, challengeId);
        if (submission) {
          const review = getSubmissionReview(submission.id);
          if (review && review.pointsAwarded) {
            totalPoints += review.pointsAwarded;
          }
        }
      });
      
      return totalPoints;
    },
    [getChallengeAcceptances, getUserSubmission, getSubmissionReview]
  );

  const getTotalPointsAllChallenges = () => {
    let total = 0;
    challenges.forEach(challenge => {
      total += getPointsEarnedByAllUsers(challenge.id);
    });
    return total;
  };

  const toggleDescription = (challengeId) => {
    setExpandedDescriptions((prev) => {
      const newState = { ...prev };
      newState[challengeId] = !newState[challengeId];
      return newState;
    });
  };

  const toggleLike = (challengeId) => {
    // Prevent rapid clicking
    if (!user) return;
    
    setLikedChallenges((prev) => {
      const newState = { ...prev };
      const userKey = `${user.username}_${challengeId}`;
      newState[userKey] = !newState[userKey];
      return newState;
    });
  };

  // Check if current user can edit/delete a challenge
  const canManageChallenge = (challenge) => {
    if (!user || !challenge) return false;
    
    // Check if user is the creator
    const isCreator = challenge.createdBy === user.displayName || 
                     challenge.createdBy === user.username;
    
    // Log for debugging
    console.log('🔧 Challenge management check:', {
      challengeId: challenge.id,
      challengeCreatedBy: challenge.createdBy,
      userDisplayName: user.displayName,
      userUsername: user.username,
      userRole: user.role,
      isCreator,
      canManage: isCreator || user.role === "Admin" || user.role === "Management"
    });
    
    // Admins and Management can manage all challenges
    if (user.role === "Admin" || user.role === "Management") return true;
    
    // Creators can manage their own challenges
    return isCreator;
  };

  // Handle challenge editing
  const handleEditChallenge = (challenge) => {
    setEditingChallenge(challenge);
    setIsEditDialogOpen(true);
  };

  // Handle challenge deletion
  const handleDeleteChallenge = (challenge) => {
    setDeleteDialog({
      isOpen: true,
      challenge: challenge
    });
  };

  // Confirm deletion
  const confirmDeleteChallenge = async () => {
    if (!deleteDialog.challenge) return;

    try {
      await deleteChallenge(deleteDialog.challenge.id);
      
      // Dispatch custom event
      const event = new CustomEvent('challengeHub:challengeDeleted', {
        detail: {
          challengeId: deleteDialog.challenge.id,
          message: `Challenge "${deleteDialog.challenge.title}" deleted successfully`
        }
      });
      window.dispatchEvent(event);

      toast({
        title: "Challenge Deleted",
        description: `"${deleteDialog.challenge.title}" has been deleted successfully.`,
      });
    } catch (error) {
      console.error('Error deleting challenge:', error);
      toast({
        title: "Error",
        description: "Failed to delete challenge. Please try again.",
        variant: "destructive",
      });
    }

    setDeleteDialog({ isOpen: false, challenge: null });
  };

  // Get user's challenge status for specific challenge
  const getUserChallengeStatus = (challenge) => {
    if (!user) return { 
      hasAccepted: false, 
      hasSubmitted: false, 
      canAccept: true, 
      effectiveStatus: null,
      displayStatus: "available",
      displayText: "Accept Challenge"
    };

    try {
      // Get the user's acceptance for this challenge
      const userAcceptance = getAllUserAcceptances(user.username).find(
        acc => acc.challengeId === challenge.id
      );
      
      // Get the user's submission for this challenge
      const userSubmission = getUserSubmission(user.username, challenge.id);
      
      // Get current active challenge (for checking if user can accept new ones)
      const activeChallenge = getUserActiveChallenge(user.username);
      
      const hasAccepted = !!userAcceptance && ['Accepted', 'Submitted', 'Pending Review', 'Under Review', 'Approved'].includes(userAcceptance.status);
      const hasSubmitted = !!userSubmission && userSubmission.submitted;
      
      let effectiveStatus = null;
      let displayStatus = "available";
      let displayText = "Accept Challenge";
      let isActive = false;
      let canAcceptNew = true;

      if (userAcceptance) {
        effectiveStatus = userAcceptance.status;
        
        switch (userAcceptance.status) {
          case 'Accepted':
            isActive = true;
            canAcceptNew = false;
            displayText = hasSubmitted ? 'Submitted' : 'Accepted';
            displayStatus = 'active';
            break;
          case 'Submitted':
          case 'Pending Review':
          case 'Under Review':
            isActive = true;
            canAcceptNew = false;
            displayText = userAcceptance.status;
            displayStatus = 'active';
            break;
          case 'Approved':
            isActive = false;
            canAcceptNew = true;
            displayText = 'Completed';
            displayStatus = 'completed';
            break;
          case 'Rejected':
          case 'Needs Rework':
            isActive = false;
            canAcceptNew = true;
            displayText = userAcceptance.status === 'Rejected' ? 'Rejected' : 'Needs Rework';
            displayStatus = 'needs-rework';
            break;
          case 'Withdrawn':
            isActive = false;
            canAcceptNew = true;
            displayText = 'Accept Challenge';
            displayStatus = 'available';
            effectiveStatus = null;
            break;
          default:
            displayText = 'Under Review';
            displayStatus = 'active';
        }
      }

      // If user has an active challenge (different from this one), they can't accept new ones
      const hasActiveChallenge = activeChallenge && activeChallenge.challengeId !== challenge.id;
      const canAcceptThisChallenge = (!hasActiveChallenge || (userAcceptance && ['Approved', 'Rejected', 'Needs Rework', 'Withdrawn'].includes(userAcceptance.status))) && canAcceptNew;

      return {
        hasAccepted,
        hasSubmitted,
        canAccept: canAcceptThisChallenge,
        effectiveStatus,
        displayStatus,
        displayText,
        isActive,
        canAcceptNew: canAcceptNew && !hasActiveChallenge,
        userAcceptance,
        userSubmission,
        activeChallenge
      };
    } catch (error) {
      console.error('Error getting user challenge status:', error);
      return { 
        hasAccepted: false, 
        hasSubmitted: false, 
        canAccept: false, 
        effectiveStatus: null,
        displayStatus: "error",
        displayText: "Error"
      };
    }
  };

  const formatDeadline = (deadline) => {
    const date = new Date(deadline);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) 
      return { text: "Expired", isExpired: true, isUrgent: false };
    if (diffDays === 0) 
      return { text: "Due today", isExpired: false, isUrgent: true };
    if (diffDays === 1) 
      return { text: "1 day left", isExpired: false, isUrgent: true };
    if (diffDays <= 3) 
      return { 
        text: `${diffDays} days left`, 
        isExpired: false, 
        isUrgent: true,
      };
    return { text: `${diffDays} days left`, isExpired: false, isUrgent: false };
  };

  // Filter and sort challenges
  const filteredChallenges = challenges.filter((challenge) => {
    const matchesSearch = challenge.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         challenge.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         challenge.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

    // Apply search filter
    if (!matchesSearch) return false;

    // Apply challenge status filter (All Status dropdown)
    if (challengeStatusFilter !== "all") {
      const userChallengeStatus = getUserChallengeStatus(challenge);
      switch (challengeStatusFilter) {
        case "open":
          if (challenge.status !== "OPEN") return false;
          break;
        case "in-progress":
          if (!userChallengeStatus.effectiveStatus ||
              !['Accepted', 'Submitted', 'Pending Review', 'Under Review'].includes(userChallengeStatus.effectiveStatus)) {
            return false;
          }
          break;
        case "completed":
          if (userChallengeStatus.effectiveStatus !== "Approved") return false;
          break;
        case "pending":
          if (!userChallengeStatus.effectiveStatus ||
              !['Submitted', 'Pending Review', 'Under Review'].includes(userChallengeStatus.effectiveStatus)) {
            return false;
          }
          break;
      }
    }

    // Apply technology filter (All Technologies dropdown)
    if (technologyFilter !== "all") {
      const hasTechnology = challenge.tags.some(tag =>
        tag.toLowerCase().includes(technologyFilter.toLowerCase()) ||
        technologyFilter.toLowerCase().includes(tag.toLowerCase())
      );
      if (!hasTechnology) return false;
    }

    // Apply user status filter (existing filter)
    if (statusFilter !== "all") {
      if (statusFilter === "open" && challenge.status !== "OPEN") return false;
      if (statusFilter === "my-active") {
        const userChallengeStatus = getUserChallengeStatus(challenge);
        if (!userChallengeStatus.effectiveStatus ||
            !['Accepted', 'Submitted', 'Pending Review', 'Under Review'].includes(userChallengeStatus.effectiveStatus)) {
          return false;
        }
      }
      if (statusFilter === "completed") {
        const userChallengeStatus = getUserChallengeStatus(challenge);
        if (userChallengeStatus.effectiveStatus !== "Approved") return false;
      }
    }

    return true;
  });

  const sortedChallenges = [...filteredChallenges].sort((a, b) => {
    switch (sortBy) {
      case "newest":
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case "oldest":
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case "deadline":
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      case "points-high":
        return b.points - a.points;
      case "points-low":
        return a.points - b.points;
      default:
        return 0;
    }
  });

  // Pagination
  const totalPages = Math.ceil(sortedChallenges.length / challengesPerPage);
  const startIndex = (currentPage - 1) * challengesPerPage;
  const paginatedChallenges = sortedChallenges.slice(startIndex, startIndex + challengesPerPage);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, challengeStatusFilter, technologyFilter, sortBy]);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Challenge Dashboard</h1>
          <p className="text-gray-600">Discover, accept, and complete engineering challenges to earn points and grow your skills.</p>
        </div>

        {/* Key Metrics Cards */}
        <div
          className={`grid grid-cols-1 gap-6 mb-8 ${user?.role === "Management" || user?.role === "Admin" ? "md:grid-cols-5" : "md:grid-cols-3"}`}
        >
          {/* Total Challenges Card */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Trophy className="h-8 w-8 text-blue-500" />
                <div className="ml-4">
                  <p className="text-heading-primary text-gray-900">
                    {challenges.length}
                  </p>
                  <p className="text-small-primary text-gray-600">
                    Total Challenges
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Active Users Card */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-green-500" />
                <div className="ml-4">
                  <p className="text-heading-primary text-gray-900">
                    {getAllActiveUserCount()}
                  </p>
                  <p className="text-small-primary text-gray-600">
                    Active Participants
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Total Submissions Card */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <FileText className="h-8 w-8 text-purple-500" />
                <div className="ml-4">
                  <p className="text-heading-primary text-gray-900">
                    {getTotalSubmissionsCount()}
                  </p>
                  <p className="text-small-primary text-gray-600">
                    Total Submissions
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Total Points Card - Only for Admin/Manager */}
          {(user?.role === "Management" || user?.role === "Admin") && (
            <Card className="cursor-pointer hover:shadow-md transition-shadow duration-200">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Trophy className="h-8 w-8 text-success" />
                  <div className="ml-4">
                    <p className="text-heading-primary text-gray-900">
                      {getTotalPointsAllChallenges()}
                    </p>
                    <p className="text-small-primary text-gray-600">
                      Total Points Earned
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Pending Reviews Card - Only for Admin/Manager */}
          {(user?.role === "Management" || user?.role === "Admin") && (
            <Card 
              className="cursor-pointer hover:shadow-md transition-shadow duration-200"
              onClick={() => window.location.href = '/review-challenges'}
            >
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Clock className="h-8 w-8 text-orange-500" />
                  <div className="ml-4">
                    <p className="text-heading-primary text-gray-900">
                      {getPendingReviewsCount()}
                    </p>
                    <p className="text-small-primary text-gray-600">
                      Pending Reviews
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Filter Challenges Section */}
        <Card className="mb-8">
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Search Input */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search challenges..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* All Status Filter */}
              <Select value={challengeStatusFilter} onValueChange={setChallengeStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>

              {/* All Technologies Filter */}
              <Select value={technologyFilter} onValueChange={setTechnologyFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Technologies" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Technologies</SelectItem>
                  <SelectItem value="javascript">JavaScript</SelectItem>
                  <SelectItem value="react">React</SelectItem>
                  <SelectItem value="nodejs">Node.js</SelectItem>
                  <SelectItem value="python">Python</SelectItem>
                  <SelectItem value="typescript">TypeScript</SelectItem>
                  <SelectItem value="angular">Angular</SelectItem>
                  <SelectItem value="vue">Vue.js</SelectItem>
                  <SelectItem value="docker">Docker</SelectItem>
                  <SelectItem value="aws">AWS</SelectItem>
                  <SelectItem value="mongodb">MongoDB</SelectItem>
                  <SelectItem value="mysql">MySQL</SelectItem>
                  <SelectItem value="express">Express</SelectItem>
                </SelectContent>
              </Select>

              {/* User Type Filter */}
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Challenges</SelectItem>
                  <SelectItem value="open">Open Challenges</SelectItem>
                  <SelectItem value="my-active">My Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>

              {/* Sort Options */}
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger>
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                  <SelectItem value="deadline">Deadline</SelectItem>
                  <SelectItem value="points-high">Points (High to Low)</SelectItem>
                  <SelectItem value="points-low">Points (Low to High)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Section Header */}
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900">Available Challenges</h2>
        </div>

        {/* Challenge Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedChallenges.map((challenge) => {
            const userChallengeStatus = getUserChallengeStatus(challenge);
            const deadlineInfo = formatDeadline(challenge.deadline);
            const hasUserLiked = likedChallenges[`${user?.username}_${challenge.id}`] || false;
            const isExpanded = expandedDescriptions[challenge.id] || false;
            const truncatedDescription = challenge.description.length > 120 
              ? challenge.description.substring(0, 120) + "..."
              : challenge.description;

            return (
              <Card key={challenge.id} className="challenge-card hover:shadow-lg transition-shadow duration-200">
                <CardHeader className="pb-4">
                  <div className="flex justify-between items-start mb-2">
                    {/* Only show deadline badge for Admins */}
                    {user?.role === "Admin" && (
                      <Badge
                        variant={deadlineInfo.isExpired ? "destructive" : deadlineInfo.isUrgent ? "secondary" : "default"}
                        className="mb-2"
                      >
                        {deadlineInfo.text}
                      </Badge>
                    )}
                    
                    {/* Management Controls */}
                    {canManageChallenge(challenge) && (
                      <div className="flex space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditChallenge(challenge);
                          }}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteChallenge(challenge);
                          }}
                          className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  <CardTitle className="text-xl mb-2">{challenge.title}</CardTitle>
                  <CardDescription className="text-gray-600 mb-3">
                    {isExpanded ? challenge.description : truncatedDescription}
                    {challenge.description.length > 120 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleDescription(challenge.id);
                        }}
                        className="text-blue-600 hover:text-blue-800 ml-1 font-medium"
                      >
                        {isExpanded ? "Show less" : "Show more"}
                      </button>
                    )}
                  </CardDescription>

                  {/* Challenge Tags */}
                  <div className="flex flex-wrap gap-1 mb-3">
                    {challenge.tags.slice(0, 3).map((tag, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                    {challenge.tags.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{challenge.tags.length - 3} more
                      </Badge>
                    )}
                  </div>

                  {/* Creator */}
                  <div className="flex items-center text-sm text-gray-600 mb-3">
                    <User className="w-4 h-4 mr-1" />
                    <span>Created By {challenge.createdBy}</span>
                  </div>
                </CardHeader>

                <CardContent className="pt-0">
                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="flex items-center role-description text-gray-600">
                      <FileText className="w-4 h-4 mr-1 text-blue-500" />
                      <span>{getSubmissionCount(challenge.id)} Submissions</span>
                    </div>
                    <div className="flex items-center role-description text-gray-600">
                      <Flame className="w-4 h-4 mr-1 text-orange-500" fill="currentColor" />
                      <span>{getActiveChallengerCount(challenge.id)} Active</span>
                    </div>
                  </div>

                  {/* Score Summary */}
                  <div className="mb-4 py-2 px-3 bg-green-50 border border-green-300 rounded-lg shadow-sm">
                    <div className="flex items-center">
                      {/* Trophy Icon */}
                      <Trophy className="w-5 h-5 text-green-600 mr-2" />
                      {/* Points Display */}
                      <span className="text-lg font-bold text-green-800">
                        You earned: {getPointsEarnedSoFar(challenge.id)} pts
                      </span>
                      <span className="mx-2 text-green-600">|</span>
                      <span className="text-sm text-green-700">
                        Total: {getPointsEarnedByAllUsers(challenge.id)} pts
                      </span>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="pt-0">
                  <div className="flex flex-col w-full space-y-3">
                    {/* Action Buttons */}
                    <div className="flex space-x-2">
                      {/* View Details Button */}
                      <Link to={`/challenge/${challenge.id}`} className="flex-1">
                        <Button variant="outline" className="w-full">
                          <Eye className="w-4 h-4 mr-2" />
                          View Details
                        </Button>
                      </Link>

                      {/* Main Action Button */}
                      {userChallengeStatus.displayStatus === "available" && (
                        <Button 
                          className="flex-1 bg-green-600 hover:bg-green-700"
                          onClick={() => handleAcceptChallenge(challenge.id)}
                          disabled={!userChallengeStatus.canAccept}
                        >
                          Accept
                        </Button>
                      )}

                      {userChallengeStatus.displayStatus === "active" && (
                        <Button 
                          variant="secondary" 
                          className="flex-1"
                          disabled
                        >
                          {userChallengeStatus.displayText}
                        </Button>
                      )}

                      {userChallengeStatus.displayStatus === "completed" && (
                        <Button 
                          variant="default"
                          className="flex-1 bg-blue-600 hover:bg-blue-700"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Completed
                        </Button>
                      )}

                      {userChallengeStatus.displayStatus === "needs-rework" && (
                        <Button 
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleAcceptChallenge(challenge.id)}
                          disabled={!userChallengeStatus.canAccept}
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          {userChallengeStatus.displayText}
                        </Button>
                      )}
                    </div>

                    {/* Like Button - Only show for completed challenges */}
                    {userChallengeStatus.displayStatus === "completed" && (
                      <div className="flex justify-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleLike(challenge.id)}
                          className={`${hasUserLiked ? 'text-red-500' : 'text-gray-500'} hover:text-red-600`}
                        >
                          <ThumbsUp className={`w-4 h-4 mr-1 ${hasUserLiked ? 'fill-current' : ''}`} />
                          {hasUserLiked ? 'Liked' : 'Like'}
                        </Button>
                      </div>
                    )}
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>

        {/* Empty State */}
        {paginatedChallenges.length === 0 && (
          <div className="text-center py-12">
            <Trophy className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No challenges found</h3>
            <p className="text-gray-500 mb-4">
              {searchQuery || statusFilter !== "all" 
                ? "Try adjusting your search or filters"
                : "No challenges available at the moment"
              }
            </p>
            {(user?.role === "Management" || user?.role === "Admin") && (
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Star className="w-4 h-4 mr-2" />
                Create First Challenge
              </Button>
            )}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center space-x-2 mt-8">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            
            <div className="flex space-x-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </Button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Dialogs */}
        <CreateChallengeDialog 
          open={isCreateDialogOpen} 
          onOpenChange={setIsCreateDialogOpen} 
        />
        
        <EditChallengeDialog 
          open={isEditDialogOpen} 
          onOpenChange={setIsEditDialogOpen}
          challenge={editingChallenge}
        />
        
        <ChallengeAcceptanceDialog
          open={isAcceptanceDialogOpen}
          onOpenChange={setIsAcceptanceDialogOpen}
          challenge={selectedChallenge}
          onConfirm={handleConfirmAcceptance}
        />

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialog.isOpen} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, isOpen: open })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Challenge</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{deleteDialog.challenge?.title}"? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end space-x-2 mt-4">
              <Button variant="outline" onClick={() => setDeleteDialog({ isOpen: false, challenge: null })}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDeleteChallenge}>
                Delete
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Debug Tools - Only in Development */}
      </div>
    </Layout>
  );
}
