import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, AlertTriangle, Zap, RefreshCw, Settings } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function ChallengeFixGuide() {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [stepsCompleted, setStepsCompleted] = useState<number[]>([]);

  if (!user) return null;

  const steps = [
    {
      id: 1,
      title: "Try Quick Fix First",
      description: "Use the 'Fix Status' button in the Challenge Status Issues card",
      action: "Click the orange 'Fix Status' button above",
      type: "primary"
    },
    {
      id: 2,
      title: "Debug & Flow Fix",
      description: "If step 1 didn't work, try the Purple 'Fix Flow' button in Tech Lead Debug Controls",
      action: "Scroll down to yellow debug box and click 'Fix Flow'",
      type: "secondary"
    },
    {
      id: 3,
      title: "Nuclear Reset (Last Resort)",
      description: "If all else fails, use the Nuclear Reset to completely clear your challenge data",
      action: "Click the red 'Nuclear Reset' button in debug controls",
      type: "danger"
    }
  ];

  const markStepCompleted = (stepId: number) => {
    setStepsCompleted(prev => [...prev, stepId]);
    if (stepId < steps.length) {
      setCurrentStep(stepId + 1);
    }
  };

  const resetGuide = () => {
    setCurrentStep(1);
    setStepsCompleted([]);
  };

  return (
    <Card className="mb-6 border-l-4 border-l-orange-500">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-orange-600" />
          Challenge Fix Guide - Follow These Steps
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {steps.map((step) => {
            const isCompleted = stepsCompleted.includes(step.id);
            const isCurrent = currentStep === step.id;
            
            return (
              <div
                key={step.id}
                className={`p-4 rounded-lg border-2 transition-all ${
                  isCompleted 
                    ? 'border-green-200 bg-green-50' 
                    : isCurrent 
                    ? 'border-blue-200 bg-blue-50' 
                    : 'border-gray-200 bg-gray-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                    isCompleted 
                      ? 'bg-green-500' 
                      : isCurrent 
                      ? 'bg-blue-500' 
                      : 'bg-gray-400'
                  }`}>
                    {isCompleted ? <CheckCircle className="w-5 h-5" /> : step.id}
                  </div>
                  
                  <div className="flex-1">
                    <h3 className={`font-semibold ${
                      isCompleted ? 'text-green-800' : isCurrent ? 'text-blue-800' : 'text-gray-700'
                    }`}>
                      {step.title}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">{step.description}</p>
                    <p className="text-sm font-medium mt-2 text-gray-800">{step.action}</p>
                    
                    {isCurrent && !isCompleted && (
                      <div className="mt-3 flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => markStepCompleted(step.id)}
                          className="text-green-600 border-green-200 hover:bg-green-50"
                        >
                          ✅ Mark as Done
                        </Button>
                        {step.id > 1 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setCurrentStep(step.id - 1)}
                            className="text-gray-600"
                          >
                            ← Previous Step
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {stepsCompleted.length === steps.length && (
          <Alert className="mt-4 border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              All steps completed! Your challenge issues should now be resolved. 
              Try accepting and submitting a challenge to test the fix.
            </AlertDescription>
          </Alert>
        )}

        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Progress: {stepsCompleted.length} of {steps.length} steps completed
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={resetGuide}
              className="text-gray-600 hover:text-gray-800"
            >
              <RefreshCw className="w-4 h-4 mr-1" />
              Reset Guide
            </Button>
          </div>
        </div>

        <Alert className="mt-4 border-yellow-200 bg-yellow-50">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800">
            <strong>Important:</strong> After each step, test if you can accept a new challenge. 
            Only proceed to the next step if the previous one didn't work.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
