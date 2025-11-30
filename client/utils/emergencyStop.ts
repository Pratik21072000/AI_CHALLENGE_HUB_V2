// Emergency stop utility to break refresh loops
export function emergencyStop() {
  console.log('🚨 EMERGENCY STOP - Clearing all event listeners and refresh loops');
  
  // Remove all challenge-related event listeners
  const events = [
    'challengeHub:challengeUpdated',
    'challengeHub:challengeDeleted', 
    'challengeHub:challengesChanged',
    'challengeHub:dataChanged',
    'challengeHub:acceptanceChanged',
    'challengeHub:submissionChanged',
    'challengeHub:reviewChanged',
    'challengeHub:uiRefresh',
    'challengeHub:forceRefresh'
  ];
  
  events.forEach(event => {
    // Get all listeners and remove them
    const listeners = (window as any)._eventListeners?.[event] || [];
    listeners.forEach((listener: any) => {
      window.removeEventListener(event, listener);
    });
  });
  
  // Clear any pending timeouts or intervals
  for (let i = 1; i < 9999; i++) {
    window.clearTimeout(i);
    window.clearInterval(i);
  }
  
  // Stop any location reloads
  window.stop();
  
  console.log('✅ Emergency stop complete - refresh loops should be stopped');
  
  return {
    success: true,
    message: 'Emergency stop executed - refresh loops cleared'
  };
}

// Detect rapid page refreshes and auto-stop
let refreshCount = 0;
let refreshStartTime = Date.now();

export function detectRefreshLoop() {
  refreshCount++;
  const now = Date.now();
  
  // If more than 5 refreshes in 10 seconds, trigger emergency stop
  if (refreshCount > 5 && (now - refreshStartTime) < 10000) {
    console.warn('🚨 Refresh loop detected! Triggering emergency stop...');
    emergencyStop();
    refreshCount = 0;
    refreshStartTime = now;
  }
  
  // Reset counter after 10 seconds
  if (now - refreshStartTime > 10000) {
    refreshCount = 0;
    refreshStartTime = now;
  }
}

// Make functions available globally
if (typeof window !== 'undefined') {
  (window as any).emergencyStop = emergencyStop;
  console.log('🚨 Emergency stop utility loaded. Use emergencyStop() if page keeps refreshing');
}
