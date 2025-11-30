import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Bug, Trash2, RefreshCcw } from 'lucide-react';
import { useChallenges } from '@/contexts/ChallengesContext';
import { useToast } from '@/hooks/use-toast';
import { debugCurrentChallenges, clearSpecificChallenge } from '@/utils/debugChallenges';

export default function ChallengeDebugPanel() {
  const { challenges, deleteChallenge } = useChallenges();
  const { toast } = useToast();
  const [debugInfo, setDebugInfo] = useState<any>(null);

  const runDebug = () => {
    const info = debugCurrentChallenges();
    setDebugInfo(info);
  };

  const forceDeleteCh003 = () => {
    // Delete from context
    deleteChallenge('ch003');
    
    // Also clear from localStorage directly
    clearSpecificChallenge('ch003');
    
    toast({
      title: "Force Delete",
      description: "Attempted to force delete Challenge#3",
    });
    
    // Re-run debug
    setTimeout(() => runDebug(), 500);
  };

  const clearAllLocalStorage = () => {
    const keys = [
      'challengeHub_challenges',
      'challengeHub_acceptances',
      'challengeHub_submissions', 
      'challengeHub_reviews',
      'challengeHub_auditLogs'
    ];
    
    keys.forEach(key => localStorage.removeItem(key));
    
    // Force refresh
    window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
    window.dispatchEvent(new CustomEvent('challengeHub:forceRefresh'));
    
    toast({
      title: "Storage Cleared",
      description: "All localStorage data cleared. Refresh page to reload from mock data.",
    });
  };

  React.useEffect(() => {
    runDebug();
  }, [challenges]);

  const ch003InContext = challenges.find(c => c.id === 'ch003');
  const ch003InStorage = debugInfo?.challenges?.find((c: any) => c.id === 'ch003');

  return (
    <Card className="mb-6 border-yellow-200 bg-yellow-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-orange-800">
          <Bug className="w-5 h-5" />
          Challenge Debug Panel
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="font-semibold mb-2">Context State</h4>
            <div className="mb-2">Total challenges: {challenges.length}</div>
            <div className="flex items-center gap-2">
              <span>Challenge#3 in context:</span>
              {ch003InContext ?
                <Badge variant="destructive">YES - "{ch003InContext.title}"</Badge> :
                <Badge variant="secondary">NO</Badge>
              }
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-2">localStorage State</h4>
            <div className="mb-2">Has localStorage: {debugInfo?.hasLocalStorage ? 'YES' : 'NO'}</div>
            <div className="flex items-center gap-2">
              <span>Challenge#3 in storage:</span>
              {ch003InStorage ?
                <Badge variant="destructive">YES - "{ch003InStorage.title}"</Badge> :
                <Badge variant="secondary">NO</Badge>
              }
            </div>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={runDebug}>
            <RefreshCcw className="w-4 h-4 mr-1" />
            Refresh Debug
          </Button>
          
          <Button size="sm" variant="destructive" onClick={forceDeleteCh003}>
            <Trash2 className="w-4 h-4 mr-1" />
            Force Delete Ch003
          </Button>
          
          <Button size="sm" variant="secondary" onClick={clearAllLocalStorage}>
            <AlertTriangle className="w-4 h-4 mr-1" />
            Clear All Storage
          </Button>
        </div>
        
        {debugInfo && (
          <details className="text-xs">
            <summary className="cursor-pointer font-semibold">Raw Debug Data</summary>
            <pre className="mt-2 p-2 bg-gray-100 rounded overflow-auto">
              {JSON.stringify(debugInfo, null, 2)}
            </pre>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
