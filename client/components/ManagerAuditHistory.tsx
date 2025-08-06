import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  History,
  CheckCircle,
  XCircle,
  RefreshCw,
  User,
  Clock,
  MessageSquare,
  Trophy,
  Loader2,
  AlertCircle,
  Eye,
  Calendar,
  RotateCcw
} from 'lucide-react';
import { AuditLogEntry } from '@shared/api';
import { apiService } from '@/services/api';
import { toast } from '@/hooks/use-toast';

interface ManagerAuditHistoryProps {
  challengeIds?: string[];  // If provided, show logs for specific challenges
  maxEntries?: number;      // Max number of entries to show
  hasSubmissions?: boolean; // Whether there are any submissions in the system
  compact?: boolean;        // Whether to use compact header styling
}

const actionConfig = {
  approve: {
    color: 'bg-green-50 text-green-700 border-green-200',
    icon: CheckCircle,
    label: 'Approved',
    bgColor: 'bg-green-100'
  },
  reject: {
    color: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
    label: 'Rejected',
    bgColor: 'bg-red-100'
  },
  rework: {
    color: 'bg-orange-50 text-orange-700 border-orange-200',
    icon: RefreshCw,
    label: 'Rework Requested',
    bgColor: 'bg-orange-100'
  }
};

export default function ManagerAuditHistory({ challengeIds = [], maxEntries = 10, hasSubmissions = true, compact = false }: ManagerAuditHistoryProps) {
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fallback function to use localStorage data when API is unavailable
  const useFallbackData = () => {
    try {
      console.log('📦 Using fallback localStorage data for audit logs');

      // Get review data from localStorage to generate audit log entries
      const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

      // Convert reviews to audit log format
      const fallbackLogs: AuditLogEntry[] = reviews.map((review: any) => ({
        id: review.id || `audit_${Date.now()}_${Math.random()}`,
        challengeId: review.challengeId,
        action: review.status?.toLowerCase() === 'approved' ? 'approve' :
               review.status?.toLowerCase() === 'rejected' ? 'reject' : 'rework',
        performedBy: review.reviewedBy || 'manager01',
        timestamp: review.reviewedAt || new Date().toISOString(),
        optionalComments: review.reviewerComment || review.comment || '',
        awardedPoints: review.pointsAwarded || 0,
        submissionId: review.submissionId,
        targetUsername: review.username,
        reworkPenalty: review.reworkPenalty || 50
      })).filter((log: AuditLogEntry) => {
        // Only include logs for the requested challenges
        return challengeIds.length === 0 || challengeIds.includes(log.challengeId);
      });

      // Sort by timestamp (most recent first)
      const sortedLogs = fallbackLogs.sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      setAuditLogs(sortedLogs);
      console.log('📊 Using fallback data, total audit logs:', sortedLogs.length);

    } catch (err) {
      console.error('❌ Error using fallback data:', err);
      setAuditLogs([]);
    }
  };

  const fetchAllAuditLogs = async () => {
    try {
      setLoading(true);
      setError(null);

      // Skip API calls if no submissions exist yet
      if (!hasSubmissions) {
        console.log('📝 No submissions exist yet, skipping audit log fetch');
        setAuditLogs([]);
        return;
      }

      let allLogs: AuditLogEntry[] = [];

      if (challengeIds.length === 0) {
        // No specific challenges, fetch all audit logs
        try {
          console.log('🔍 Fetching all audit logs...');
          const logs = await apiService.getAuditLog('all');
          allLogs = logs;
          console.log('✅ Fetched all audit logs:', logs.length, 'entries');
        } catch (err) {
          console.warn('⚠️ Failed to fetch all audit logs:', err);
          // Don't treat this as an error if it's just network/API issues
          if (err instanceof Error && err.message.includes('API calls temporarily disabled')) {
            console.log('📱 API calls disabled, will retry later');
            return;
          }
        }
      } else {
        // Validate and filter challenge IDs before making API calls
        const validChallengeIds = challengeIds.filter(id => {
          // Only include valid challenge IDs (not timestamps or malformed IDs)
          return id && typeof id === 'string' && id.length > 0 && !id.match(/^\d{13,}$/);
        });

        if (validChallengeIds.length === 0) {
          console.log('📭 No valid challenge IDs found, using fallback data');
          // Use fallback to local storage data instead of API
          useFallbackData();
          return;
        }

        // Fetch audit logs for all specified challenges
        console.log('🔍 Fetching audit logs for valid challenges:', validChallengeIds);
        for (const challengeId of validChallengeIds) {
          try {
            const logs = await apiService.getAuditLog(challengeId);
            allLogs.push(...logs);
            console.log(`✅ Fetched ${logs.length} audit logs for challenge ${challengeId}`);
          } catch (err) {
            console.warn(`⚠️ Network error fetching audit logs for challenge ${challengeId}:`, err);

            // Log detailed network error information
            if (err instanceof Error) {
              if (err.message.includes('Failed to fetch')) {
                console.log('🌐 Network connectivity issue for', `${window.location.origin}/api/submissions/audit/${challengeId}:`, err.message);
              }
            }

            // Don't treat individual challenge failures as critical errors
            // Continue with other challenges
          }
        }
      }

      // Sort all logs by timestamp (most recent first)
      const sortedLogs = allLogs.sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      setAuditLogs(sortedLogs);
      console.log('📊 Total audit logs displayed:', sortedLogs.length);
    } catch (err) {
      console.error('❌ Critical error fetching audit logs:', err);
      // Only set error for critical failures, not network issues
      if (err instanceof Error && !err.message.includes('Network')) {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await fetchAllAuditLogs();
    setIsRefreshing(false);
  };

  useEffect(() => {
    fetchAllAuditLogs();
  }, [challengeIds.join(',')]);

  // Auto-refresh every 30 seconds to catch new audit entries
  useEffect(() => {
    const interval = setInterval(() => {
      fetchAllAuditLogs();
    }, 30000);

    return () => clearInterval(interval);
  }, [challengeIds.join(',')]);

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getUserDisplayName = (username: string) => {
    const nameMap: Record<string, string> = {
      'employee01': 'John Doe',
      'employee02': 'Lisa Thompson', 
      'employee03': 'Mike Chen',
      'manager01': 'Sarah Wilson'
    };
    return nameMap[username] || username;
  };

  const displayedLogs = showFullHistory ? auditLogs : auditLogs.slice(0, maxEntries);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5 text-blue-600" />
            Recent Review History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <Loader2 className="w-6 h-6 text-blue-600 mx-auto mb-2 animate-spin" />
              <p className="text-sm text-gray-600">Loading history...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5 text-blue-600" />
            Recent Review History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <AlertCircle className="w-6 h-6 text-red-600 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-2">{error}</p>
              <Button 
                onClick={fetchAllAuditLogs}
                variant="outline"
                size="sm"
              >
                Try Again
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={compact ? 'shadow-sm' : ''}>
      {!compact && (
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-blue-600" />
              Recent Review History
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-sm">
                {auditLogs.length} total
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={handleManualRefresh}
                disabled={isRefreshing}
              >
                <RotateCcw className={`w-4 h-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              {auditLogs.length > maxEntries && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Eye className="w-4 h-4 mr-1" />
                      View All
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <History className="w-5 h-5" />
                        Complete Review History ({auditLogs.length} entries)
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 mt-4">
                      {auditLogs.map((log) => (
                        <AuditLogCard key={log.id} log={log} />
                      ))}
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </CardTitle>
        </CardHeader>
      )}
      {compact && (
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-blue-600" />
              <span className="text-lg font-semibold">Review History</span>
              <Badge variant="outline" className="text-xs">
                {auditLogs.length} entries
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleManualRefresh}
                disabled={isRefreshing}
              >
                <RotateCcw className={`w-3 h-3 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              {auditLogs.length > maxEntries && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <Eye className="w-3 h-3 mr-1" />
                      View All
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <History className="w-5 h-5" />
                        Complete Review History ({auditLogs.length} entries)
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 mt-4">
                      {auditLogs.map((log) => (
                        <AuditLogCard key={log.id} log={log} />
                      ))}
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </div>
        </CardHeader>
      )}
      <CardContent>
        {auditLogs.length === 0 ? (
          <div className="text-center py-8">
            <History className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-sm font-medium text-gray-900 mb-1">No Review History</h3>
            <p className="text-sm text-gray-500">
              {!hasSubmissions
                ? "No submissions have been made yet. Review history will appear here once employees submit solutions."
                : "Review history will appear here as you approve, reject, or request rework on submissions."
              }
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayedLogs.map((log) => (
              <AuditLogCard key={log.id} log={log} compact />
            ))}
            {auditLogs.length > maxEntries && !showFullHistory && (
              <div className="text-center pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowFullHistory(true)}
                  className="text-blue-600 hover:text-blue-800"
                >
                  Show {auditLogs.length - maxEntries} more entries
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AuditLogCard({ log, compact = false }: { log: AuditLogEntry; compact?: boolean }) {
  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getUserDisplayName = (username: string) => {
    const nameMap: Record<string, string> = {
      'employee01': 'John Doe',
      'employee02': 'Lisa Thompson',
      'employee03': 'Mike Chen',
      'manager01': 'Sarah Wilson'
    };
    return nameMap[username] || username;
  };

  // Get challenge details
  const getChallengeDetails = (challengeId: string) => {
    const challenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
    const challenge = challenges.find((c: any) => c.id === challengeId);
    return {
      title: challenge?.title || `Challenge #${challengeId}`,
      description: challenge?.description || 'No description available'
    };
  };

  const challengeDetails = log.challengeId ? getChallengeDetails(log.challengeId) : null;

  // Calculate points based on action
  const getPointsInfo = () => {
    const basePoints = 500; // Default base points
    const penalty = log.reworkPenalty || 50; // Default penalty if not specified

    switch (log.action) {
      case 'approve':
        return {
          display: `Final Points: ${log.awardedPoints || basePoints} pts`,
          status: 'Approved'
        };
      case 'rework':
        const finalPoints = Math.max(0, basePoints - penalty);
        return {
          display: `Penalty: -${penalty} pts | Final Points: ${finalPoints} pts`,
          status: 'Rework'
        };
      case 'reject':
        return {
          display: 'Final Points: 0 pts',
          status: 'Rejected'
        };
      default:
        return {
          display: 'Final Points: 0 pts',
          status: 'Unknown'
        };
    }
  };

  const pointsInfo = getPointsInfo();

  // Get header text based on action
  const getHeaderText = () => {
    const managerName = getUserDisplayName(log.performedBy);
    const employeeName = getUserDisplayName(log.targetUsername || '');

    switch (log.action) {
      case 'approve':
        return `Approved by ${managerName} — ${employeeName}'s submission`;
      case 'rework':
        return `Rework Requested by ${managerName} — ${employeeName}'s submission`;
      case 'reject':
        return `Rejected by ${managerName} — ${employeeName}'s submission`;
      default:
        return `Reviewed by ${managerName} — ${employeeName}'s submission`;
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 space-y-2">
      {/* Header Line */}
      <div className="text-sm font-medium text-gray-900">
        {getHeaderText()}
      </div>

      {/* Challenge Info */}
      {challengeDetails && (
        <div className="text-sm text-gray-700">
          <span className="font-medium">Challenge:</span> {challengeDetails.title} | <span className="font-medium">Status:</span> {pointsInfo.status}
        </div>
      )}

      {/* Feedback */}
      {log.optionalComments && (
        <div className="text-sm text-gray-700">
          <span className="font-medium">Feedback:</span> {log.optionalComments}
        </div>
      )}

      {/* Points and Date */}
      <div className="text-sm text-gray-600">
        {pointsInfo.display} | <span className="font-medium">Reviewed:</span> {formatTimestamp(log.timestamp)}
      </div>
    </div>
  );
}
