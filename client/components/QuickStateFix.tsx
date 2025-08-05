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
      // Import the fix utility
      const { fixCorruptedState } = await import('@/utils/debugAndFixState');
      const success = fixCorruptedState(user.username);
      
      if (success) {
        console.log('✅ State fix completed');
        alert('State fixed! Click OK to refresh the page.');
        window.location.reload();
      }
    } catch (error) {
      console.error('Failed to fix state:', error);
    } finally {
      setIsFixing(false);
    }
  };

  const emergencyReset = async () => {
    try {
      const { emergencyStateReset } = await import('@/utils/debugAndFixState');
      emergencyStateReset(user.username);
    } catch (error) {
      console.error('Failed to reset state:', error);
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
