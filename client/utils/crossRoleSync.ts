// Cross-role synchronization utility for challenge changes
let lastSyncTime = 0;
const SYNC_THROTTLE = 2000; // 2 second throttle

export function initializeCrossRoleSync() {
  console.log('🔄 Initializing cross-role synchronization...');

  // Listen for storage events from other tabs/windows (throttled)
  window.addEventListener('storage', (event) => {
    if (event.key?.startsWith('challengeHub_')) {
      const now = Date.now();
      if (now - lastSyncTime > SYNC_THROTTLE) {
        lastSyncTime = now;
        console.log(`🔄 Data changed in another tab: ${event.key}`);

        // Only dispatch one event to prevent cascading
        window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      }
    }
  });

  console.log('✅ Cross-role synchronization initialized with throttling');
}

function refreshAllContexts() {
  // Dispatch only essential events that contexts listen to
  window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));

  // Don't dispatch multiple events simultaneously to prevent cascading refreshes
}

// Function to trigger a complete UI refresh
export function triggerUIRefresh() {
  console.log('🔄 Triggering complete UI refresh...');
  refreshAllContexts();
  
  // Force re-render of components by updating a timestamp
  window.dispatchEvent(new CustomEvent('challengeHub:forceRefresh', {
    detail: { timestamp: Date.now() }
  }));
}

// Make functions available globally for debugging
if (typeof window !== 'undefined') {
  (window as any).triggerUIRefresh = triggerUIRefresh;
  console.log('🛠️ Cross-role sync utilities loaded. Available: triggerUIRefresh()');
}
