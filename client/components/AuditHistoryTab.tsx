import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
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
  AlertCircle
} from 'lucide-react';
import { AuditLogEntry } from '@shared/api';
import { apiService } from '@/services/api';
import { toast } from '@/hooks/use-toast';

interface AuditHistoryTabProps {
  challengeId: string;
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

export default function AuditHistoryTab({ challengeId }: AuditHistoryTabProps) {
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const logs = await apiService.getAuditLog(challengeId);
      setAuditLogs(logs);
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
      setError(err instanceof Error ? err.message : 'Failed to load audit history');
      toast({
        title: "Error",
        description: "Failed to load audit history. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (challengeId) {
      fetchAuditLogs();
    }
  }, [challengeId]);

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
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

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5 text-blue-600" />
            Review History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader2 className="w-8 h-8 text-blue-600 mx-auto mb-4 animate-spin" />
              <p className="text-gray-600">Loading audit history...</p>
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
            Review History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">{error}</p>
              <Button 
                onClick={fetchAuditLogs}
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-blue-600" />
            Review History
          </div>
          <Badge variant="outline" className="text-sm">
            {auditLogs.length} {auditLogs.length === 1 ? 'entry' : 'entries'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {auditLogs.length === 0 ? (
          <div className="text-center py-12">
            <History className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Review History</h3>
            <p className="text-gray-500 max-w-sm mx-auto">
              No manager reviews have been recorded for this challenge yet. 
              Once submissions are reviewed, the history will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {auditLogs.map((log, index) => {
              const config = actionConfig[log.action];
              const ActionIcon = config.icon;
              
              return (
                <div key={log.id} className="relative">
                  {/* Timeline connector */}
                  {index < auditLogs.length - 1 && (
                    <div className="absolute left-6 top-12 w-0.5 h-8 bg-gray-200"></div>
                  )}
                  
                  <div className="flex items-start space-x-4">
                    {/* Action Icon */}
                    <div className={`flex-shrink-0 w-12 h-12 rounded-full ${config.bgColor} flex items-center justify-center`}>
                      <ActionIcon className="w-6 h-6 text-gray-700" />
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="bg-gray-50 rounded-lg p-4 border">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge className={`${config.color} font-medium`}>
                              {config.label}
                            </Badge>
                            {log.awardedPoints !== undefined && log.awardedPoints > 0 && (
                              <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                                <Trophy className="w-3 h-3 mr-1" />
                                +{log.awardedPoints} pts
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center text-sm text-gray-500">
                            <Clock className="w-4 h-4 mr-1" />
                            {formatTimestamp(log.timestamp)}
                          </div>
                        </div>
                        
                        <div className="flex items-center text-sm text-gray-700 mb-2">
                          <User className="w-4 h-4 mr-2" />
                          <span className="font-medium">
                            {getUserDisplayName(log.performedBy)}
                          </span>
                          <span className="ml-1">
                            {log.action === 'approve' ? 'approved' : 
                             log.action === 'reject' ? 'rejected' : 'requested rework for'} the submission
                          </span>
                          {log.targetUsername && (
                            <span className="ml-1">
                              by <span className="font-medium">{getUserDisplayName(log.targetUsername)}</span>
                            </span>
                          )}
                        </div>
                        
                        {log.optionalComments && (
                          <>
                            <Separator className="my-3" />
                            <div className="flex items-start gap-2">
                              <MessageSquare className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
                              <div className="text-sm text-gray-700">
                                <span className="font-medium block mb-1">Manager Comments:</span>
                                <p className="italic">{log.optionalComments}</p>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
