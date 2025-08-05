import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Settings, RefreshCw, Save, Calculator, TrendingUp } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import { scoringService } from '@/services/scoringService';

interface ScoringConfig {
  challengeBasePoints: number;
  missedDeadlinePenalty: number;
  reworkPenalty: number;
}

const DEFAULT_CONFIG: ScoringConfig = {
  challengeBasePoints: 500,
  missedDeadlinePenalty: 50,
  reworkPenalty: 100
};

export default function ScoringConfig() {
  const { hasAccess } = useAuth();
  const [config, setConfig] = useState<ScoringConfig>(DEFAULT_CONFIG);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [leaderboardData, setLeaderboardData] = useState<Array<{username: string; totalPoints: number; challengeCount: number}>>([]);

  // Redirect if user doesn't have management access
  if (!hasAccess('Management')) {
    return <Navigate to="/" replace />;
  }

  // Load scoring configuration and leaderboard data on component mount
  useEffect(() => {
    loadScoringConfig();
    loadLeaderboardData();
  }, []);

  const loadLeaderboardData = () => {
    try {
      const data = scoringService.getLeaderboardData();
      setLeaderboardData(data.slice(0, 5)); // Show top 5 for preview
    } catch (error) {
      console.error('Error loading leaderboard data:', error);
    }
  };

  const loadScoringConfig = async () => {
    setIsLoading(true);
    try {
      const loadedConfig = scoringService.getScoringConfig();
      setConfig(loadedConfig);
    } catch (error) {
      console.error('Error loading scoring config:', error);
      toast({
        title: "Error Loading Configuration",
        description: "Failed to load scoring configuration. Using default values.",
        variant: "destructive"
      });
      setConfig(DEFAULT_CONFIG);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: keyof ScoringConfig, value: string) => {
    const numericValue = parseInt(value) || 0;
    setConfig(prev => ({
      ...prev,
      [field]: numericValue
    }));
  };

  const handleResetToDefaults = () => {
    setConfig(DEFAULT_CONFIG);
    toast({
      title: "Reset to Defaults",
      description: "Configuration values have been reset to default values.",
    });
  };

  const handleRecalculatePoints = async () => {
    setIsRecalculating(true);
    try {
      scoringService.updateAllSubmissionPoints();
      loadLeaderboardData(); // Refresh leaderboard preview

      toast({
        title: "✅ Points Recalculated",
        description: "All submission points have been recalculated based on current configuration.",
      });

      // Trigger event for other components to refresh
      window.dispatchEvent(new CustomEvent('challengeHub:scoringConfigUpdated'));
    } catch (error) {
      console.error('Error recalculating points:', error);
      toast({
        title: "Error Recalculating Points",
        description: "Failed to recalculate submission points.",
        variant: "destructive"
      });
    } finally {
      setIsRecalculating(false);
    }
  };

  const handleSaveConfiguration = async () => {
    setIsSaving(true);
    try {
      // Validate input values
      if (config.challengeBasePoints <= 0) {
        throw new Error('Challenge Base Points must be greater than 0');
      }
      if (config.missedDeadlinePenalty < 0) {
        throw new Error('Missed Deadline Penalty cannot be negative');
      }
      if (config.reworkPenalty < 0) {
        throw new Error('Rework Penalty cannot be negative');
      }

      // Save configuration using scoring service
      const saved = scoringService.saveScoringConfig(config);
      if (!saved) {
        throw new Error('Failed to save configuration');
      }

      // Update all existing submission points with new configuration
      scoringService.updateAllSubmissionPoints();

      // Refresh leaderboard preview
      loadLeaderboardData();

      toast({
        title: "✅ Configuration Saved",
        description: "Scoring configuration updated and all submission points recalculated successfully.",
      });

      // Trigger custom event for other components to refresh
      window.dispatchEvent(new CustomEvent('challengeHub:scoringConfigUpdated'));
    } catch (error) {
      console.error('Error saving scoring config:', error);
      toast({
        title: "Error Saving Configuration",
        description: error instanceof Error ? error.message : "Failed to save scoring configuration.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Settings className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">⚙️ Scoring Configuration</h1>
        </div>
        <p className="text-gray-600">Configure point values for challenge creation and penalty rules</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Point System Configuration</CardTitle>
          <CardDescription>
            Set the base points and penalty values that will be used to calculate challenge scores
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-6 h-6 animate-spin mr-2" />
              <span>Loading configuration...</span>
            </div>
          ) : (
            <>
              {/* Challenge Base Points */}
              <div className="space-y-2">
                <Label htmlFor="challengeBasePoints" className="text-sm font-medium">
                  Challenge Base Points
                </Label>
                <Input
                  id="challengeBasePoints"
                  type="number"
                  min="1"
                  placeholder="500"
                  value={config.challengeBasePoints}
                  onChange={(e) => handleInputChange('challengeBasePoints', e.target.value)}
                  className="max-w-xs"
                />
                <p className="text-sm text-gray-600">
                  Points assigned when a challenge is created
                </p>
              </div>

              {/* Missed Deadline Penalty */}
              <div className="space-y-2">
                <Label htmlFor="missedDeadlinePenalty" className="text-sm font-medium">
                  Missed Deadline Penalty
                </Label>
                <Input
                  id="missedDeadlinePenalty"
                  type="number"
                  min="0"
                  placeholder="50"
                  value={config.missedDeadlinePenalty}
                  onChange={(e) => handleInputChange('missedDeadlinePenalty', e.target.value)}
                  className="max-w-xs"
                />
                <p className="text-sm text-gray-600">
                  Points deducted if submission is after committed date
                </p>
              </div>

              {/* Rework Penalty */}
              <div className="space-y-2">
                <Label htmlFor="reworkPenalty" className="text-sm font-medium">
                  Rework Penalty
                </Label>
                <Input
                  id="reworkPenalty"
                  type="number"
                  min="0"
                  placeholder="100"
                  value={config.reworkPenalty}
                  onChange={(e) => handleInputChange('reworkPenalty', e.target.value)}
                  className="max-w-xs"
                />
                <p className="text-sm text-gray-600">
                  Points deducted for rework submissions
                </p>
              </div>

              {/* Scoring Logic Explanation */}
              <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h3 className="font-semibold text-blue-900 mb-2">🧠 Scoring Logic</h3>
                <div className="text-sm text-blue-800 space-y-1">
                  <p>• <strong>Approved + on time</strong> → Full base points ({config.challengeBasePoints})</p>
                  <p>• <strong>Approved + late</strong> → {config.challengeBasePoints} - {config.missedDeadlinePenalty} = {config.challengeBasePoints - config.missedDeadlinePenalty} points</p>
                  <p>• <strong>Rework</strong> → {config.challengeBasePoints} - {config.reworkPenalty} = {config.challengeBasePoints - config.reworkPenalty} points</p>
                  <p>• <strong>Denied/Reject</strong> → 0 points</p>
                  <p>• <strong>Not submitted yet</strong> → 0 points</p>
                </div>
              </div>

              {/* Leaderboard Preview */}
              {leaderboardData.length > 0 && (
                <div className="mt-8 p-4 bg-gray-50 rounded-lg border">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Current Leaderboard Preview (Top 5)
                  </h3>
                  <div className="space-y-2">
                    {leaderboardData.map((user, index) => (
                      <div key={user.username} className="flex justify-between items-center p-2 bg-white rounded border">
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-gray-500">#{index + 1}</span>
                          <span className="font-medium">{user.username}</span>
                          <span className="text-sm text-gray-600">({user.challengeCount} challenges)</span>
                        </div>
                        <span className="font-bold text-blue-600">{user.totalPoints} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-6">
                <Button
                  variant="outline"
                  onClick={handleResetToDefaults}
                  disabled={isSaving || isRecalculating}
                  className="flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reset to Defaults
                </Button>

                <Button
                  variant="outline"
                  onClick={handleRecalculatePoints}
                  disabled={isSaving || isRecalculating}
                  className="flex items-center gap-2 text-orange-600 border-orange-200 hover:text-orange-700 hover:bg-orange-50"
                >
                  {isRecalculating ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Calculator className="w-4 h-4" />
                  )}
                  {isRecalculating ? 'Recalculating...' : 'Recalculate Points'}
                </Button>

                <Button
                  onClick={handleSaveConfiguration}
                  disabled={isSaving || isRecalculating}
                  className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
                >
                  {isSaving ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {isSaving ? 'Saving...' : '✅ Save Configuration'}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
