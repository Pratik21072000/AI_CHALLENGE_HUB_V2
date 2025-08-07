import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, AlertTriangle, CheckCircle, User } from 'lucide-react';
import { resetAllChallengeStates, resetUserChallengeState, diagnoseStuckStates } from '@/utils/resetChallengeStates';
import { toast } from '@/hooks/use-toast';

export default function StateResetControls() {
  const [isResetting, setIsResetting] = useState(false);
  const [diagnosis, setDiagnosis] = useState<any>(null);

  // Auto-diagnose on mount to show current issues
  React.useEffect(() => {
    const result = diagnoseStuckStates();
    setDiagnosis(result);

    if (result.issues.length > 0) {
      console.log('🔍 Auto-detected stuck states:', result.issues);
    }
  }, []);

  const handleFullReset = async () => {
    setIsResetting(true);
    try {
      const result = resetAllChallengeStates();
      toast({
        title: "✅ State Reset Complete",
        description: result.message,
        duration: 5000,
      });
      
      // Refresh the page after a short delay
      setTimeout(() => {
        window.location.reload();
      }, 2000);
      
    } catch (error) {
      toast({
        title: "❌ Reset Failed",
        description: "Failed to reset challenge states. Check console for details.",
        variant: "destructive",
      });
    } finally {
      setIsResetting(false);
    }
  };

  const handleUserReset = (username: string) => {
    try {
      const result = resetUserChallengeState(username);
      toast({
        title: result.success ? "✅ User Reset Complete" : "❌ Reset Failed",
        description: result.message,
        variant: result.success ? "default" : "destructive",
        duration: 3000,
      });
      
      if (result.success) {
        // Refresh after short delay
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      }
    } catch (error) {
      toast({
        title: "❌ Reset Failed",
        description: `Failed to reset state for ${username}`,
        variant: "destructive",
      });
    }
  };

  const handleDiagnose = () => {
    const result = diagnoseStuckStates();
    setDiagnosis(result);
    toast({
      title: "🔍 Diagnosis Complete",
      description: `Found ${result.issues.length} potential issues`,
      duration: 3000,
    });
  };

  const users = [
    { username: 'employee01', name: 'John Doe' },
    { username: 'employee02', name: 'Lisa Thompson' },
    { username: 'employee03', name: 'Mike Chen' }
  ];

  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardHeader>
        <CardTitle className="flex items-center text-orange-800">
          <AlertTriangle className="w-5 h-5 mr-2" />
          Challenge State Management
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={handleDiagnose}
            variant="outline"
            size="sm"
            className="border-blue-200 text-blue-700 hover:bg-blue-50"
          >
            🔍 Diagnose Issues
          </Button>
          
          <Button
            onClick={handleFullReset}
            disabled={isResetting}
            variant="outline"
            size="sm"
            className="border-red-200 text-red-700 hover:bg-red-50"
          >
            {isResetting ? (
              <>
                <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                Resetting...
              </>
            ) : (
              <>
                🔄 Reset All States
              </>
            )}
          </Button>
        </div>

        {/* Individual User Resets */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">Reset Individual Users:</h4>
          <div className="flex flex-wrap gap-2">
            {users.map(user => (
              <Button
                key={user.username}
                onClick={() => handleUserReset(user.username)}
                variant="outline"
                size="sm"
                className="border-gray-200 text-gray-700 hover:bg-gray-50"
              >
                <User className="w-4 h-4 mr-1" />
                {user.name}
              </Button>
            ))}
          </div>
        </div>

        {/* Diagnosis Results */}
        {diagnosis && (
          <div className="mt-4 p-3 bg-white rounded border">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Diagnosis Results:</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span>Acceptances:</span>
                <Badge variant="outline">{diagnosis.acceptances.length}</Badge>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span>Submissions:</span>
                <Badge variant="outline">{diagnosis.submissions.length}</Badge>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span>Reviews:</span>
                <Badge variant="outline">{diagnosis.reviews.length}</Badge>
              </div>
              {diagnosis.issues.length > 0 && (
                <div className="mt-2">
                  <h5 className="text-xs font-medium text-red-700 mb-1">Issues Found:</h5>
                  {diagnosis.issues.map((issue: string, index: number) => (
                    <div key={index} className="text-xs text-red-600 bg-red-50 p-1 rounded">
                      {issue}
                    </div>
                  ))}
                </div>
              )}
              {diagnosis.issues.length === 0 && (
                <div className="flex items-center text-xs text-green-600">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  No issues detected
                </div>
              )}
            </div>
          </div>
        )}

        <div className="text-xs text-gray-500 mt-2">
          ⚠️ These actions will clear challenge interaction data. Use when challenges are stuck or not accepting properly.
        </div>
      </CardContent>
    </Card>
  );
}
