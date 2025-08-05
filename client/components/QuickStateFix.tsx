import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, RefreshCw, CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function QuickStateFix() {
  const { user } = useAuth();
  const [isFixing, setIsFixing] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  
  if (!user) return null;

  const runDiagnostics = async () => {
    setShowDiagnostics(true);
    
    // Import the debugging utility
    const { debugUserState } = await import('@/utils/debugAndFixState');
    const state = debugUserState(user.username);
    
    if (state) {
      console.log('🔍 Diagnostics completed. Check console for details.');
    }
  };

  const fixState = async () => {
    setIsFixing(true);

    try {
      // First try standard fix
      const { fixCorruptedState } = await import('@/utils/debugAndFixState');
      const success = fixCorruptedState(user.username);

      if (success) {
        console.log('✅ Standard state fix completed');
        alert('State fixed! Click OK to refresh the page.');
        window.location.reload();
      } else {
        // If standard fix fails, try submission flow fix
        console.log('🔧 Standard fix failed, trying submission flow fix...');
        const { fixChallengeSubmissionFlow } = await import('@/utils/challengeFlowFixer');
        const flowResult = fixChallengeSubmissionFlow(user.username);

        if (flowResult.success && flowResult.fixesApplied.length > 0) {
          console.log('✅ Submission flow fix completed');
          alert(`Applied ${flowResult.fixesApplied.length} fixes! Click OK to refresh.`);
          window.location.reload();
        } else {
          console.log('⚠️ Basic fixes didn\'t work, user should try Nuclear Reset');
          alert('Basic fixes completed but you may still have issues. Try the Nuclear Reset option in the debug controls if problems persist.');
        }
      }
    } catch (error) {
      console.error('Failed to fix state:', error);
      alert('Fix failed. Please try the Nuclear Reset option in debug controls.');
    } finally {
      setIsFixing(false);
    }
  };

  const emergencyReset = async () => {
    if (confirm('⚠️ EMERGENCY RESET: This will completely wipe your challenge activity data. Are you sure?')) {
      try {
        const { nuclearStateFix } = await import('@/utils/nuclearStateFix');
        const result = nuclearStateFix(user.username);

        if (result.success) {
          alert('Emergency reset completed! Your challenge data has been cleared. Click OK to refresh.');
          window.location.reload();
        } else {
          alert(`Emergency reset failed: ${result.message}`);
        }
      } catch (error) {
        console.error('Failed to reset state:', error);
        alert('Emergency reset failed. Please contact support.');
      }
    }
  };

  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-orange-800">
          <AlertTriangle className="w-5 h-5" />
          Challenge Status Issues?
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-orange-700">
          If you're seeing "You have an active challenge" but you didn't accept one,
          your challenge status might be corrupted. Try "Fix Status" first - it's safe and preserves your data.
        </p>
        
        <div className="flex gap-2 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={runDiagnostics}
            className="border-orange-300 hover:bg-orange-100"
          >
            <RefreshCw className="w-4 h-4 mr-1" />
            Run Diagnostics
          </Button>
          
          <Button
            size="sm"
            onClick={fixState}
            disabled={isFixing}
            className="bg-orange-600 hover:bg-orange-700 text-white"
          >
            {isFixing ? (
              <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
            ) : (
              <CheckCircle className="w-4 h-4 mr-1" />
            )}
            {isFixing ? 'Fixing...' : 'Fix Status'}
          </Button>
          
          <Button
            size="sm"
            variant="destructive"
            onClick={emergencyReset}
            className="text-xs"
            title="Clears your acceptances and submissions but preserves challenges you created"
          >
            Reset My Activity
          </Button>
        </div>
        
        {showDiagnostics && (
          <div className="text-xs text-orange-600 mt-2">
            ✅ Diagnostics completed. Check browser console (F12) for detailed results.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
